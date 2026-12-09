import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { getAdminAccessDenial } from '@/backend/services/applicationAccess';

const ALLOWED_STATUSES = [
  'PENDING_REVIEW',
  'UNDER_REVIEW',
  'MORE_INFO_REQUIRED',
  'APPROVED_AWAITING_PAYMENT',
  'PAYMENT_PENDING',
  'REJECTED',
];

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();

    const accessDenial = getAdminAccessDenial(user);
    if (accessDenial) {
      return NextResponse.json(
        { error: accessDenial.error },
        { status: accessDenial.status }
      );
    }

    const { id } = await params;

    const application = await prisma.membershipApplication.findFirst({
      where: {
        OR: [{ id }, { referenceNo: id }],
      },
      include: {
        documents: {
          select: { id: true, docType: true, fileName: true, fileSize: true, uploadedAt: true },
        },
      },
    });

    if (!application) {
      return NextResponse.json(
        { error: 'Application not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ application });
  } catch (error) {
    console.error('Error fetching application:', error);

    return NextResponse.json(
      { error: 'Unable to fetch application.' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();

    const accessDenial = getAdminAccessDenial(user);
    if (accessDenial) {
      return NextResponse.json(
        { error: accessDenial.error },
        { status: accessDenial.status }
      );
    }

    const { id } = await params;
    const body = await req.json();

    const { status, adminRemarks, membershipFee } = body;

    if (
      status === undefined &&
      adminRemarks === undefined &&
      membershipFee === undefined
    ) {
      return NextResponse.json(
        { error: 'No changes were provided.' },
        { status: 400 }
      );
    }

    if (
      status !== undefined &&
      !ALLOWED_STATUSES.includes(status)
    ) {
      return NextResponse.json(
        { error: 'Invalid application status.' },
        { status: 400 }
      );
    }

    if (
      adminRemarks !== undefined &&
      (typeof adminRemarks !== 'string' || adminRemarks.length > 5000)
    ) {
      return NextResponse.json(
        { error: 'Admin remarks must be text and cannot exceed 5000 characters.' },
        { status: 400 }
      );
    }

    let validatedFee: number | undefined;

    if (membershipFee !== undefined) {
      validatedFee = Number(membershipFee);

      if (
        !Number.isFinite(validatedFee) ||
        validatedFee <= 0 ||
        validatedFee > 100000000
      ) {
        return NextResponse.json(
          { error: 'Please provide a valid positive membership fee.' },
          { status: 400 }
        );
      }
    }

    const existing = await prisma.membershipApplication.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Application not found.' },
        { status: 404 }
      );
    }

    // Membership activation must happen only through the
    // separately verified payment activation workflow.
    if (existing.status === 'ACTIVE_MEMBER') {
      return NextResponse.json(
        { error: 'An active membership cannot be changed through this endpoint.' },
        { status: 409 }
      );
    }

    const updateData: {
      status?: string;
      adminRemarks?: string;
      membershipFee?: number;
      paymentLink?: string;
      paymentStatus?: string;
    } = {};

    if (status !== undefined) {
      updateData.status = status;
    }

    if (adminRemarks !== undefined) {
      updateData.adminRemarks = adminRemarks;
    }

    if (validatedFee !== undefined) {
      updateData.membershipFee = validatedFee;
    }

    // Generate the payment instruction page only after approval.
    if (status === 'APPROVED_AWAITING_PAYMENT') {
      updateData.paymentLink =
        `/application-status?ref=${encodeURIComponent(existing.referenceNo)}&pay=true`;

      updateData.paymentStatus = 'UNPAID';
    }

    const updated = await prisma.$transaction(async (tx) => {
      const application = await tx.membershipApplication.update({
        where: { id },
        data: updateData,
        include: {
          documents: {
            select: { id: true, docType: true, fileName: true, fileSize: true, uploadedAt: true },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          action: 'MEMBERSHIP_APPLICATION_UPDATED',
          performedBy: user.email,
          details: [
            `Application: ${existing.referenceNo}`,
            `Previous status: ${existing.status}`,
            `New status: ${application.status}`,
            `Remarks updated: ${adminRemarks !== undefined}`,
            `Membership fee updated: ${validatedFee !== undefined}`,
          ].join(' | '),
        },
      });

      return application;
    });

    return NextResponse.json({
      success: true,
      application: updated,
      message: 'Application updated successfully.',
    });
  } catch (error) {
    console.error('Error updating application:', error);

    return NextResponse.json(
      { error: 'Unable to update application.' },
      { status: 500 }
    );
  }
}
