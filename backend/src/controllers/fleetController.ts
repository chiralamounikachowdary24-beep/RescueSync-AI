import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Vehicle } from '../models/Vehicle';
import { Driver } from '../models/Driver';
import { AppError } from '../middleware/errorHandler';
import { recordAudit } from '../services/auditService';
import { emitRealtimeEvent } from '../sockets/socketManager';

const createVehicleSchema = z.object({
  registrationNumber: z.string().min(4).max(20),
  type: z.enum(['Truck', 'Van', 'Ambulance', 'Boat', 'Helicopter', 'Heavy_Carrier']),
  capacityKg: z.number().min(50),
  currentLocation: z
    .object({
      lat: z.number(),
      lng: z.number(),
      label: z.string().optional(),
    })
    .optional(),
  terrainCapabilities: z.array(z.string()).optional(),
});

export async function listVehicles(req: Request, res: Response, next: NextFunction) {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.type) filter.type = req.query.type;
    const vehicles = await Vehicle.find(filter)
      .populate({ path: 'driverId', populate: { path: 'userId', select: 'name email phone' } })
      .sort({ status: 1, capacityKg: -1 })
      .lean();
    res.json({ success: true, data: { vehicles } });
  } catch (err) {
    next(err);
  }
}

export async function createVehicle(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = createVehicleSchema.parse(req.body);
    let driverId;
    if (req.user?.role === 'driver') {
      const driver = await Driver.findOne({ userId: req.user._id });
      if (driver) driverId = driver._id;
    }

    const vehicle = await Vehicle.create({
      registrationNumber: parsed.registrationNumber.toUpperCase(),
      type: parsed.type,
      capacityKg: parsed.capacityKg,
      driverId,
      currentLocation: parsed.currentLocation || {
        lat: 17.385,
        lng: 78.4867,
        label: 'Hyderabad Central Depot',
        isSimulated: true,
      },
      terrainCapabilities: parsed.terrainCapabilities || ['Urban', 'Highway'],
    });

    if (driverId) {
      await Driver.findByIdAndUpdate(driverId, { vehicleId: vehicle._id });
    }

    await recordAudit({
      actorId: req.user?._id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      action: 'VEHICLE_REGISTERED',
      resourceType: 'Vehicle',
      resourceId: vehicle._id.toString(),
    });

    res.status(201).json({ success: true, data: { vehicle } });
  } catch (err) {
    next(err);
  }
}

export async function updateVehicleStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { status, currentLocation, fuelLevelPct } = req.body;
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) throw new AppError('Vehicle not found', 404, 'NOT_FOUND');

    if (status) vehicle.status = status;
    if (currentLocation) vehicle.currentLocation = { ...vehicle.currentLocation, ...currentLocation };
    if (typeof fuelLevelPct === 'number') vehicle.fuelLevelPct = fuelLevelPct;
    await vehicle.save();

    emitRealtimeEvent('vehicle:updated', { vehicle });
    res.json({ success: true, data: { vehicle } });
  } catch (err) {
    next(err);
  }
}

export async function listDrivers(req: Request, res: Response, next: NextFunction) {
  try {
    const drivers = await Driver.find()
      .populate('userId', 'name email phone')
      .populate('vehicleId', 'registrationNumber type capacityKg status')
      .lean();
    res.json({ success: true, data: { drivers } });
  } catch (err) {
    next(err);
  }
}

export async function toggleDriverAvailability(req: Request, res: Response, next: NextFunction) {
  try {
    const driver = await Driver.findOne({ userId: req.user!._id });
    if (!driver) throw new AppError('Driver profile not found', 404, 'NOT_FOUND');
    driver.isAvailable = typeof req.body.isAvailable === 'boolean' ? req.body.isAvailable : !driver.isAvailable;
    await driver.save();
    res.json({ success: true, data: { driver } });
  } catch (err) {
    next(err);
  }
}
