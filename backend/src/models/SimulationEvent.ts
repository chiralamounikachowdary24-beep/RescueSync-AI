import mongoose, { Schema, Document } from 'mongoose';

export interface ISimulationEvent extends Document {
  simulationId: mongoose.Types.ObjectId;
  tick: number;
  eventType: string;
  description: string;
  metricsSnapshot: Record<string, unknown>;
  createdAt: Date;
}

const SimulationEventSchema = new Schema<ISimulationEvent>(
  {
    simulationId: { type: Schema.Types.ObjectId, ref: 'Simulation', required: true, index: true },
    tick: { type: Number, required: true },
    eventType: { type: String, required: true },
    description: { type: String, required: true },
    metricsSnapshot: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const SimulationEvent = mongoose.model<ISimulationEvent>('SimulationEvent', SimulationEventSchema);
