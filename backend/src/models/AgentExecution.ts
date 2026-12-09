import mongoose, { Schema, Document } from 'mongoose';

export interface IAgentExecution extends Document {
  workflowId: string;
  emergencyId: mongoose.Types.ObjectId;
  agentName: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SKIPPED';
  startedAt: Date;
  completedAt?: Date;
  durationMs?: number;
  inputSummary: Record<string, unknown>;
  outputData: Record<string, unknown>;
  confidence?: number;
  explanation?: string;
  error?: string;
  createdAt: Date;
}

const AgentExecutionSchema = new Schema<IAgentExecution>(
  {
    workflowId: { type: String, required: true, index: true },
    emergencyId: { type: Schema.Types.ObjectId, ref: 'Emergency', required: true, index: true },
    agentName: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'SKIPPED'],
      default: 'PENDING',
    },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date },
    durationMs: { type: Number },
    inputSummary: { type: Schema.Types.Mixed, default: {} },
    outputData: { type: Schema.Types.Mixed, default: {} },
    confidence: { type: Number, min: 0, max: 1 },
    explanation: { type: String },
    error: { type: String },
  },
  { timestamps: true }
);

export const AgentExecution = mongoose.model<IAgentExecution>('AgentExecution', AgentExecutionSchema);
