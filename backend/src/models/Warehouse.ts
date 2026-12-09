import mongoose, { Schema, Document } from 'mongoose';

export interface IWarehouse extends Document {
  supplierId: mongoose.Types.ObjectId;
  name: string;
  code: string;
  location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
    state: string;
  };
  capacitySqFt: number;
  isOperational: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const WarehouseSchema = new Schema<IWarehouse>(
  {
    supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
    },
    capacitySqFt: { type: Number, default: 10000, min: 100 },
    isOperational: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Warehouse = mongoose.model<IWarehouse>('Warehouse', WarehouseSchema);
