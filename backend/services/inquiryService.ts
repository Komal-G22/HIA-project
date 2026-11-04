if (typeof window !== 'undefined') {
  throw new Error('InquiryService cannot be imported into a browser environment.');
}

import prisma from '../db/client';
import { logAuditEvent } from '../utils/logger';

export interface CreateInquiryDTO {
  fullName: string;
  companyName?: string;
  userType: string;
  email: string;
  phone: string;
  category: string;
  subject: string;
  message: string;
  attachmentUrl?: string;
}

export async function createContactInquiry(data: CreateInquiryDTO) {
  const count = await prisma.contactInquiry.count();
  const inquiryNo = `INQ-2026-${(1000 + count + 1).toString()}`;

  const inquiry = await prisma.contactInquiry.create({
    data: {
      inquiryNo,
      fullName: data.fullName,
      companyName: data.companyName || null,
      userType: data.userType,
      email: data.email,
      phone: data.phone,
      category: data.category,
      subject: data.subject,
      message: data.message,
      attachmentUrl: data.attachmentUrl || null,
      status: 'NEW',
    },
  });

  await logAuditEvent({
    action: 'CREATE_CONTACT_INQUIRY',
    performedBy: data.fullName,
    details: { inquiryNo, category: data.category, email: data.email },
  });

  return inquiry;
}

export async function updateInquiryStatus(
  inquiryId: string,
  data: {
    status?: string;
    adminResponse?: string;
  },
  adminUserId?: string
) {
  const updateData: any = {};
  if (data.status) updateData.status = data.status;
  if (data.adminResponse) {
    updateData.adminResponse = data.adminResponse;
    updateData.respondedAt = new Date();
  }

  const updated = await prisma.contactInquiry.update({
    where: { id: inquiryId },
    data: updateData,
  });

  await logAuditEvent({
    action: 'UPDATE_INQUIRY_STATUS',
    performedBy: adminUserId || 'ADMIN',
    details: { inquiryId, status: data.status },
  });

  return updated;
}
