import prisma from '../db/client';

export type LogLevel = 'INFO' | 'WARN' | 'ERROR';

export async function logAuditEvent(params: {
  action: string;
  performedBy?: string;
  details: Record<string, any> | string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        action: params.action,
        performedBy: params.performedBy || 'SYSTEM',
        details: typeof params.details === 'string' ? params.details : JSON.stringify(params.details),
      },
    });
  } catch (error) {
    console.error('[AuditLog] Failed to persist audit record:', error);
  }
}

export function logServer(level: LogLevel, context: string, message: string, data?: any) {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [${level}] [${context}]`;
  if (level === 'ERROR') {
    console.error(prefix, message, data ?? '');
  } else if (level === 'WARN') {
    console.warn(prefix, message, data ?? '');
  } else {
    console.log(prefix, message, data ?? '');
  }
}
