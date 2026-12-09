import mongoose, { Schema, Document } from 'mongoose';

export interface INotification extends Document {
  userId?: mongoose.Types.ObjectId;
  targetRole?: 'super_admin' | 'coordinator' | 'supplier' | 'driver' | 'all';
  type: 'EMERGENCY' | 'AI_WORKFLOW' | 'ORDER' | 'DELIVERY' | 'ROADBLOCK' | 'SYSTEM';
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  relatedId?: string;
  isRead: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    targetRole: {
      type: String,
      enum: ['super_admin', 'coordinator', 'supplier', 'driver', 'all'],
      default: 'all',
      index: true,
    },
    type: {
      type: String,
      enum: ['EMERGENCY', 'AI_WORKFLOW', 'ORDER', 'DELIVERY', 'ROADBLOCK', 'SYSTEM'],
      required: true,
    },
    severity: {
      type: String,
      enum: ['INFO', 'WARNING', 'CRITICAL'],
      default: 'INFO',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    relatedId: { type: String },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
