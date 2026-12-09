import mongoose, { Schema, Document } from 'mongoose';

export interface IHazardZone extends Document {
  name: string;
  hazardType: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  center: { lat: number; lng: number };
  radiusKm: number;
  polygon?: [number, number][];
  emergencyId?: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const HazardZoneSchema = new Schema<IHazardZone>(
  {
    name: { type: String, required: true },
    hazardType: { type: String, required: true },
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'HIGH',
    },
    center: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    radiusKm: { type: Number, default: 3, min: 0.2 },
    polygon: [[Number]],
    emergencyId: { type: Schema.Types.ObjectId, ref: 'Emergency', index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const HazardZone = mongoose.model<IHazardZone>('HazardZone', HazardZoneSchema);
