import { Request, Response, NextFunction } from 'express';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { Emergency } from '../models/Emergency';
import { Supplier } from '../models/Supplier';
import { Inventory } from '../models/Inventory';
import { Vehicle } from '../models/Vehicle';
import { Roadblock } from '../models/Roadblock';
import { HazardZone } from '../models/HazardZone';
import { Workflow } from '../models/Workflow';
import { AgentExecution } from '../models/AgentExecution';
import { ReliefOrder } from '../models/ReliefOrder';
import { Delivery } from '../models/Delivery';
import { Simulation } from '../models/Simulation';
import { SimulationEvent } from '../models/SimulationEvent';
import { Notification } from '../models/Notification';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { recordAudit } from '../services/auditService';
import { emitRealtimeEvent } from '../sockets/socketManager';

export async function runEmergencyWorkflow(req: Request, res: Response, next: NextFunction) {
  try {
    const emergencyId = req.params.emergencyId;
    const emergency = await Emergency.findById(emergencyId).lean();
    if (!emergency) throw new AppError('Emergency not found', 404, 'NOT_FOUND');

    const [suppliers, inventory, vehicles, roadblocks, hazardZones] = await Promise.all([
      Supplier.find({ isActive: true }).lean(),
      Inventory.find({ availableQty: { $gt: 0 } }).lean(),
      Vehicle.find({ status: 'AVAILABLE' }).lean(),
      Roadblock.find({ isActive: true }).lean(),
      HazardZone.find({ isActive: true }).lean(),
    ]);

    const workflowId = `WF-${Date.now().toString().slice(-6)}-${uuidv4().slice(0, 4).toUpperCase()}`;

    const workflowDoc = await Workflow.create({
      workflowId,
      emergencyId: emergency._id,
      currentStage: 'RUNNING_AGENTS',
      status: 'RUNNING',
      approvalStatus: 'PENDING',
      initiatedBy: req.user!._id,
    });

    await Emergency.findByIdAndUpdate(emergencyId, { status: 'ANALYZING' });
    emitRealtimeEvent('workflow:started', { workflowId, emergencyId });

    let aiResult: any;
    const startMs = Date.now();
    try {
      const response = await axios.post(
        `${env.aiServiceUrl}/api/workflows/execute`,
        {
          workflowId,
          emergency,
          suppliers,
          inventory,
          vehicles,
          roadblocks,
          hazardZones,
        },
        { timeout: 30000 }
      );
      aiResult = response.data;
    } catch (err: any) {
      workflowDoc.status = 'FAILED';
      workflowDoc.currentStage = 'AI_SERVICE_ERROR';
      workflowDoc.errorDetails = err?.message || 'AI Service unavailable';
      workflowDoc.durationMs = Date.now() - startMs;
      await workflowDoc.save();
      throw new AppError(`AI workflow execution failed: ${workflowDoc.errorDetails}`, 502, 'AI_WORKFLOW_FAILED');
    }

    const durationMs = Date.now() - startMs;

    // Persist individual agent execution logs
    const agentLogs = aiResult.agentExecutions || [];
    for (const log of agentLogs) {
      await AgentExecution.create({
        workflowId,
        emergencyId: emergency._id,
        agentName: log.agentName,
        status: log.status || 'COMPLETED',
        startedAt: new Date(Date.now() - (log.durationMs || 150)),
        completedAt: new Date(),
        durationMs: log.durationMs || 150,
        inputSummary: log.inputSummary || {},
        outputData: log.outputData || {},
        confidence: log.confidence ?? 0.88,
        explanation: log.explanation || '',
        error: log.error,
      });
    }

    // Persist proposed relief orders (with idempotency key so retries never duplicate)
    const proposedOrderIds: any[] = [];
    const proposedOrders: any[] = [];
    const proposals = aiResult.proposedOrders || [];

    for (let idx = 0; idx < proposals.length; idx++) {
      const p = proposals[idx];
      const idempotencyKey = `${workflowId}-ORD-${idx}`;
      const existingOrder = await ReliefOrder.findOne({ idempotencyKey });
      if (existingOrder) {
        proposedOrderIds.push(existingOrder._id);
        proposedOrders.push(existingOrder);
        continue;
      }

      const orderCode = `ORD-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
      const createdOrder = await ReliefOrder.create({
        orderCode,
        idempotencyKey,
        emergencyId: emergency._id,
        workflowId,
        supplierId: p.supplierId,
        warehouseId: p.warehouseId || undefined,
        items: p.items,
        status: 'PENDING_APPROVAL',
        totalWeightKg: p.totalWeightKg || 500,
        estimatedDistanceKm: p.estimatedDistanceKm || 12,
        estimatedDurationMin: p.estimatedDurationMin || 28,
        aiConfidence: p.confidence || 0.89,
        aiRationale: p.rationale || 'Proposed by Resource & Relief Order Agent',
        history: [
          {
            status: 'PENDING_APPROVAL',
            changedBy: req.user!._id,
            note: `Proposed by LangGraph workflow ${workflowId}`,
            timestamp: new Date(),
          },
        ],
      });
      proposedOrderIds.push(createdOrder._id);
      proposedOrders.push(createdOrder);
    }

    workflowDoc.status = 'AWAITING_APPROVAL';
    workflowDoc.currentStage = 'HUMAN_APPROVAL_REQUIRED';
    workflowDoc.agentResults = aiResult.agentResults || {};
    workflowDoc.finalResponsePlan = aiResult.finalResponsePlan || {};
    workflowDoc.proposedOrders = proposedOrderIds;
    workflowDoc.durationMs = durationMs;
    await workflowDoc.save();

    await Emergency.findByIdAndUpdate(emergencyId, {
      status: 'PLAN_PROPOSED',
      priorityScore: aiResult.finalResponsePlan?.priorityScore ?? emergency.priorityScore,
      aiConfidence: aiResult.finalResponsePlan?.confidence ?? 0.88,
      aiSummary: aiResult.finalResponsePlan?.summary || 'AI Response Plan generated',
    });

    await Notification.create({
      targetRole: 'coordinator',
      type: 'AI_WORKFLOW',
      severity: 'INFO',
      title: `AI Response Plan Ready (${workflowId})`,
      message: `${proposedOrders.length} relief order(s) proposed for ${emergency.incidentCode}. Human approval required.`,
      relatedId: workflowDoc._id.toString(),
    });

    await recordAudit({
      actorId: req.user!._id,
      actorEmail: req.user!.email,
      actorRole: req.user!.role,
      action: 'AI_WORKFLOW_EXECUTED',
      resourceType: 'Workflow',
      resourceId: workflowId,
      details: { emergencyId, proposedOrdersCount: proposedOrders.length, durationMs },
    });

    emitRealtimeEvent('workflow:completed', { workflow: workflowDoc, proposedOrders });

    res.json({
      success: true,
      data: {
        workflow: workflowDoc,
        agentExecutions: agentLogs,
        proposedOrders,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listWorkflows(req: Request, res: Response, next: NextFunction) {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.emergencyId) filter.emergencyId = req.query.emergencyId;
    const workflows = await Workflow.find(filter)
      .populate('emergencyId', 'incidentCode title severity status')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    res.json({ success: true, data: { workflows } });
  } catch (err) {
    next(err);
  }
}

export async function getWorkflowExecutions(req: Request, res: Response, next: NextFunction) {
  try {
    const executions = await AgentExecution.find({ workflowId: req.params.workflowId })
      .sort({ createdAt: 1 })
      .lean();
    res.json({ success: true, data: { executions } });
  } catch (err) {
    next(err);
  }
}

export async function runOptimizationComparison(req: Request, res: Response, next: NextFunction) {
  try {
    const { emergencyId } = req.body;
    const [emergency, suppliers, inventory, vehicles] = await Promise.all([
      Emergency.findById(emergencyId).lean(),
      Supplier.find({ isActive: true }).lean(),
      Inventory.find({ availableQty: { $gt: 0 } }).lean(),
      Vehicle.find({ status: 'AVAILABLE' }).lean(),
    ]);
    if (!emergency) throw new AppError('Emergency not found', 404, 'NOT_FOUND');

    const resp = await axios.post(`${env.aiServiceUrl}/api/optimize/compare`, {
      emergency,
      suppliers,
      inventory,
      vehicles,
    });
    res.json({ success: true, data: resp.data });
  } catch (err) {
    next(err);
  }
}

export async function calculateRoutes(req: Request, res: Response, next: NextFunction) {
  try {
    const roadblocks = await Roadblock.find({ isActive: true }).lean();
    const hazardZones = await HazardZone.find({ isActive: true }).lean();
    const resp = await axios.post(`${env.aiServiceUrl}/api/routes/calculate`, {
      ...req.body,
      roadblocks: roadblocks.map((r) => ({ lat: r.location.lat, lng: r.location.lng, radiusKm: r.radiusKm, roadName: r.roadName })),
      hazardZones: hazardZones.map((h) => ({ lat: h.center.lat, lng: h.center.lng, radiusKm: h.radiusKm, severity: h.severity })),
    });
    res.json({ success: true, data: resp.data });
  } catch (err) {
    next(err);
  }
}

export async function getPredictiveAnalytics(req: Request, res: Response, next: NextFunction) {
  try {
    const emergencies = await Emergency.find().lean();
    const resp = await axios.post(`${env.aiServiceUrl}/api/predict/analyze`, {
      ...req.body,
      historicalEmergenciesCount: emergencies.length,
    });
    res.json({ success: true, data: resp.data });
  } catch (err) {
    next(err);
  }
}

export async function runSimulation(req: Request, res: Response, next: NextFunction) {
  try {
    const resp = await axios.post(`${env.aiServiceUrl}/api/simulation/run`, req.body);
    const simCode = `SIM-${Date.now().toString().slice(-6)}`;
    const sim = await Simulation.create({
      simulationCode: simCode,
      scenarioName: req.body.scenarioName || 'Hyderabad Flood Emergency',
      status: 'COMPLETED',
      parameters: req.body.parameters || {},
      results: resp.data.results,
      createdBy: req.user!._id,
    });

    const events = resp.data.events || [];
    for (const ev of events) {
      await SimulationEvent.create({
        simulationId: sim._id,
        tick: ev.tick,
        eventType: ev.eventType,
        description: ev.description,
        metricsSnapshot: ev.metricsSnapshot || {},
      });
    }

    res.status(201).json({ success: true, data: { simulation: sim, events: resp.data.events, timeline: resp.data.timeline } });
  } catch (err) {
    next(err);
  }
}

export async function listSimulations(_req: Request, res: Response, next: NextFunction) {
  try {
    const simulations = await Simulation.find().sort({ createdAt: -1 }).limit(15).lean();
    res.json({ success: true, data: { simulations } });
  } catch (err) {
    next(err);
  }
}

export async function askAssistant(req: Request, res: Response, next: NextFunction) {
  try {
    const { query, history } = req.body;
    if (!query) throw new AppError('Query is required', 400, 'BAD_REQUEST');

    const [emergencies, suppliers, inventory, vehicles, orders, deliveries] = await Promise.all([
      Emergency.find({ isSimulated: false }).sort({ priorityScore: -1 }).lean(),
      Supplier.find({ isActive: true }).lean(),
      Inventory.find().populate('supplierId', 'name').lean(),
      Vehicle.find().lean(),
      ReliefOrder.find().sort({ createdAt: -1 }).limit(20).lean(),
      Delivery.find().sort({ createdAt: -1 }).limit(20).lean(),
    ]);

    const resp = await axios.post(`${env.aiServiceUrl}/api/assistant/query`, {
      query,
      history: history || [],
      userRole: req.user!.role,
      context: {
        emergencies,
        suppliers,
        inventory,
        vehicles,
        orders,
        deliveries,
      },
    });

    res.json({ success: true, data: resp.data });
  } catch (err) {
    next(err);
  }
}
