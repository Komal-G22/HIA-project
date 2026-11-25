
import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    const { id } = await params;

    const opportunity = await prisma.opportunity.findUnique({
      where: { id },
      include: {
        company: true,
        applications: true,
      },
    });

    if (!opportunity) {
      return NextResponse.json(
        { error: 'Opportunity not found' },
        { status: 404 }
      );
    }

    // Only allow posting company or admin to see applicants
    const canViewApplicants =
      user &&
      (user.role === 'ADMIN' || user.companyId === opportunity.companyId);

    return NextResponse.json({
      opportunity: {
        ...opportunity,
        applications: canViewApplicants ? opportunity.applications : [],
        applicationCount: opportunity.applications.length,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to fetch opportunity' },
      { status: 500 }
    );
  }
}
