import mongoose, { Schema, Document } from 'mongoose';

export interface IRoadblock extends Document {
  roadName: string;
  description: string;
  location: { lat: number; lng: number };
  radiusKm: number;
  severity: 'MODERATE' | 'SEVERE' | 'IMPASSABLE';
  verificationStatus: 'REPORTED' | 'CONFIRMED' | 'CLEARED';
  reportedBy: mongoose.Types.ObjectId;
  emergencyId?: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const RoadblockSchema = new Schema<IRoadblock>(
  {
    roadName: { type: String, required: true },
    description: { type: String, required: true },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    radiusKm: { type: Number, default: 1.5, min: 0.1 },
    severity: {
      type: String,
      enum: ['MODERATE', 'SEVERE', 'IMPASSABLE'],
      default: 'IMPASSABLE',
    },
    verificationStatus: {
      type: String,
      enum: ['REPORTED', 'CONFIRMED', 'CLEARED'],
      default: 'CONFIRMED',
    },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    emergencyId: { type: Schema.Types.ObjectId, ref: 'Emergency', index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Roadblock = mongoose.model<IRoadblock>('Roadblock', RoadblockSchema);
