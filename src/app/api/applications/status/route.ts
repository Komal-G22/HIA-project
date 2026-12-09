import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { getApplicationAccessDenial } from '@/backend/services/applicationAccess';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const user = await getCurrentUser();
  const authenticationDenial = getApplicationAccessDenial(user);
  if (authenticationDenial) {
    return NextResponse.json(
      { error: authenticationDenial.error },
      { status: authenticationDenial.status }
    );
  }

  const { searchParams } = new URL(req.url);
  const ref = searchParams.get('ref')?.trim();

  if (!ref) {
    return NextResponse.json({ error: 'Application reference number is required.' }, { status: 400 });
  }

  const application = await prisma.membershipApplication.findFirst({
    where: {
      OR: [{ referenceNo: ref }, { id: ref }],
    },
    include: {
      documents: {
        select: { id: true, docType: true, fileName: true, fileSize: true, uploadedAt: true },
      },
    },
  });

  if (!application) {
    return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
  }

  const ownershipDenial = getApplicationAccessDenial(user, application.email);
  if (ownershipDenial) {
    return NextResponse.json(
      { error: ownershipDenial.error },
      { status: ownershipDenial.status }
    );
  }

  return NextResponse.json({
    application: {
      id: application.id,
      referenceNo: application.referenceNo,
      companyName: application.companyName,
      companyAddress: application.companyAddress,
      industryType: application.industryType,
      representativeName: application.representativeName,
      representativeDesignation: application.representativeDesignation,
      email: application.email,
      phone: application.phone,
      registrationDetails: application.registrationDetails,
      gstin: application.gstin,
      status: application.status,
      adminRemarks: application.adminRemarks,
      paymentStatus: application.paymentStatus,
      membershipFee: application.membershipFee,
      createdAt: application.createdAt,
      documents: application.documents,
    },
  });
}
