if (typeof window !== 'undefined') {
  throw new Error('GrievanceService cannot be imported into a browser environment.');
}

import prisma from '../db/client';
import { logAuditEvent } from '../utils/logger';

export interface CreateGrievanceDTO {
  companyId: string;
  submittedByUserId: string;
  category: string;
  subject: string;
  description: string;
  attachmentUrl?: string;
}

export async function createGrievance(data: CreateGrievanceDTO) {
  const count = await prisma.grievance.count();
  const referenceNo = `GRV-2026-${(1000 + count + 1).toString()}`;

  const grievance = await prisma.grievance.create({
    data: {
      referenceNo,
      companyId: data.companyId,
      submittedByUserId: data.submittedByUserId,
      category: data.category,
      subject: data.subject,
      description: data.description,
      attachmentUrl: data.attachmentUrl || null,
      status: 'SUBMITTED',
    },
    include: {
      company: { select: { id: true, name: true, membershipNo: true } },
      user: { select: { id: true, name: true, email: true } },
    },
  });

  await logAuditEvent({
    action: 'CREATE_GRIEVANCE',
    performedBy: data.submittedByUserId,
    details: { referenceNo, category: data.category, subject: data.subject },
  });

  return grievance;
}

export async function updateGrievanceStatus(
  grievanceId: string,
  data: {
    status?: string;
    assignedTo?: string;
    adminNotes?: string;
    adminResponse?: string;
  },
  adminUserId?: string
) {
  const updateData: any = {};
  if (data.status) updateData.status = data.status;
  if (data.assignedTo !== undefined) updateData.assignedTo = data.assignedTo;
  if (data.adminNotes !== undefined) updateData.adminNotes = data.adminNotes;
  if (data.adminResponse !== undefined) updateData.adminResponse = data.adminResponse;

  if (data.status === 'RESOLVED' || data.status === 'CLOSED') {
    updateData.resolvedAt = new Date();
  }

  const updated = await prisma.grievance.update({
    where: { id: grievanceId },
    data: updateData,
    include: {
      company: { select: { id: true, name: true, membershipNo: true } },
      user: { select: { id: true, name: true, email: true } },
    },
  });

  await logAuditEvent({
    action: 'UPDATE_GRIEVANCE_STATUS',
    performedBy: adminUserId || 'ADMIN',
    details: { grievanceId, newStatus: data.status, assignedTo: data.assignedTo },
  });

  return updated;
}
