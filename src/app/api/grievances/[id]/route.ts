import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const { status, assignedTo, adminNotes, adminResponse } = body;

    const grievance = await prisma.grievance.findUnique({
      where: { id },
      include: { user: true, company: true },
    });

    if (!grievance) {
      return NextResponse.json({ error: 'Grievance not found' }, { status: 404 });
    }

    const updateData: any = {};
    if (status) updateData.status = status;
    if (assignedTo !== undefined) updateData.assignedTo = assignedTo;
    if (adminNotes !== undefined) updateData.adminNotes = adminNotes;
    if (adminResponse !== undefined) updateData.adminResponse = adminResponse;
    if (status === 'RESOLVED' || status === 'CLOSED') {
      updateData.resolvedAt = new Date();
    }

    const updated = await prisma.grievance.update({
      where: { id },
      data: updateData,
    });

    // Notify member user
    if (grievance.submittedByUserId) {
      await prisma.notification.create({
        data: {
          userId: grievance.submittedByUserId,
          recipientRole: 'MEMBER',
          title: `Grievance Status Update: ${grievance.referenceNo}`,
          message: `Your grievance "${grievance.subject}" status is now ${status}. ${adminResponse ? 'Response: ' + adminResponse : ''}`,
          link: '/member/grievances',
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Grievance updated successfully',
      grievance: updated,
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to update grievance: ' + error.message }, { status: 500 });
  }
}
