if (typeof window !== 'undefined') {
  throw new Error('NetworkingService cannot be imported into a browser environment.');
}

import prisma from '../db/client';
import { logAuditEvent } from '../utils/logger';

export interface CreateB2BInquiryDTO {
  senderCompanyId: string;
  recipientCompanyId: string;
  subject: string;
  message: string;
  attachmentUrl?: string;
}

export async function sendB2BInquiry(data: CreateB2BInquiryDTO, performedBy?: string) {
  const inquiry = await prisma.networkingInquiry.create({
    data: {
      senderCompanyId: data.senderCompanyId,
      recipientCompanyId: data.recipientCompanyId,
      subject: data.subject,
      message: data.message,
      attachmentUrl: data.attachmentUrl || null,
      status: 'SENT',
    },
    include: {
      senderCompany: { select: { id: true, name: true, membershipNo: true } },
      recipientCompany: { select: { id: true, name: true, membershipNo: true } },
    },
  });

  await logAuditEvent({
    action: 'SEND_B2B_INQUIRY',
    performedBy: performedBy || 'MEMBER',
    details: {
      senderCompanyId: data.senderCompanyId,
      recipientCompanyId: data.recipientCompanyId,
      subject: data.subject,
    },
  });

  return inquiry;
}

export async function getSuppliersDirectory(category?: string) {
  const where: any = {};
  if (category && category !== 'ALL') {
    where.category = category;
  }

  return prisma.supplier.findMany({
    where,
    orderBy: { name: 'asc' },
  });
}
