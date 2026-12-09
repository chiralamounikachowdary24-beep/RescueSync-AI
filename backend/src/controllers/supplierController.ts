import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Supplier } from '../models/Supplier';
import { Warehouse } from '../models/Warehouse';
import { Inventory } from '../models/Inventory';
import { AppError } from '../middleware/errorHandler';
import { recordAudit } from '../services/auditService';
import { emitRealtimeEvent } from '../sockets/socketManager';

const warehouseSchema = z.object({
  supplierId: z.string().optional(),
  name: z.string().min(2),
  code: z.string().min(2).optional(),
  location: z.object({
    lat: z.number(),
    lng: z.number(),
    address: z.string(),
    city: z.string(),
    state: z.string(),
  }),
  capacitySqFt: z.number().min(100).optional(),
});

const inventorySchema = z.object({
  supplierId: z.string().optional(),
  warehouseId: z.string(),
  itemType: z.string().min(2),
  category: z.enum(['Water', 'Food', 'Medical', 'Shelter', 'Equipment', 'Clothing']),
  unit: z.string().min(1),
  unitWeightKg: z.number().positive().default(1),
  totalQty: z.number().int().min(0),
  minThreshold: z.number().int().min(0).default(50),
});

export async function listSuppliers(req: Request, res: Response, next: NextFunction) {
  try {
    const filter: Record<string, unknown> = {};
    if (req.user?.role === 'supplier') {
      filter.userId = req.user._id;
    }
    const suppliers = await Supplier.find(filter).sort({ name: 1 }).lean();
    res.json({ success: true, data: { suppliers } });
  } catch (err) {
    next(err);
  }
}

export async function listWarehouses(req: Request, res: Response, next: NextFunction) {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.supplierId) filter.supplierId = req.query.supplierId;
    if (req.user?.role === 'supplier') {
      const sup = await Supplier.findOne({ userId: req.user._id }).lean();
      if (sup) filter.supplierId = sup._id;
    }
    const warehouses = await Warehouse.find(filter).populate('supplierId', 'name').lean();
    res.json({ success: true, data: { warehouses } });
  } catch (err) {
    next(err);
  }
}

export async function createWarehouse(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = warehouseSchema.parse(req.body);
    let supplierId = parsed.supplierId;
    if (req.user?.role === 'supplier') {
      const sup = await Supplier.findOne({ userId: req.user._id });
      if (!sup) throw new AppError('Supplier profile not found', 404, 'NOT_FOUND');
      supplierId = sup._id.toString();
    }
    if (!supplierId) throw new AppError('supplierId is required', 400, 'BAD_REQUEST');

    const warehouse = await Warehouse.create({
      supplierId,
      name: parsed.name,
      code: parsed.code || `WH-${Date.now().toString().slice(-6)}`,
      location: parsed.location,
      capacitySqFt: parsed.capacitySqFt || 15000,
    });

    await recordAudit({
      actorId: req.user?._id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      action: 'WAREHOUSE_CREATED',
      resourceType: 'Warehouse',
      resourceId: warehouse._id.toString(),
    });

    res.status(201).json({ success: true, data: { warehouse } });
  } catch (err) {
    next(err);
  }
}

export async function listInventory(req: Request, res: Response, next: NextFunction) {
  try {
    const filter: Record<string, unknown> = {};
    if (req.query.supplierId) filter.supplierId = req.query.supplierId;
    if (req.query.warehouseId) filter.warehouseId = req.query.warehouseId;
    if (req.query.category) filter.category = req.query.category;
    if (req.user?.role === 'supplier') {
      const sup = await Supplier.findOne({ userId: req.user._id }).lean();
      if (sup) filter.supplierId = sup._id;
    }
    const items = await Inventory.find(filter)
      .populate('supplierId', 'name location')
      .populate('warehouseId', 'name code location')
      .sort({ itemType: 1 })
      .lean();
    res.json({ success: true, data: { inventory: items } });
  } catch (err) {
    next(err);
  }
}

export async function upsertInventory(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = inventorySchema.parse(req.body);
    let supplierId = parsed.supplierId;
    if (req.user?.role === 'supplier') {
      const sup = await Supplier.findOne({ userId: req.user._id });
      if (!sup) throw new AppError('Supplier profile not found', 404, 'NOT_FOUND');
      supplierId = sup._id.toString();
    }
    if (!supplierId) throw new AppError('supplierId is required', 400, 'BAD_REQUEST');

    const existing = await Inventory.findOne({
      supplierId,
      warehouseId: parsed.warehouseId,
      itemType: parsed.itemType,
    });

    let item;
    if (existing) {
      if (parsed.totalQty < existing.reservedQty) {
        throw new AppError(
          `Total quantity (${parsed.totalQty}) cannot be less than reserved quantity (${existing.reservedQty})`,
          400,
          'INVALID_STOCK_UPDATE'
        );
      }
      existing.totalQty = parsed.totalQty;
      existing.availableQty = parsed.totalQty - existing.reservedQty;
      existing.minThreshold = parsed.minThreshold;
      existing.unitWeightKg = parsed.unitWeightKg;
      existing.lastUpdatedAt = new Date();
      item = await existing.save();
    } else {
      item = await Inventory.create({
        supplierId,
        warehouseId: parsed.warehouseId,
        itemType: parsed.itemType,
        category: parsed.category,
        unit: parsed.unit,
        unitWeightKg: parsed.unitWeightKg,
        totalQty: parsed.totalQty,
        reservedQty: 0,
        availableQty: parsed.totalQty,
        minThreshold: parsed.minThreshold,
      });
    }

    emitRealtimeEvent('inventory:updated', { item });
    await recordAudit({
      actorId: req.user?._id,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      action: 'INVENTORY_UPDATED',
      resourceType: 'Inventory',
      resourceId: item._id.toString(),
      details: { itemType: item.itemType, totalQty: item.totalQty, availableQty: item.availableQty },
    });

    res.status(200).json({ success: true, data: { item } });
  } catch (err) {
    next(err);
  }
}
