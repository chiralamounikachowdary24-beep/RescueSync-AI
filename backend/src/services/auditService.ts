import { AuditLog } from '../models/AuditLog';
import { logger } from '../utils/logger';

export interface AuditParams {
  actorId?: string;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
}

export async function recordAudit(params: AuditParams): Promise<void> {
  try {
    await AuditLog.create({
      actorId: params.actorId,
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      details: params.details || {},
      ipAddress: params.ipAddress,
    });
  } catch (err) {
    logger.warn('Failed to write audit log', {
      action: params.action,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
