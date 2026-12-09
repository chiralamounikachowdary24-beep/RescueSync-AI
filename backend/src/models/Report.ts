import mongoose, { Schema, Document } from 'mongoose';

export interface IReport extends Document {
  reportCode: string;
  title: string;
  reportType: 'EMERGENCY_CLOSURE' | 'OPERATIONAL_SUMMARY' | 'INVENTORY_AUDIT' | 'SIMULATION_REPORT';
  emergencyId?: mongoose.Types.ObjectId;
  generatedBy: mongoose.Types.ObjectId;
  format: 'JSON' | 'CSV' | 'PDF';
  dataSnapshot: Record<string, unknown>;
  includesSimulatedData: boolean;
  createdAt: Date;
}

const ReportSchema = new Schema<IReport>(
  {
    reportCode: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    reportType: {
      type: String,
      enum: ['EMERGENCY_CLOSURE', 'OPERATIONAL_SUMMARY', 'INVENTORY_AUDIT', 'SIMULATION_REPORT'],
      required: true,
    },
    emergencyId: { type: Schema.Types.ObjectId, ref: 'Emergency' },
    generatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    format: { type: String, enum: ['JSON', 'CSV', 'PDF'], default: 'JSON' },
    dataSnapshot: { type: Schema.Types.Mixed, required: true },
    includesSimulatedData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Report = mongoose.model<IReport>('Report', ReportSchema);
