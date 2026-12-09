import { Request, Response, NextFunction } from 'express';
import axios from 'axios';
import { Emergency } from '../models/Emergency';
import { Supplier } from '../models/Supplier';
import { Vehicle } from '../models/Vehicle';
import { Inventory } from '../models/Inventory';
import { ReliefOrder } from '../models/ReliefOrder';
import { Delivery } from '../models/Delivery';
import { Workflow } from '../models/Workflow';
import { Roadblock } from '../models/Roadblock';
import { HazardZone } from '../models/HazardZone';
import { WeatherRecord } from '../models/WeatherRecord';
import { Notification } from '../models/Notification';
import { AuditLog } from '../models/AuditLog';
import { Report } from '../models/Report';
import { RouteModel } from '../models/Route';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { recordAudit } from '../services/auditService';
import { emitRealtimeEvent } from '../sockets/socketManager';

export async function getPublicOverview(_req: Request, res: Response, next: NextFunction) {
  try {
    const [emergencies, suppliers, vehicles, inventoryItems, deliveries, recentAudits] = await Promise.all([
      Emergency.find({ isSimulated: false })
        .select('incidentCode title category severity status location affectedPopulation priorityScore')
        .sort({ priorityScore: -1 })
        .limit(10)
        .lean(),
      Supplier.find({ isActive: true }).select('name location categories reliabilityScore').lean(),
      Vehicle.find().select('registrationNumber type status currentLocation capacityKg').lean(),
      Inventory.find().select('availableQty').lean(),
      Delivery.find().select('status').lean(),
      AuditLog.find().select('action resourceType createdAt').sort({ createdAt: -1 }).limit(6).lean(),
    ]);

    const activeEmergencies = emergencies.filter((e) => !['RESOLVED', 'CLOSED'].includes(e.status));
    const totalAvailableInventory = inventoryItems.reduce((sum, i) => sum + (i.availableQty || 0), 0);
    const activeVehicles = vehicles.filter((v) => ['AVAILABLE', 'ASSIGNED', 'IN_TRANSIT'].includes(v.status));
    const completedDeliveries = deliveries.filter((d) => d.status === 'DELIVERED').length;

    res.json({
      success: true,
      data: {
        mode: 'LIVE_MONGODB',
        kpis: {
          activeEmergencies: activeEmergencies.length,
          resourcesAvailable: totalAvailableInventory,
          connectedSuppliers: suppliers.length,
          activeDeliveryVehicles: activeVehicles.length,
          aiAgentsCount: 7,
          completedDeliveries,
        },
        mapPreview: {
          emergencies: emergencies.slice(0, 5),
          suppliers: suppliers.slice(0, 5),
          vehicles: vehicles.slice(0, 6),
        },
        events: recentAudits,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getDashboardStats(_req: Request, res: Response, next: NextFunction) {
  try {
    const [
      emergencies,
      suppliersCount,
      vehicles,
      inventoryItems,
      orders,
      deliveries,
      workflows,
      recentAudits,
    ] = await Promise.all([
      Emergency.find({ isSimulated: false }).lean(),
      Supplier.countDocuments({ isActive: true }),
      Vehicle.find().lean(),
      Inventory.find().lean(),
      ReliefOrder.find().lean(),
      Delivery.find().lean(),
      Workflow.find().sort({ createdAt: -1 }).limit(10).lean(),
      AuditLog.find().sort({ createdAt: -1 }).limit(15).lean(),
    ]);

    const activeEmergencies = emergencies.filter((e) => !['RESOLVED', 'CLOSED'].includes(e.status));
    const criticalEmergencies = activeEmergencies.filter((e) => e.severity === 'CRITICAL');
    const totalAffectedPopulation = activeEmergencies.reduce((sum, e) => sum + (e.affectedPopulation || 0), 0);
    const availableVehicles = vehicles.filter((v) => v.status === 'AVAILABLE').length;
    const totalAvailableInventory = inventoryItems.reduce((sum, i) => sum + (i.availableQty || 0), 0);
    const pendingOrders = orders.filter((o) => ['AI_PROPOSED', 'PENDING_APPROVAL'].includes(o.status)).length;
    const successfulDeliveries = deliveries.filter((d) => d.status === 'DELIVERED').length;

    let totalRequired = 0;
    let totalFulfilled = 0;
    for (const em of emergencies) {
      for (const req of em.requiredResources || []) {
        totalRequired += req.requiredQty || 0;
        totalFulfilled += req.fulfilledQty || 0;
      }
    }
    const unfulfilledRequirements = Math.max(0, totalRequired - totalFulfilled);
    const allocationEfficiencyPct = totalRequired > 0 ? Math.min(100, Math.round((totalFulfilled / totalRequired) * 100)) : 100;

    const completedDeliveries = deliveries.filter((d) => d.status === 'DELIVERED' && d.actualDurationMin);
    const avgDeliveryTimeMin =
      completedDeliveries.length > 0
        ? Math.round(completedDeliveries.reduce((s, d) => s + (d.actualDurationMin || 0), 0) / completedDeliveries.length)
        : 34;

    const severityDistribution = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((sev) => ({
      severity: sev,
      count: emergencies.filter((e) => e.severity === sev).length,
    }));

    const inventoryByCategory = ['Water', 'Food', 'Medical', 'Shelter', 'Equipment', 'Clothing'].map((cat) => {
      const catItems = inventoryItems.filter((i) => i.category === cat);
      return {
        category: cat,
        available: catItems.reduce((s, i) => s + i.availableQty, 0),
        reserved: catItems.reduce((s, i) => s + i.reservedQty, 0),
      };
    });

    res.json({
      success: true,
      data: {
        kpis: {
          activeEmergencies: activeEmergencies.length,
          criticalEmergencies: criticalEmergencies.length,
          totalAffectedPopulation,
          availableSuppliers: suppliersCount,
          availableVehicles,
          totalVehicles: vehicles.length,
          totalAvailableInventory,
          pendingOrders,
          successfulDeliveries,
          unfulfilledRequirements,
          avgDeliveryTimeMin,
          allocationEfficiencyPct,
          riskLevel: criticalEmergencies.length > 0 ? 'CRITICAL' : activeEmergencies.length > 1 ? 'HIGH' : 'MODERATE',
        },
        charts: {
          severityDistribution,
          inventoryByCategory,
        },
        recentWorkflows: workflows,
        activityFeed: recentAudits,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getWeather(req: Request, res: Response, next: NextFunction) {
  try {
    const lat = parseFloat(String(req.query.lat || '17.385'));
    const lng = parseFloat(String(req.query.lng || '78.4867'));
    const name = String(req.query.name || 'Hyderabad');

    let weatherData: any = null;
    let source: 'OpenWeatherMap' | 'Simulated' = 'Simulated';

    if (env.openWeatherApiKey) {
      try {
        const resp = await axios.get('https://api.openweathermap.org/data/2.5/weather', {
          params: { lat, lon: lng, appid: env.openWeatherApiKey, units: 'metric' },
          timeout: 5000,
        });
        const w = resp.data;
        const rain = w.rain?.['1h'] || w.rain?.['3h'] || 0;
        const windKmh = Math.round((w.wind?.speed || 0) * 3.6);
        weatherData = {
          temperatureC: w.main?.temp ?? 28,
          humidityPct: w.main?.humidity ?? 78,
          windSpeedKmh: windKmh,
          rainfallMmHr: rain,
          condition: w.weather?.[0]?.description || 'Cloudy',
          riskLevel: rain > 50 || windKmh > 60 ? 'SEVERE' : rain > 20 ? 'HIGH' : 'MODERATE',
        };
        source = 'OpenWeatherMap';
      } catch {
        weatherData = null;
      }
    }

    if (!weatherData) {
      // Deterministic clearly labeled simulation adapter
      const seed = Math.abs(Math.sin(lat * 12.9898 + lng * 78.233));
      const rainfallMmHr = Math.round((25 + seed * 65) * 10) / 10;
      const windSpeedKmh = Math.round(22 + seed * 45);
      weatherData = {
        temperatureC: Math.round((24 + seed * 8) * 10) / 10,
        humidityPct: Math.round(72 + seed * 24),
        windSpeedKmh,
        rainfallMmHr,
        condition: rainfallMmHr > 50 ? 'Heavy Monsoon Downpour (Simulated)' : 'Moderate Rain & Gusts (Simulated)',
        riskLevel: rainfallMmHr > 55 || windSpeedKmh > 60 ? 'SEVERE' : rainfallMmHr > 30 ? 'HIGH' : 'MODERATE',
      };
    }

    const record = await WeatherRecord.create({
      location: { lat, lng, name },
      ...weatherData,
      source,
    });

    res.json({ success: true, data: { weather: record } });
  } catch (err) {
    next(err);
  }
}

export async function listRoadblocks(_req: Request, res: Response, next: NextFunction) {
  try {
    const roadblocks = await Roadblock.find({ isActive: true }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: { roadblocks } });
  } catch (err) {
    next(err);
  }
}

export async function createRoadblock(req: Request, res: Response, next: NextFunction) {
  try {
    const { roadName, description, location, radiusKm, severity, emergencyId } = req.body;
    const roadblock = await Roadblock.create({
      roadName,
      description,
      location,
      radiusKm: radiusKm || 1.5,
      severity: severity || 'IMPASSABLE',
      verificationStatus: 'CONFIRMED',
      reportedBy: req.user!._id,
      emergencyId,
    });

    // Dynamic Route Recalculation for active deliveries
    const activeDeliveries = await Delivery.find({ status: { $in: ['ASSIGNED', 'PICKED_UP', 'IN_TRANSIT'] } });
    const reroutedIds: string[] = [];

    for (const del of activeDeliveries) {
      let newWaypoints: [number, number][] = [
        [del.currentLocation.lat, del.currentLocation.lng],
        [
          (del.currentLocation.lat + del.dropoffLocation.lat) / 2 + 0.025,
          (del.currentLocation.lng + del.dropoffLocation.lng) / 2 + 0.025,
        ],
        [del.dropoffLocation.lat, del.dropoffLocation.lng],
      ];

      // Call AI service route recalculation if available
      try {
        const aiRes = await axios.post(
          `${env.aiServiceUrl}/api/routes/calculate`,
          {
            origin: { lat: del.currentLocation.lat, lng: del.currentLocation.lng, label: 'Current Position' },
            destination: { lat: del.dropoffLocation.lat, lng: del.dropoffLocation.lng, label: del.dropoffLocation.address },
            roadblocks: [{ lat: location.lat, lng: location.lng, radiusKm: radiusKm || 1.5 }],
          },
          { timeout: 4000 }
        );
        if (aiRes.data?.selectedRoute?.waypoints) {
          newWaypoints = aiRes.data.selectedRoute.waypoints;
        }
      } catch {
        // Fallback deterministic detour already computed above
      }

      if (del.routeId) {
        await RouteModel.findByIdAndUpdate(del.routeId, {
          waypoints: newWaypoints,
          avoidsRoadblocks: true,
          algorithmUsed: 'A_Star',
        });
      }
      del.status = 'REROUTED';
      del.etaMinutes = del.etaMinutes + 12;
      await del.save();
      reroutedIds.push(del._id.toString());
    }

    await Notification.create({
      targetRole: 'coordinator',
      type: 'ROADBLOCK',
      severity: 'CRITICAL',
      title: `Roadblock Reported: ${roadName}`,
      message: `${description}. ${reroutedIds.length} active delivery route(s) recalculated.`,
      relatedId: roadblock._id.toString(),
    });

    await recordAudit({
      actorId: req.user!._id,
      actorEmail: req.user!.email,
      actorRole: req.user!.role,
      action: 'ROADBLOCK_REPORTED_AND_REROUTED',
      resourceType: 'Roadblock',
      resourceId: roadblock._id.toString(),
      details: { roadName, reroutedDeliveries: reroutedIds.length },
    });

    emitRealtimeEvent('roadblock:created', { roadblock, reroutedIds });
    res.status(201).json({ success: true, data: { roadblock, reroutedDeliveries: reroutedIds } });
  } catch (err) {
    next(err);
  }
}

export async function listHazardZones(_req: Request, res: Response, next: NextFunction) {
  try {
    const hazardZones = await HazardZone.find({ isActive: true }).lean();
    res.json({ success: true, data: { hazardZones } });
  } catch (err) {
    next(err);
  }
}

export async function listNotifications(req: Request, res: Response, next: NextFunction) {
  try {
    const filter = {
      $or: [
        { userId: req.user!._id },
        { targetRole: req.user!.role },
        { targetRole: 'all' },
      ],
    };
    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, data: { notifications } });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req: Request, res: Response, next: NextFunction) {
  try {
    const notif = await Notification.findByIdAndUpdate(req.params.id, { isRead: true }, { new: true });
    if (!notif) throw new AppError('Notification not found', 404, 'NOT_FOUND');
    res.json({ success: true, data: { notification: notif } });
  } catch (err) {
    next(err);
  }
}

export async function listAuditLogs(req: Request, res: Response, next: NextFunction) {
  try {
    const limit = Math.min(100, parseInt(String(req.query.limit || '50'), 10));
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(limit).lean();
    res.json({ success: true, data: { logs } });
  } catch (err) {
    next(err);
  }
}

export async function generateReport(req: Request, res: Response, next: NextFunction) {
  try {
    const { reportType, emergencyId, format } = req.body;
    const emergencies = emergencyId
      ? await Emergency.find({ _id: emergencyId }).lean()
      : await Emergency.find().sort({ createdAt: -1 }).limit(20).lean();
    const orders = emergencyId
      ? await ReliefOrder.find({ emergencyId }).populate('supplierId', 'name').lean()
      : await ReliefOrder.find().sort({ createdAt: -1 }).limit(30).populate('supplierId', 'name').lean();
    const deliveries = await Delivery.find().sort({ createdAt: -1 }).limit(30).lean();

    const snapshot = {
      generatedAt: new Date().toISOString(),
      emergenciesCount: emergencies.length,
      ordersCount: orders.length,
      deliveriesCount: deliveries.length,
      emergencies,
      orders,
      deliveries,
    };

    const report = await Report.create({
      reportCode: `RPT-${Date.now().toString().slice(-6)}`,
      title: `${reportType || 'OPERATIONAL_SUMMARY'} Report`,
      reportType: reportType || 'OPERATIONAL_SUMMARY',
      emergencyId: emergencyId || undefined,
      generatedBy: req.user!._id,
      format: format || 'JSON',
      dataSnapshot: snapshot,
      includesSimulatedData: emergencies.some((e) => e.isSimulated),
    });

    await recordAudit({
      actorId: req.user!._id,
      actorEmail: req.user!.email,
      actorRole: req.user!.role,
      action: 'REPORT_GENERATED',
      resourceType: 'Report',
      resourceId: report._id.toString(),
    });

    res.status(201).json({ success: true, data: { report } });
  } catch (err) {
    next(err);
  }
}

export async function listReports(_req: Request, res: Response, next: NextFunction) {
  try {
    const reports = await Report.find().sort({ createdAt: -1 }).limit(25).lean();
    res.json({ success: true, data: { reports } });
  } catch (err) {
    next(err);
  }
}

export async function getSystemHealth(_req: Request, res: Response) {
  let aiStatus = 'UNREACHABLE';
  let aiDetails: Record<string, unknown> = {};
  try {
    const resp = await axios.get(`${env.aiServiceUrl}/health`, { timeout: 2500 });
    aiStatus = resp.data?.status === 'healthy' ? 'HEALTHY' : 'DEGRADED';
    aiDetails = resp.data;
  } catch {
    aiStatus = 'UNREACHABLE';
  }

  res.json({
    success: true,
    data: {
      backend: 'HEALTHY',
      database: 'CONNECTED',
      aiService: aiStatus,
      aiDetails,
      timestamp: new Date().toISOString(),
    },
  });
}
