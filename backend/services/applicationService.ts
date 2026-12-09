if (typeof window !== 'undefined') {
  throw new Error('ApplicationService cannot be imported into a browser environment.');
}

import prisma from '../db/client';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { logAuditEvent } from '../utils/logger';

export async function generateApplicationNumber(): Promise<string> {
  const count = await prisma.membershipApplication.count();
  const randomNum = 1000 + count + 1;
  return `APP-2026-${randomNum}`;
}

export async function generateMembershipNumber(): Promise<string> {
  const companyCount = await prisma.company.count();
  return `HIA-2026-${(100 + companyCount + 1).toString().padStart(4, '0')}`;
}

export interface CreateApplicationDTO {
  companyName: string;
  companyAddress: string;
  industryType: string;
  registrationDetails?: string;
  representativeName: string;
  representativeDesignation: string;
  email: string;
  phone: string;
  businessDescription?: string;
  membershipFee?: number;
  documents?: Array<{
    docType: string;
    fileName: string;
    fileUrl: string;
    fileSize?: number;
  }>;
}

export async function createApplication(data: CreateApplicationDTO) {
  const referenceNo = await generateApplicationNumber();

  const application = await prisma.membershipApplication.create({
    data: {
      referenceNo,
      companyName: data.companyName,
      companyAddress: data.companyAddress,
      industryType: data.industryType,
      registrationDetails: data.registrationDetails || 'GST Registered Enterprise',
      representativeName: data.representativeName,
      representativeDesignation: data.representativeDesignation,
      email: data.email,
      phone: data.phone,
      businessDescription: data.businessDescription || 'Industrial operations in KIADB Harohalli',
      membershipFee: data.membershipFee ?? 15000,
      status: 'PENDING_REVIEW',
      paymentStatus: 'UNPAID',
      documents: data.documents && data.documents.length > 0 ? {
        create: data.documents.map((doc) => ({
          docType: doc.docType,
          fileName: doc.fileName,
          fileUrl: doc.fileUrl,
          fileSize: doc.fileSize || 1024,
        })),
      } : undefined,
    },
    include: {
      documents: true,
    },
  });

  await logAuditEvent({
    action: 'CREATE_APPLICATION',
    performedBy: data.representativeName,
    details: { referenceNo, companyName: data.companyName },
  });

  return application;
}

export async function processApplicationPayment(
  applicationIdOrRef: string,
  paymentMethod: string = 'ONLINE_GATEWAY',
  transactionRef?: string
) {
  const application = await prisma.membershipApplication.findFirst({
    where: {
      OR: [{ id: applicationIdOrRef }, { referenceNo: applicationIdOrRef }],
    },
  });

  if (!application) {
    throw new Error('Membership application not found.');
  }

  const membershipNo = await generateMembershipNumber();
  const txnId = transactionRef || `TXN-HIA-${Date.now()}`;

  const result = await prisma.$transaction(async (tx) => {
    let company = await tx.company.findFirst({
      where: {
        OR: [{ contactEmail: application.email }, { name: application.companyName }],
      },
    });

    if (!company) {
      company = await tx.company.create({
        data: {
          name: application.companyName,
          membershipNo,
          sector: application.industryType,
          address: application.companyAddress,
          contactEmail: application.email,
          contactPhone: application.phone,
          productsServices: application.businessDescription || 'Industrial manufacturing & services',
          description: `${application.companyName} is an approved member of Harohalli Industrial Association operating in KIADB Harohalli.`,
          isPublic: true,
          status: 'ACTIVE',
          validUntil: new Date('2028-03-31'),
        },
      });
    } else {
      company = await tx.company.update({
        where: { id: company.id },
        data: {
          status: 'ACTIVE',
          membershipNo,
          isPublic: true,
        },
      });
    }

    let user = await tx.user.findUnique({
      where: { email: application.email },
    });

    if (!user) {
      const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
      user = await tx.user.create({
        data: {
          email: application.email,
          passwordHash,
          name: `${application.representativeName} (${application.representativeDesignation})`,
          role: 'MEMBER',
          phone: application.phone,
          companyId: company.id,
          emailVerified: false,
          passwordSetupComplete: false,
        },
      });
    } else {
      user = await tx.user.update({
        where: { id: user.id },
        data: {
          ...(user.role === 'ADMIN' ? {} : { role: 'MEMBER' }),
          companyId: company.id,
        },
      });
    }

    const updatedApp = await tx.membershipApplication.update({
      where: { id: application.id },
      data: {
        status: 'ACTIVE_MEMBER',
        paymentStatus: 'PAID',
        companyId: company.id,
        adminRemarks: `Payment verified via ${paymentMethod} (Txn: ${txnId}). Membership activated with No. ${membershipNo}`,
      },
    });

    await tx.notification.create({
      data: {
        userId: user.id,
        recipientRole: 'MEMBER',
        title: 'Welcome to Harohalli Industrial Association!',
        message: `Your membership application has been approved and payment verified. Your Membership Number is ${membershipNo}.`,
        link: '/member',
      },
    });

    return { application: updatedApp, company, membershipNo, transactionId: txnId };
  });

  await logAuditEvent({
    action: 'PROCESS_MEMBERSHIP_PAYMENT',
    performedBy: 'PAYMENT_GATEWAY',
    details: {
      applicationId: application.id,
      membershipNo,
      transactionId: txnId,
    },
  });

  return result;
}
