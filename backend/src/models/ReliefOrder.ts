import mongoose, { Schema, Document } from 'mongoose';

export type ReliefOrderStatus =
  | 'AI_PROPOSED'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'SUPPLIER_ACCEPTED'
  | 'READY_FOR_PICKUP'
  | 'DRIVER_ASSIGNED'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'REJECTED'
  | 'CANCELLED';

export interface IReliefOrderItem {
  inventoryId?: mongoose.Types.ObjectId;
  itemType: string;
  unit: string;
  quantity: number;
  fulfilledQty: number;
  unitWeightKg: number;
}

export interface IReliefOrder extends Document {
  orderCode: string;
  idempotencyKey: string;
  emergencyId: mongoose.Types.ObjectId;
  workflowId?: string;
  supplierId: mongoose.Types.ObjectId;
  warehouseId?: mongoose.Types.ObjectId;
  driverId?: mongoose.Types.ObjectId;
  vehicleId?: mongoose.Types.ObjectId;
  routeId?: mongoose.Types.ObjectId;
  items: IReliefOrderItem[];
  status: ReliefOrderStatus;
  totalWeightKg: number;
  estimatedDistanceKm: number;
  estimatedDurationMin: number;
  aiConfidence?: number;
  aiRationale?: string;
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  approvalNote?: string;
  rejectionReason?: string;
  inventoryReserved: boolean;
  history: {
    status: ReliefOrderStatus;
    changedBy: mongoose.Types.ObjectId;
    note?: string;
    timestamp: Date;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const ReliefOrderSchema = new Schema<IReliefOrder>(
  {
    orderCode: { type: String, required: true, unique: true, index: true },
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    emergencyId: { type: Schema.Types.ObjectId, ref: 'Emergency', required: true, index: true },
    workflowId: { type: String, index: true },
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse' },
    driverId: { type: Schema.Types.ObjectId, ref: 'Driver', index: true },
    vehicleId: { type: Schema.Types.ObjectId, ref: 'Vehicle' },
    routeId: { type: Schema.Types.ObjectId, ref: 'Route' },
    items: [
      {
        inventoryId: { type: Schema.Types.ObjectId, ref: 'Inventory' },
        itemType: { type: String, required: true },
        unit: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        fulfilledQty: { type: Number, default: 0, min: 0 },
        unitWeightKg: { type: Number, default: 1, min: 0.01 },
      },
    ],
    status: {
      type: String,
      enum: [
        'AI_PROPOSED',
        'PENDING_APPROVAL',
        'APPROVED',
        'SUPPLIER_ACCEPTED',
        'READY_FOR_PICKUP',
        'DRIVER_ASSIGNED',
        'PICKED_UP',
        'IN_TRANSIT',
        'DELIVERED',
        'REJECTED',
        'CANCELLED',
      ],
      default: 'PENDING_APPROVAL',
      index: true,
    },
    totalWeightKg: { type: Number, default: 0, min: 0 },
    estimatedDistanceKm: { type: Number, default: 0, min: 0 },
    estimatedDurationMin: { type: Number, default: 0, min: 0 },
    aiConfidence: { type: Number, min: 0, max: 1 },
    aiRationale: { type: String },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    approvalNote: { type: String },
    rejectionReason: { type: String },
    inventoryReserved: { type: Boolean, default: false },
    history: [
      {
        status: { type: String, required: true },
        changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        note: { type: String },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const ReliefOrder = mongoose.model<IReliefOrder>('ReliefOrder', ReliefOrderSchema);
