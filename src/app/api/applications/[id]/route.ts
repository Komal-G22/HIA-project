import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // Can search either by ID or ReferenceNo
    const application = await prisma.membershipApplication.findFirst({
      where: {
        OR: [{ id }, { referenceNo: id }],
      },
      include: {
        documents: true,
      },
    });

    if (!application) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    return NextResponse.json({ application });
  } catch (error: any) {
    return NextResponse.json({ error: 'Error fetching application' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 403 });
    }

    const { id } = params;
    const body = await req.json();
    const { status, adminRemarks, membershipFee } = body;

    const existing = await prisma.membershipApplication.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const updateData: any = {};
    if (status) updateData.status = status;
    if (adminRemarks !== undefined) updateData.adminRemarks = adminRemarks;
    if (membershipFee !== undefined) updateData.membershipFee = parseFloat(membershipFee);

    // If approved and awaiting payment, generate payment link
    if (status === 'APPROVED_AWAITING_PAYMENT') {
      updateData.paymentLink = `/application-status?ref=${existing.referenceNo}&pay=true`;
      updateData.paymentStatus = 'UNPAID';
    }

    const updated = await prisma.membershipApplication.update({
      where: { id },
      data: updateData,
      include: { documents: true },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: 'MEMBERSHIP_APPLICATION_UPDATED',
        performedBy: user.email,
        details: `Application ${existing.referenceNo} updated to status ${status}. Remarks: ${adminRemarks || 'None'}`,
      },
    });

    return NextResponse.json({
      success: true,
      application: updated,
      message: `Application status updated to ${status}`,
    });
  } catch (error: any) {
    console.error('Error updating application:', error);
    return NextResponse.json({ error: 'Failed to update application' }, { status: 500 });
  }
}
