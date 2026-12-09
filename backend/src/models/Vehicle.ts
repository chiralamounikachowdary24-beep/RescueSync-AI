import mongoose, { Schema, Document } from 'mongoose';

export type VehicleType = 'Truck' | 'Van' | 'Ambulance' | 'Boat' | 'Helicopter' | 'Heavy_Carrier';
export type VehicleStatus = 'AVAILABLE' | 'ASSIGNED' | 'IN_TRANSIT' | 'MAINTENANCE' | 'UNAVAILABLE';

export interface IVehicle extends Document {
  registrationNumber: string;
  type: VehicleType;
  capacityKg: number;
  driverId?: mongoose.Types.ObjectId;
  currentLocation: {
    lat: number;
    lng: number;
    label?: string;
    isSimulated?: boolean;
  };
  status: VehicleStatus;
  fuelLevelPct: number;
  terrainCapabilities: string[];
  createdAt: Date;
  updatedAt: Date;
}

const VehicleSchema = new Schema<IVehicle>(
  {
    registrationNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: {
      type: String,
      enum: ['Truck', 'Van', 'Ambulance', 'Boat', 'Helicopter', 'Heavy_Carrier'],
      required: true,
      index: true,
    },
    capacityKg: { type: Number, required: true, min: 50 },
    driverId: { type: Schema.Types.ObjectId, ref: 'Driver', index: true },
    currentLocation: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      label: { type: String },
      isSimulated: { type: Boolean, default: true },
    },
    status: {
      type: String,
      enum: ['AVAILABLE', 'ASSIGNED', 'IN_TRANSIT', 'MAINTENANCE', 'UNAVAILABLE'],
      default: 'AVAILABLE',
      index: true,
    },
    fuelLevelPct: { type: Number, default: 100, min: 0, max: 100 },
    terrainCapabilities: [{ type: String }],
  },
  { timestamps: true }
);

export const Vehicle = mongoose.model<IVehicle>('Vehicle', VehicleSchema);
