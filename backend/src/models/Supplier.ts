import mongoose, { Schema, Document } from 'mongoose';

export interface ISupplier extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  registrationNumber: string;
  contactEmail: string;
  contactPhone: string;
  location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
    state: string;
  };
  categories: string[];
  reliabilityScore: number;
  isVerified: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SupplierSchema = new Schema<ISupplier>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    registrationNumber: { type: String, required: true, unique: true },
    contactEmail: { type: String, required: true, lowercase: true },
    contactPhone: { type: String, required: true },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true, index: true },
      state: { type: String, required: true },
    },
    categories: [{ type: String }],
    reliabilityScore: { type: Number, default: 0.9, min: 0, max: 1 },
    isVerified: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Supplier = mongoose.model<ISupplier>('Supplier', SupplierSchema);
