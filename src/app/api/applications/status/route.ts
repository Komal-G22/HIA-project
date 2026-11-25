import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const ref = searchParams.get('ref')?.trim();

  if (!ref) {
    return NextResponse.json({ error: 'Application reference number is required.' }, { status: 400 });
  }

  const application = await prisma.membershipApplication.findFirst({
    where: {
      OR: [{ referenceNo: ref }, { id: ref }],
    },
    include: { documents: true },
  });

  if (!application) {
    return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
  }

  if (
    user?.role === 'APPLICANT' &&
    application.email.toLowerCase() !== user.email.toLowerCase()
  ) {
    return NextResponse.json({ error: 'You can only view your own application.' }, { status: 403 });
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
      status: application.status,
      adminRemarks: application.adminRemarks,
      paymentStatus: application.paymentStatus,
      membershipFee: application.membershipFee,
      createdAt: application.createdAt,
      documents: application.documents,
    },
  });
}
