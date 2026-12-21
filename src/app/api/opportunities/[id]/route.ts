
import { NextResponse, after } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { pretranslateContent } from '@/backend/services/translationService';
import { logAuditEvent } from '@/backend/utils/logger';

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
    console.error('[OPPORTUNITIES] Failed to fetch opportunity:', {
      name: typeof error?.name === 'string' ? error.name : 'UnknownError',
      ...(typeof error?.code === 'string' ? { code: error.code } : {}),
    });
    return NextResponse.json(
      { error: 'Failed to fetch opportunity' },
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
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const data: Record<string, unknown> = {};
    for (const field of [
      'title',
      'companyId',
      'opportunityType',
      'industrySector',
      'location',
      'employmentType',
      'description',
      'responsibilities',
      'qualifications',
      'skills',
      'experience',
      'salaryRange',
      'status',
    ]) {
      if (body[field] !== undefined) data[field] = body[field];
    }

    for (const field of ['vacancies', 'applicationOpeningDate', 'applicationDeadline'] as const) {
      if (body[field] !== undefined) {
        data[field] = field === 'vacancies' ? Number(body[field]) : new Date(body[field]);
      }
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'No fields to update.' }, { status: 400 });
    }
    if (typeof data.title === 'string' && !data.title.trim()) {
      return NextResponse.json({ error: 'Title cannot be empty.' }, { status: 400 });
    }
    if (typeof data.description === 'string' && !data.description.trim()) {
      return NextResponse.json({ error: 'Description cannot be empty.' }, { status: 400 });
    }
    if (data.status !== undefined && !['PENDING_APPROVAL', 'PUBLISHED', 'CLOSED', 'ARCHIVED'].includes(String(data.status))) {
      return NextResponse.json({ error: 'Invalid opportunity status.' }, { status: 400 });
    }
    if (data.vacancies !== undefined && (!Number.isInteger(data.vacancies) || Number(data.vacancies) < 1)) {
      return NextResponse.json({ error: 'Vacancies must be a positive whole number.' }, { status: 400 });
    }
    for (const field of ['applicationOpeningDate', 'applicationDeadline'] as const) {
      const value = data[field];
      if (value !== undefined && (!(value instanceof Date) || Number.isNaN(value.getTime()))) {
        return NextResponse.json({ error: `Invalid ${field}.` }, { status: 400 });
      }
    }
    if (typeof data.companyId === 'string') {
      const company = await prisma.company.findFirst({
        where: { id: data.companyId, status: 'ACTIVE' },
        select: { id: true },
      });
      if (!company) {
        return NextResponse.json({ error: 'Select an active member company.' }, { status: 400 });
      }
    }

    const opportunity = await prisma.opportunity.update({
      where: { id },
      data,
      include: { company: { select: { id: true, name: true } } },
    });
    await logAuditEvent({
      action: 'UPDATE_OPPORTUNITY',
      performedBy: user.email,
      details: { opportunityId: id, fields: Object.keys(data) },
    });

    after(async () => {
      try {
        await pretranslateContent({
          entityType: 'opportunity',
          entityId: id,
          fields: {
            title: opportunity.title,
            description: opportunity.description,
            responsibilities: opportunity.responsibilities || '',
            qualifications: opportunity.qualifications || '',
          },
        });
      } catch (error) {
        console.warn('[HIA Pretranslate] Opportunity translation warning:', error);
      }
    });

    return NextResponse.json({ success: true, opportunity });
  } catch (error) {
    console.error('[OPPORTUNITY] Update failed:', error);
    return NextResponse.json({ error: 'Failed to update opportunity' }, { status: 500 });
  }
}
