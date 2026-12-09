import mongoose, { Schema, Document } from 'mongoose';

export interface IRoute extends Document {
  routeCode: string;
  emergencyId?: mongoose.Types.ObjectId;
  orderId?: mongoose.Types.ObjectId;
  origin: { lat: number; lng: number; label: string };
  destination: { lat: number; lng: number; label: string };
  waypoints: [number, number][];
  algorithmUsed: 'Dijkstra' | 'A_Star' | 'OpenRouteService' | 'Simulated';
  distanceKm: number;
  durationMin: number;
  hazardScore: number;
  totalScore: number;
  avoidsRoadblocks: boolean;
  isPrimarySelected: boolean;
  alternatives: {
    label: string;
    algorithm: string;
    distanceKm: number;
    durationMin: number;
    hazardScore: number;
    totalScore: number;
    waypoints: [number, number][];
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const RouteSchema = new Schema<IRoute>(
  {
    routeCode: { type: String, required: true, unique: true },
    emergencyId: { type: Schema.Types.ObjectId, ref: 'Emergency', index: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'ReliefOrder', index: true },
    origin: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      label: { type: String, required: true },
    },
    destination: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      label: { type: String, required: true },
    },
    waypoints: [[Number]],
    algorithmUsed: {
      type: String,
      enum: ['Dijkstra', 'A_Star', 'OpenRouteService', 'Simulated'],
      default: 'A_Star',
    },
    distanceKm: { type: Number, required: true },
    durationMin: { type: Number, required: true },
    hazardScore: { type: Number, default: 0 },
    totalScore: { type: Number, required: true },
    avoidsRoadblocks: { type: Boolean, default: true },
    isPrimarySelected: { type: Boolean, default: true },
    alternatives: [
      {
        label: String,
        algorithm: String,
        distanceKm: Number,
        durationMin: Number,
        hazardScore: Number,
        totalScore: Number,
        waypoints: [[Number]],
      },
    ],
  },
  { timestamps: true }
);

export const RouteModel = mongoose.model<IRoute>('Route', RouteSchema);
