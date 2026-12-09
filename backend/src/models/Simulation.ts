import mongoose, { Schema, Document } from 'mongoose';

export interface ISimulation extends Document {
  simulationCode: string;
  scenarioName: string;
  status: 'IDLE' | 'RUNNING' | 'PAUSED' | 'COMPLETED';
  parameters: {
    severityMultiplier: number;
    affectedPopulation: number;
    inventoryScalePct: number;
    disabledRoadsCount: number;
    vehicleBreakdownsCount: number;
    weatherSeverity: string;
    demandMultiplier: number;
  };
  results: {
    responseTimeMin: number;
    totalResourcesAllocated: number;
    deliveryCompletionRatePct: number;
    avgTravelDistanceKm: number;
    unfulfilledDemandUnits: number;
    vehicleUtilizationPct: number;
    routeChangesCount: number;
  };
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const SimulationSchema = new Schema<ISimulation>(
  {
    simulationCode: { type: String, required: true, unique: true },
    scenarioName: { type: String, required: true },
    status: {
      type: String,
      enum: ['IDLE', 'RUNNING', 'PAUSED', 'COMPLETED'],
      default: 'IDLE',
    },
    parameters: { type: Schema.Types.Mixed, required: true },
    results: { type: Schema.Types.Mixed, default: {} },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const Simulation = mongoose.model<ISimulation>('Simulation', SimulationSchema);
