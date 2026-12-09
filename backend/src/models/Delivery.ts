import mongoose, { Schema, Document } from 'mongoose';

export interface IDelivery extends Document {
  deliveryCode: string;
  orderId: mongoose.Types.ObjectId;
  emergencyId: mongoose.Types.ObjectId;
  driverId: mongoose.Types.ObjectId;
  vehicleId: mongoose.Types.ObjectId;
  routeId?: mongoose.Types.ObjectId;
  pickupLocation: { lat: number; lng: number; address: string };
  dropoffLocation: { lat: number; lng: number; address: string };
  currentLocation: { lat: number; lng: number; updatedAt: Date; isSimulated: boolean };
  status: 'ASSIGNED' | 'PICKED_UP' | 'IN_TRANSIT' | 'DELAYED' | 'REROUTED' | 'DELIVERED' | 'FAILED';
  etaMinutes: number;
  actualDurationMin?: number;
  progressPct: number;
  checkpoints: {
    lat: number;
    lng: number;
    note: string;
    timestamp: Date;
  }[];
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const DeliverySchema = new Schema<IDelivery>(
  {
    deliveryCode: { type: String, required: true, unique: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'ReliefOrder', required: true, unique: true },
    emergencyId: { type: Schema.Types.ObjectId, ref: 'Emergency', required: true, index: true },
    driverId: { type: Schema.Types.ObjectId, ref: 'Driver', required: true, index: true },
    vehicleId: { type: Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    routeId: { type: Schema.Types.ObjectId, ref: 'Route' },
    pickupLocation: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      address: { type: String, required: true },
    },
    dropoffLocation: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      address: { type: String, required: true },
    },
    currentLocation: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      updatedAt: { type: Date, default: Date.now },
      isSimulated: { type: Boolean, default: true },
    },
    status: {
      type: String,
      enum: ['ASSIGNED', 'PICKED_UP', 'IN_TRANSIT', 'DELAYED', 'REROUTED', 'DELIVERED', 'FAILED'],
      default: 'ASSIGNED',
      index: true,
    },
    etaMinutes: { type: Number, default: 30 },
    actualDurationMin: { type: Number },
    progressPct: { type: Number, default: 0, min: 0, max: 100 },
    checkpoints: [
      {
        lat: Number,
        lng: Number,
        note: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
    deliveredAt: { type: Date },
  },
  { timestamps: true }
);

export const Delivery = mongoose.model<IDelivery>('Delivery', DeliverySchema);
