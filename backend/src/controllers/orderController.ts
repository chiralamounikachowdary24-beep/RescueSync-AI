import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { ReliefOrder, ReliefOrderStatus } from '../models/ReliefOrder';
import { Inventory } from '../models/Inventory';
import { Emergency } from '../models/Emergency';
import { Vehicle } from '../models/Vehicle';
import { Driver } from '../models/Driver';
import { Delivery } from '../models/Delivery';
import { Supplier } from '../models/Supplier';
import { Notification } from '../models/Notification';
import { Workflow } from '../models/Workflow';
import { RouteModel } from '../models/Route';
import { AppError } from '../middleware/errorHandler';
import { isTransactionSupported } from '../config/database';
import { recordAudit } from '../services/auditService';
import { emitRealtimeEvent } from '../sockets/socketManager';

const createOrderSchema = z.object({
  idempotencyKey: z.string().min(4).optional(),
  emergencyId: z.string(),
  workflowId: z.string().optional(),
  supplierId: z.string(),
  warehouseId: z.string().optional(),
  items: z
    .array(
      z.object({
        inventoryId: z.string().optional(),
        itemType: z.string(),
        unit: z.string(),
        quantity: z.number().int().positive(),
        unitWeightKg: z.number().positive().default(1),
      })
    )
    .min(1),
  estimatedDistanceKm: z.number().min(0).default(15),
  estimatedDurationMin: z.number().min(0).default(35),
  aiConfidence: z.number().min(0).max(1).optional(),
  aiRationale: z.string().optional(),
  status: z.enum(['AI_PROPOSED', 'PENDING_APPROVAL']).optional(),
});

async function releaseReservedStock(order: any, session: mongoose.ClientSession | null) {
  if (!order.inventoryReserved) return;
  for (const item of order.items) {
    const query = item.inventoryId
      ? { _id: item.inventoryId }
      : { supplierId: order.supplierId, itemType: item.itemType };
    const inv = await Inventory.findOne(query).session(session);
    if (inv) {
      inv.reservedQty = Math.max(0, inv.reservedQty - item.quantity);
      inv.availableQty = Math.max(0, inv.totalQty - inv.reservedQty);
      await inv.save({ session: session || undefined });
    }
  }
  order.inventoryReserved = false;
}

export async function listOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.emergencyId) filter.emergencyId = req.query.emergencyId;

    if (req.user?.role === 'supplier') {
      const sup = await Supplier.findOne({ userId: req.user._id }).lean();
      if (sup) filter.supplierId = sup._id;
    } else if (req.user?.role === 'driver') {
      const drv = await Driver.findOne({ userId: req.user._id }).lean();
      if (drv) filter.driverId = drv._id;
    }

    const orders = await ReliefOrder.find(filter)
      .populate('emergencyId', 'incidentCode title category severity location status')
      .populate('supplierId', 'name location contactPhone')
      .populate({ path: 'driverId', populate: { path: 'userId', select: 'name phone' } })
      .populate('vehicleId', 'registrationNumber type capacityKg status')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: { orders } });
  } catch (err) {
    next(err);
  }
}

export async function createOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = createOrderSchema.parse(req.body);
    const idempotencyKey = parsed.idempotencyKey || uuidv4();

    // Prevent duplicate submissions
    const existing = await ReliefOrder.findOne({ idempotencyKey }).lean();
    if (existing) {
      return res.status(200).json({ success: true, data: { order: existing, deduplicated: true } });
    }

    const totalWeightKg = parsed.items.reduce((acc, i) => acc + i.quantity * i.unitWeightKg, 0);
    const orderCode = `ORD-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;

    const order = await ReliefOrder.create({
      orderCode,
      idempotencyKey,
      emergencyId: parsed.emergencyId,
      workflowId: parsed.workflowId,
      supplierId: parsed.supplierId,
      warehouseId: parsed.warehouseId,
      items: parsed.items.map((i) => ({ ...i, fulfilledQty: 0 })),
      status: parsed.status || 'PENDING_APPROVAL',
      totalWeightKg,
      estimatedDistanceKm: parsed.estimatedDistanceKm,
      estimatedDurationMin: parsed.estimatedDurationMin,
      aiConfidence: parsed.aiConfidence,
      aiRationale: parsed.aiRationale,
      history: [
        {
          status: parsed.status || 'PENDING_APPROVAL',
          changedBy: new mongoose.Types.ObjectId(req.user!._id),
          note: 'Relief order proposed',
          timestamp: new Date(),
        },
      ],
    });

    emitRealtimeEvent('order:created', { order });
    res.status(201).json({ success: true, data: { order } });
  } catch (err) {
    next(err);
  }
}

export async function approveOrder(req: Request, res: Response, next: NextFunction) {
  const session = isTransactionSupported() ? await mongoose.startSession() : null;
  if (session) session.startTransaction();

  try {
    const order = await ReliefOrder.findById(req.params.id).session(session);
    if (!order) throw new AppError('Relief order not found', 404, 'NOT_FOUND');

    if (!['AI_PROPOSED', 'PENDING_APPROVAL'].includes(order.status)) {
      throw new AppError(`Order in status ${order.status} cannot be approved`, 400, 'INVALID_STATE');
    }

    // Atomic inventory reservation
    if (!order.inventoryReserved) {
      for (const item of order.items) {
        const query = item.inventoryId
          ? { _id: item.inventoryId, availableQty: { $gte: item.quantity } }
          : { supplierId: order.supplierId, itemType: item.itemType, availableQty: { $gte: item.quantity } };

        const inv = await Inventory.findOneAndUpdate(
          query,
          {
            $inc: { reservedQty: item.quantity, availableQty: -item.quantity },
            $set: { lastUpdatedAt: new Date() },
          },
          { new: true, session: session || undefined }
        );

        if (!inv) {
          throw new AppError(
            `Insufficient available stock for ${item.itemType} (requested ${item.quantity})`,
            409,
            'INSUFFICIENT_STOCK'
          );
        }
        item.inventoryId = inv._id;
      }
      order.inventoryReserved = true;
    }

    order.status = 'APPROVED';
    order.approvedBy = new mongoose.Types.ObjectId(req.user!._id);
    order.approvedAt = new Date();
    order.approvalNote = req.body.note || 'Approved by Emergency Coordinator';
    order.history.push({
      status: 'APPROVED',
      changedBy: new mongoose.Types.ObjectId(req.user!._id),
      note: order.approvalNote,
      timestamp: new Date(),
    });
    await order.save({ session: session || undefined });

    await Emergency.findByIdAndUpdate(
      order.emergencyId,
      { status: 'APPROVED' },
      { session: session || undefined }
    );

    if (order.workflowId) {
      await Workflow.findOneAndUpdate(
        { workflowId: order.workflowId },
        { approvalStatus: 'APPROVED', status: 'APPROVED', currentStage: 'HUMAN_APPROVED' },
        { session: session || undefined }
      );
    }

    if (session) await session.commitTransaction();

    await Notification.create({
      targetRole: 'supplier',
      type: 'ORDER',
      severity: 'INFO',
      title: `Relief Order ${order.orderCode} Approved`,
      message: `Coordinator approved ${order.orderCode}. Inventory reserved; awaiting supplier confirmation.`,
      relatedId: order._id.toString(),
    });

    await recordAudit({
      actorId: req.user!._id,
      actorEmail: req.user!.email,
      actorRole: req.user!.role,
      action: 'ORDER_APPROVED',
      resourceType: 'ReliefOrder',
      resourceId: order._id.toString(),
      details: { orderCode: order.orderCode, note: order.approvalNote },
    });

    emitRealtimeEvent('order:updated', { order });
    emitRealtimeEvent('inventory:updated', { orderId: order._id });
    res.json({ success: true, data: { order } });
  } catch (err) {
    if (session) await session.abortTransaction();
    next(err);
  } finally {
    if (session) session.endSession();
  }
}

export async function rejectOrCancelOrder(req: Request, res: Response, next: NextFunction) {
  const session = isTransactionSupported() ? await mongoose.startSession() : null;
  if (session) session.startTransaction();

  try {
    const order = await ReliefOrder.findById(req.params.id).session(session);
    if (!order) throw new AppError('Relief order not found', 404, 'NOT_FOUND');

    const nextStatus: ReliefOrderStatus = req.body.action === 'CANCEL' ? 'CANCELLED' : 'REJECTED';
    if (['DELIVERED', 'CANCELLED'].includes(order.status)) {
      throw new AppError(`Cannot ${nextStatus.toLowerCase()} a ${order.status} order`, 400, 'INVALID_STATE');
    }

    await releaseReservedStock(order, session);
    order.status = nextStatus;
    order.rejectionReason = req.body.reason || `${nextStatus} by ${req.user!.role}`;
    order.history.push({
      status: nextStatus,
      changedBy: new mongoose.Types.ObjectId(req.user!._id),
      note: order.rejectionReason,
      timestamp: new Date(),
    });
    await order.save({ session: session || undefined });

    if (order.vehicleId) {
      await Vehicle.findByIdAndUpdate(order.vehicleId, { status: 'AVAILABLE' }, { session: session || undefined });
    }
    if (order.driverId) {
      await Driver.findByIdAndUpdate(order.driverId, { isAvailable: true }, { session: session || undefined });
    }

    if (session) await session.commitTransaction();

    await recordAudit({
      actorId: req.user!._id,
      actorEmail: req.user!.email,
      actorRole: req.user!.role,
      action: `ORDER_${nextStatus}`,
      resourceType: 'ReliefOrder',
      resourceId: order._id.toString(),
      details: { reason: order.rejectionReason },
    });

    emitRealtimeEvent('order:updated', { order });
    res.json({ success: true, data: { order } });
  } catch (err) {
    if (session) await session.abortTransaction();
    next(err);
  } finally {
    if (session) session.endSession();
  }
}

export async function supplierConfirmOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await ReliefOrder.findById(req.params.id);
    if (!order) throw new AppError('Relief order not found', 404, 'NOT_FOUND');

    const decision = req.body.decision as 'ACCEPT' | 'READY' | 'REJECT';
    if (decision === 'REJECT') {
      req.body.action = 'REJECT';
      return rejectOrCancelOrder(req, res, next);
    }

    const newStatus: ReliefOrderStatus = decision === 'READY' ? 'READY_FOR_PICKUP' : 'SUPPLIER_ACCEPTED';
    order.status = newStatus;
    order.history.push({
      status: newStatus,
      changedBy: new mongoose.Types.ObjectId(req.user!._id),
      note: req.body.note || `Supplier marked order ${newStatus}`,
      timestamp: new Date(),
    });
    await order.save();

    await recordAudit({
      actorId: req.user!._id,
      actorEmail: req.user!.email,
      actorRole: req.user!.role,
      action: `ORDER_${newStatus}`,
      resourceType: 'ReliefOrder',
      resourceId: order._id.toString(),
    });

    emitRealtimeEvent('order:updated', { order });
    res.json({ success: true, data: { order } });
  } catch (err) {
    next(err);
  }
}

export async function assignDriverAndVehicle(req: Request, res: Response, next: NextFunction) {
  try {
    const { vehicleId, driverId } = req.body;
    const order = await ReliefOrder.findById(req.params.id).populate('supplierId').populate('emergencyId');
    if (!order) throw new AppError('Relief order not found', 404, 'NOT_FOUND');

    if (!['APPROVED', 'SUPPLIER_ACCEPTED', 'READY_FOR_PICKUP'].includes(order.status)) {
      throw new AppError('Order must be approved or supplier-accepted before driver assignment', 400, 'INVALID_STATE');
    }

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle || vehicle.status !== 'AVAILABLE') {
      throw new AppError('Selected vehicle is not available', 409, 'VEHICLE_UNAVAILABLE');
    }
    if (vehicle.capacityKg < order.totalWeightKg) {
      throw new AppError(
        `Vehicle capacity (${vehicle.capacityKg} kg) is less than order weight (${order.totalWeightKg} kg)`,
        400,
        'CAPACITY_EXCEEDED'
      );
    }

    const resolvedDriverId = driverId || vehicle.driverId;
    if (!resolvedDriverId) {
      throw new AppError('No driver specified or linked to vehicle', 400, 'NO_DRIVER');
    }
    const driver = await Driver.findById(resolvedDriverId);
    if (!driver) throw new AppError('Driver not found', 404, 'NOT_FOUND');

    vehicle.status = 'ASSIGNED';
    await vehicle.save();
    driver.isAvailable = false;
    await driver.save();

    order.vehicleId = vehicle._id;
    order.driverId = driver._id;
    order.status = 'DRIVER_ASSIGNED';
    order.history.push({
      status: 'DRIVER_ASSIGNED',
      changedBy: new mongoose.Types.ObjectId(req.user!._id),
      note: `Assigned vehicle ${vehicle.registrationNumber}`,
      timestamp: new Date(),
    });
    await order.save();

    const supplierDoc: any = order.supplierId;
    const emergencyDoc: any = order.emergencyId;

    const pickupLoc = {
      lat: supplierDoc?.location?.lat || 17.4065,
      lng: supplierDoc?.location?.lng || 78.4772,
      address: supplierDoc?.location?.address || 'Supplier Warehouse',
    };
    const dropoffLoc = {
      lat: emergencyDoc?.location?.lat || 17.385,
      lng: emergencyDoc?.location?.lng || 78.4867,
      address: emergencyDoc?.location?.address || 'Emergency Zone',
    };

    const routeDoc = await RouteModel.create({
      routeCode: `RTE-${Date.now().toString().slice(-6)}`,
      emergencyId: order.emergencyId,
      orderId: order._id,
      origin: { ...pickupLoc, label: supplierDoc?.name || 'Origin' },
      destination: { ...dropoffLoc, label: emergencyDoc?.title || 'Destination' },
      waypoints: [
        [pickupLoc.lat, pickupLoc.lng],
        [(pickupLoc.lat + dropoffLoc.lat) / 2 + 0.01, (pickupLoc.lng + dropoffLoc.lng) / 2 - 0.01],
        [dropoffLoc.lat, dropoffLoc.lng],
      ],
      algorithmUsed: 'A_Star',
      distanceKm: order.estimatedDistanceKm || 14.5,
      durationMin: order.estimatedDurationMin || 32,
      hazardScore: 12,
      totalScore: 58.5,
      avoidsRoadblocks: true,
      isPrimarySelected: true,
    });

    const delivery = await Delivery.create({
      deliveryCode: `DEL-${Date.now().toString().slice(-6)}`,
      orderId: order._id,
      emergencyId: emergencyDoc._id,
      driverId: driver._id,
      vehicleId: vehicle._id,
      routeId: routeDoc._id,
      pickupLocation: pickupLoc,
      dropoffLocation: dropoffLoc,
      currentLocation: { ...pickupLoc, updatedAt: new Date(), isSimulated: true },
      status: 'ASSIGNED',
      etaMinutes: order.estimatedDurationMin || 32,
      progressPct: 0,
    });

    await Notification.create({
      userId: driver.userId,
      targetRole: 'driver',
      type: 'DELIVERY',
      severity: 'INFO',
      title: `New Delivery Assignment: ${delivery.deliveryCode}`,
      message: `Pickup from ${pickupLoc.address} to ${dropoffLoc.address}`,
      relatedId: delivery._id.toString(),
    });

    emitRealtimeEvent('order:updated', { order });
    emitRealtimeEvent('delivery:created', { delivery });
    res.json({ success: true, data: { order, delivery, route: routeDoc } });
  } catch (err) {
    next(err);
  }
}

export async function updateDeliveryProgress(req: Request, res: Response, next: NextFunction) {
  const session = isTransactionSupported() ? await mongoose.startSession() : null;
  if (session) session.startTransaction();

  try {
    const { status, lat, lng, progressPct, note, isSimulated } = req.body;
    const delivery = await Delivery.findById(req.params.deliveryId).session(session);
    if (!delivery) throw new AppError('Delivery not found', 404, 'NOT_FOUND');

    if (typeof lat === 'number' && typeof lng === 'number') {
      delivery.currentLocation = {
        lat,
        lng,
        updatedAt: new Date(),
        isSimulated: isSimulated ?? true,
      };
      delivery.checkpoints.push({
        lat,
        lng,
        note: note || `Status: ${status || delivery.status}`,
        timestamp: new Date(),
      });
    }

    if (typeof progressPct === 'number') delivery.progressPct = Math.min(100, Math.max(0, progressPct));
    if (status) delivery.status = status;

    const order = await ReliefOrder.findById(delivery.orderId).session(session);

    if (status === 'PICKED_UP' && order) {
      order.status = 'PICKED_UP';
      await Vehicle.findByIdAndUpdate(delivery.vehicleId, { status: 'IN_TRANSIT' }, { session: session || undefined });
    } else if (status === 'IN_TRANSIT' && order) {
      order.status = 'IN_TRANSIT';
      await Emergency.findByIdAndUpdate(delivery.emergencyId, { status: 'IN_PROGRESS' }, { session: session || undefined });
    } else if (status === 'DELIVERED' && order) {
      delivery.progressPct = 100;
      delivery.deliveredAt = new Date();
      delivery.etaMinutes = 0;

      order.status = 'DELIVERED';
      for (const item of order.items) {
        item.fulfilledQty = item.quantity;
        if (item.inventoryId) {
          await Inventory.findByIdAndUpdate(
            item.inventoryId,
            {
              $inc: { totalQty: -item.quantity, reservedQty: -item.quantity },
              $set: { lastUpdatedAt: new Date() },
            },
            { session: session || undefined }
          );
        }
      }
      order.inventoryReserved = false;

      // Update Emergency fulfilled quantities
      const emergency = await Emergency.findById(delivery.emergencyId).session(session);
      if (emergency) {
        for (const reqItem of emergency.requiredResources) {
          const delivered = order.items.find(
            (i) => i.itemType.toLowerCase() === reqItem.itemType.toLowerCase()
          );
          if (delivered) {
            reqItem.fulfilledQty += delivered.quantity;
            reqItem.allocatedQty = Math.max(reqItem.allocatedQty, reqItem.fulfilledQty);
          }
        }
        await emergency.save({ session: session || undefined });
      }

      await Vehicle.findByIdAndUpdate(delivery.vehicleId, { status: 'AVAILABLE' }, { session: session || undefined });
      await Driver.findByIdAndUpdate(
        delivery.driverId,
        { isAvailable: true, $inc: { completedDeliveries: 1 } },
        { session: session || undefined }
      );
    }

    if (order) {
      if (status && ['PICKED_UP', 'IN_TRANSIT', 'DELIVERED'].includes(status)) {
        order.history.push({
          status: order.status,
          changedBy: new mongoose.Types.ObjectId(req.user!._id),
          note: note || `Delivery updated to ${status}`,
          timestamp: new Date(),
        });
      }
      await order.save({ session: session || undefined });
    }

    await delivery.save({ session: session || undefined });
    if (session) await session.commitTransaction();

    emitRealtimeEvent('delivery:updated', { delivery });
    if (order) emitRealtimeEvent('order:updated', { order });

    res.json({ success: true, data: { delivery, order } });
  } catch (err) {
    if (session) await session.abortTransaction();
    next(err);
  } finally {
    if (session) session.endSession();
  }
}

export async function listDeliveries(req: Request, res: Response, next: NextFunction) {
  try {
    const filter: Record<string, unknown> = {};
    if (req.user?.role === 'driver') {
      const drv = await Driver.findOne({ userId: req.user._id }).lean();
      if (drv) filter.driverId = drv._id;
    }
    const deliveries = await Delivery.find(filter)
      .populate('orderId', 'orderCode status items totalWeightKg')
      .populate('emergencyId', 'incidentCode title severity location')
      .populate('vehicleId', 'registrationNumber type capacityKg')
      .populate({ path: 'driverId', populate: { path: 'userId', select: 'name phone' } })
      .populate('routeId')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: { deliveries } });
  } catch (err) {
    next(err);
  }
}
