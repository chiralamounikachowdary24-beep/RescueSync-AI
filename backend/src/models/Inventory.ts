import mongoose, { Schema, Document } from 'mongoose';

export interface IInventory extends Document {
  supplierId: mongoose.Types.ObjectId;
  warehouseId: mongoose.Types.ObjectId;
  itemType: string;
  category: 'Water' | 'Food' | 'Medical' | 'Shelter' | 'Equipment' | 'Clothing';
  unit: string;
  unitWeightKg: number;
  totalQty: number;
  reservedQty: number;
  availableQty: number;
  minThreshold: number;
  expiryDate?: Date;
  lastUpdatedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InventorySchema = new Schema<IInventory>(
  {
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
    warehouseId: { type: Schema.Types.ObjectId, ref: 'Warehouse', required: true, index: true },
    itemType: { type: String, required: true, trim: true, index: true },
    category: {
      type: String,
      enum: ['Water', 'Food', 'Medical', 'Shelter', 'Equipment', 'Clothing'],
      required: true,
      index: true,
    },
    unit: { type: String, required: true, default: 'units' },
    unitWeightKg: { type: Number, required: true, default: 1, min: 0.01 },
    totalQty: { type: Number, required: true, min: 0 },
    reservedQty: { type: Number, default: 0, min: 0 },
    availableQty: { type: Number, required: true, min: 0 },
    minThreshold: { type: Number, default: 50, min: 0 },
    expiryDate: { type: Date },
    lastUpdatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

InventorySchema.index({ supplierId: 1, warehouseId: 1, itemType: 1 }, { unique: true });

InventorySchema.pre('validate', function (next) {
  this.availableQty = Math.max(0, this.totalQty - this.reservedQty);
  next();
});

export const Inventory = mongoose.model<IInventory>('Inventory', InventorySchema);
