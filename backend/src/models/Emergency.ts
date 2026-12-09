import mongoose, { Schema, Document } from 'mongoose';

export type EmergencyCategory =
  | 'Flood'
  | 'Cyclone'
  | 'Earthquake'
  | 'Landslide'
  | 'Wildfire'
  | 'Heavy Rainfall'
  | 'Infrastructure Failure'
  | 'Supply Chain Disruption';

export type SeverityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type EmergencyStatus =
  | 'REPORTED'
  | 'ANALYZING'
  | 'PLAN_PROPOSED'
  | 'APPROVED'
  | 'DISPATCHED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED';

export interface IResourceRequirement {
  itemType: string;
  unit: string;
  requiredQty: number;
  allocatedQty: number;
  fulfilledQty: number;
}

export interface IEmergency extends Document {
  incidentCode: string;
  title: string;
  category: EmergencyCategory;
  description: string;
  location: {
    lat: number;
    lng: number;
    address: string;
    district: string;
    state: string;
  };
  affectedPopulation: number;
  severity: SeverityLevel;
  priorityScore: number;
  status: EmergencyStatus;
  requiredResources: IResourceRequirement[];
  reportedBy: mongoose.Types.ObjectId;
  reportedAt: Date;
  aiConfidence?: number;
  aiSummary?: string;
  isSimulated: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ResourceRequirementSchema = new Schema<IResourceRequirement>(
  {
    itemType: { type: String, required: true, trim: true },
    unit: { type: String, required: true, default: 'units' },
    requiredQty: { type: Number, required: true, min: 0 },
    allocatedQty: { type: Number, default: 0, min: 0 },
    fulfilledQty: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const EmergencySchema = new Schema<IEmergency>(
  {
    incidentCode: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    category: {
      type: String,
      enum: [
        'Flood',
        'Cyclone',
        'Earthquake',
        'Landslide',
        'Wildfire',
        'Heavy Rainfall',
        'Infrastructure Failure',
        'Supply Chain Disruption',
      ],
      required: true,
      index: true,
    },
    description: { type: String, required: true, maxlength: 2000 },
    location: {
      lat: { type: Number, required: true, min: -90, max: 90 },
      lng: { type: Number, required: true, min: -180, max: 180 },
      address: { type: String, required: true },
      district: { type: String, required: true, index: true },
      state: { type: String, required: true, index: true },
    },
    affectedPopulation: { type: Number, required: true, min: 0 },
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'MEDIUM',
      index: true,
    },
    priorityScore: { type: Number, default: 50, min: 0, max: 100, index: true },
    status: {
      type: String,
      enum: [
        'REPORTED',
        'ANALYZING',
        'PLAN_PROPOSED',
        'APPROVED',
        'DISPATCHED',
        'IN_PROGRESS',
        'RESOLVED',
        'CLOSED',
      ],
      default: 'REPORTED',
      index: true,
    },
    requiredResources: [ResourceRequirementSchema],
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reportedAt: { type: Date, default: Date.now },
    aiConfidence: { type: Number, min: 0, max: 1 },
    aiSummary: { type: String },
    isSimulated: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

EmergencySchema.index({ status: 1, priorityScore: -1 });

export const Emergency = mongoose.model<IEmergency>('Emergency', EmergencySchema);
