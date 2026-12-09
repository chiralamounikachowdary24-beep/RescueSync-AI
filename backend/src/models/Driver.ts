import mongoose, { Schema, Document } from 'mongoose';

export interface IDriver extends Document {
  userId: mongoose.Types.ObjectId;
  licenseNumber: string;
  phone: string;
  vehicleId?: mongoose.Types.ObjectId;
  isAvailable: boolean;
  currentLocation: {
    lat: number;
    lng: number;
    updatedAt: Date;
    isSimulated: boolean;
  };
  completedDeliveries: number;
  rating: number;
  createdAt: Date;
  updatedAt: Date;
}

const DriverSchema = new Schema<IDriver>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    licenseNumber: { type: String, required: true, unique: true },
    phone: { type: String, required: true },
    vehicleId: { type: Schema.Types.ObjectId, ref: 'Vehicle' },
    isAvailable: { type: Boolean, default: true, index: true },
    currentLocation: {
      lat: { type: Number, default: 17.385 },
      lng: { type: Number, default: 78.4867 },
      updatedAt: { type: Date, default: Date.now },
      isSimulated: { type: Boolean, default: true },
    },
    completedDeliveries: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 4.8, min: 0, max: 5 },
  },
  { timestamps: true }
);

export const Driver = mongoose.model<IDriver>('Driver', DriverSchema);
