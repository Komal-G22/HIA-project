import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const [
      totalMembers,
      pendingApplications,
      activeMembersCount,
      totalEvents,
      totalRegistrations,
      openGrievances,
      totalOpportunities,
      newInquiries,
    ] = await Promise.all([
      prisma.company.count(),
      prisma.membershipApplication.count({ where: { status: { in: ['PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED_AWAITING_PAYMENT'] } } }),
      prisma.company.count({ where: { status: 'ACTIVE' } }),
      prisma.event.count(),
      prisma.eventRegistration.count(),
      prisma.grievance.count({ where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'IN_PROGRESS', 'ASSIGNED'] } } }),
      prisma.opportunity.count({ where: { status: 'PUBLISHED' } }),
      prisma.contactInquiry.count({ where: { status: 'NEW' } }),
    ]);

    const applications = await prisma.membershipApplication.findMany({
      where: { paymentStatus: 'PAID' },
      select: { membershipFee: true },
    });
    const totalMembershipFees = applications.reduce((sum, a) => sum + (a.membershipFee || 0), 0);

    const eventRegs = await prisma.eventRegistration.findMany({
      select: { totalAmount: true },
    });
    const totalEventCollections = eventRegs.reduce((sum, r) => sum + (r.totalAmount || 0), 0);

    return NextResponse.json({
      metrics: {
        totalMembers,
        pendingApplications,
        activeMembersCount,
        totalEvents,
        totalRegistrations,
        openGrievances,
        totalOpportunities,
        newInquiries,
        totalCollections: totalMembershipFees + totalEventCollections,
        totalMembershipFees,
        totalEventCollections,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch admin stats' }, { status: 500 });
  }
}
