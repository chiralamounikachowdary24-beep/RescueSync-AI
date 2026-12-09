import { Request, Response, NextFunction } from 'express';
import { Emergency } from '../models/Emergency';
import { Notification } from '../models/Notification';
import { AppError } from '../middleware/errorHandler';
import { createEmergencySchema, updateEmergencySchema } from '../validators/emergencyValidator';
import { recordAudit } from '../services/auditService';
import { emitRealtimeEvent } from '../sockets/socketManager';

function computeInitialPriority(severity: string, pop: number): number {
  const sevBase: Record<string, number> = {
    LOW: 25,
    MEDIUM: 50,
    HIGH: 75,
    CRITICAL: 92,
  };
  const popBoost = Math.min(8, Math.floor(Math.log10(Math.max(10, pop)) * 2));
  return Math.min(100, (sevBase[severity] || 50) + popBoost);
}

function estimateDefaultResources(pop: number) {
  return [
    { itemType: 'Drinking Water', unit: 'liters', requiredQty: pop * 3, allocatedQty: 0, fulfilledQty: 0 },
    { itemType: 'Food Packets', unit: 'packs', requiredQty: pop * 2, allocatedQty: 0, fulfilledQty: 0 },
    { itemType: 'Medical Kits', unit: 'kits', requiredQty: Math.max(10, Math.ceil(pop * 0.15)), allocatedQty: 0, fulfilledQty: 0 },
    { itemType: 'Blankets', unit: 'units', requiredQty: Math.max(20, Math.ceil(pop * 0.5)), allocatedQty: 0, fulfilledQty: 0 },
  ];
}

export async function listEmergencies(req: Request, res: Response, next: NextFunction) {
  try {
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10));
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '20'), 10)));
    const filter: Record<string, unknown> = {};

    if (req.query.status) filter.status = req.query.status;
    if (req.query.severity) filter.severity = req.query.severity;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.isSimulated !== undefined) filter.isSimulated = req.query.isSimulated === 'true';

    const [emergencies, total] = await Promise.all([
      Emergency.find(filter)
        .sort({ priorityScore: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Emergency.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        emergencies,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getEmergencyById(req: Request, res: Response, next: NextFunction) {
  try {
    const emergency = await Emergency.findById(req.params.id).lean();
    if (!emergency) {
      throw new AppError('Emergency incident not found', 404, 'NOT_FOUND');
    }
    res.json({ success: true, data: { emergency } });
  } catch (err) {
    next(err);
  }
}

export async function createEmergency(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = createEmergencySchema.parse(req.body);
    const severity = parsed.severity || (parsed.affectedPopulation >= 5000 ? 'CRITICAL' : parsed.affectedPopulation >= 1000 ? 'HIGH' : 'MEDIUM');
    const priorityScore = computeInitialPriority(severity, parsed.affectedPopulation);
    const incidentCode = `INC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const requiredResources =
      parsed.requiredResources && parsed.requiredResources.length > 0
        ? parsed.requiredResources.map((r) => ({ ...r, allocatedQty: 0, fulfilledQty: 0 }))
        : estimateDefaultResources(parsed.affectedPopulation);

    const emergency = await Emergency.create({
      incidentCode,
      title: parsed.title,
      category: parsed.category,
      description: parsed.description,
      location: parsed.location,
      affectedPopulation: parsed.affectedPopulation,
      severity,
      priorityScore,
      status: 'REPORTED',
      requiredResources,
      reportedBy: req.user!._id,
      isSimulated: parsed.isSimulated ?? false,
    });

    await Notification.create({
      targetRole: 'coordinator',
      type: 'EMERGENCY',
      severity: severity === 'CRITICAL' ? 'CRITICAL' : 'WARNING',
      title: `New ${severity} ${parsed.category} Reported`,
      message: `${emergency.incidentCode}: ${emergency.title} in ${emergency.location.district}, ${emergency.location.state} (${emergency.affectedPopulation.toLocaleString()} affected)`,
      relatedId: emergency._id.toString(),
    });

    await recordAudit({
      actorId: req.user!._id,
      actorEmail: req.user!.email,
      actorRole: req.user!.role,
      action: 'EMERGENCY_CREATED',
      resourceType: 'Emergency',
      resourceId: emergency._id.toString(),
      details: { incidentCode, severity, category: parsed.category },
    });

    emitRealtimeEvent('emergency:created', { emergency });

    res.status(201).json({ success: true, data: { emergency } });
  } catch (err) {
    next(err);
  }
}

export async function updateEmergency(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = updateEmergencySchema.parse(req.body);
    const emergency = await Emergency.findByIdAndUpdate(
      req.params.id,
      { $set: parsed },
      { new: true, runValidators: true }
    );
    if (!emergency) {
      throw new AppError('Emergency incident not found', 404, 'NOT_FOUND');
    }

    await recordAudit({
      actorId: req.user!._id,
      actorEmail: req.user!.email,
      actorRole: req.user!.role,
      action: 'EMERGENCY_UPDATED',
      resourceType: 'Emergency',
      resourceId: emergency._id.toString(),
      details: parsed,
    });

    emitRealtimeEvent('emergency:updated', { emergency });
    res.json({ success: true, data: { emergency } });
  } catch (err) {
    next(err);
  }
}

export async function deleteEmergency(req: Request, res: Response, next: NextFunction) {
  try {
    const emergency = await Emergency.findByIdAndDelete(req.params.id);
    if (!emergency) {
      throw new AppError('Emergency incident not found', 404, 'NOT_FOUND');
    }
    await recordAudit({
      actorId: req.user!._id,
      actorEmail: req.user!.email,
      actorRole: req.user!.role,
      action: 'EMERGENCY_DELETED',
      resourceType: 'Emergency',
      resourceId: String(req.params.id),
    });
    res.json({ success: true, message: 'Emergency deleted' });
  } catch (err) {
    next(err);
  }
}
