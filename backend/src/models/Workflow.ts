import mongoose, { Schema, Document } from 'mongoose';

export interface IWorkflow extends Document {
  workflowId: string;
  emergencyId: mongoose.Types.ObjectId;
  currentStage: string;
  status: 'RUNNING' | 'AWAITING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'FAILED' | 'COMPLETED';
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'MODIFIED';
  agentResults: Record<string, unknown>;
  finalResponsePlan: Record<string, unknown>;
  proposedOrders: mongoose.Types.ObjectId[];
  retryCount: number;
  durationMs: number;
  errorDetails?: string;
  initiatedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const WorkflowSchema = new Schema<IWorkflow>(
  {
    workflowId: { type: String, required: true, unique: true, index: true },
    emergencyId: { type: Schema.Types.ObjectId, ref: 'Emergency', required: true, index: true },
    currentStage: { type: String, default: 'INITIALIZED' },
    status: {
      type: String,
      enum: ['RUNNING', 'AWAITING_APPROVAL', 'APPROVED', 'REJECTED', 'FAILED', 'COMPLETED'],
      default: 'RUNNING',
      index: true,
    },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'MODIFIED'],
      default: 'PENDING',
    },
    agentResults: { type: Schema.Types.Mixed, default: {} },
    finalResponsePlan: { type: Schema.Types.Mixed, default: {} },
    proposedOrders: [{ type: Schema.Types.ObjectId, ref: 'ReliefOrder' }],
    retryCount: { type: Number, default: 0 },
    durationMs: { type: Number, default: 0 },
    errorDetails: { type: String },
    initiatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const Workflow = mongoose.model<IWorkflow>('Workflow', WorkflowSchema);
