import { NextResponse, after } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { pretranslateContent } from '@/backend/services/translationService';
import { logAuditEvent } from '@/backend/utils/logger';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const user = await getCurrentUser();
    const adminView = searchParams.get('admin') === 'true';
    if (adminView && user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }
    const search = searchParams.get('search') || '';
    const sector = searchParams.get('sector');
    const type = searchParams.get('type');
    const location = searchParams.get('location');

    const opportunities = await prisma.opportunity.findMany({
      where: {
        ...(adminView ? {} : { status: 'PUBLISHED' }),
        AND: [
          sector && sector !== 'ALL' ? { industrySector: sector } : {},
          type && type !== 'ALL' ? { opportunityType: type } : {},
          location ? { location: { contains: location } } : {},
          search
            ? {
                OR: [
                  { title: { contains: search } },
                  { description: { contains: search } },
                  { skills: { contains: search } },
                  { company: { name: { contains: search } } },
                ],
              }
            : {},
        ],
      },
      include: {
        company: {
          select: { id: true, name: true, logo: true, sector: true, address: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!adminView) return NextResponse.json({ opportunities });

    const companies = await prisma.company.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ opportunities, companies });
  } catch (error: any) {
    console.error('[OPPORTUNITIES] Failed to fetch opportunities:', {
      name: typeof error?.name === 'string' ? error.name : 'UnknownError',
      ...(typeof error?.code === 'string' ? { code: error.code } : {}),
    });
    return NextResponse.json({ error: 'Failed to fetch opportunities' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== 'MEMBER' && user.role !== 'ADMIN')) {
      return NextResponse.json(
        { error: 'Only approved HIA members can publish opportunities.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      title,
      companyId,
      opportunityType,
      industrySector,
      location,
      employmentType,
      description,
      responsibilities,
      qualifications,
      skills,
      experience,
      salaryRange,
      vacancies,
      applicationOpeningDate,
      applicationDeadline,
    } = body;

    const targetCompanyId = user.role === 'ADMIN' && companyId ? companyId : user.companyId;

    if (!targetCompanyId) {
      return NextResponse.json({ error: 'Associated company ID is required.' }, { status: 400 });
    }

    if (!title || !description || !applicationDeadline) {
      return NextResponse.json({ error: 'Title, description, and application deadline are required.' }, { status: 400 });
    }

    const applicationDeadlineDate = new Date(applicationDeadline);
    if (Number.isNaN(applicationDeadlineDate.getTime())) {
      return NextResponse.json({ error: 'Application deadline is invalid.' }, { status: 400 });
    }
    const applicationOpeningDateValue = applicationOpeningDate
      ? new Date(applicationOpeningDate)
      : new Date();
    if (Number.isNaN(applicationOpeningDateValue.getTime())) {
      return NextResponse.json({ error: 'Application opening date is invalid.' }, { status: 400 });
    }
    const parsedVacancies = vacancies === undefined ? 1 : Number(vacancies);
    if (!Number.isInteger(parsedVacancies) || parsedVacancies < 1) {
      return NextResponse.json({ error: 'Vacancies must be a positive whole number.' }, { status: 400 });
    }
    const allowedStatuses = ['PENDING_APPROVAL', 'PUBLISHED', 'CLOSED', 'ARCHIVED'];
    const status =
      user.role === 'ADMIN' && body.status !== undefined
        ? String(body.status)
        : 'PUBLISHED';
    if (!allowedStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid opportunity status.' }, { status: 400 });
    }

    const opportunity = await prisma.opportunity.create({
      data: {
        title,
        companyId: targetCompanyId,
        opportunityType: opportunityType || 'JOB',
        industrySector: industrySector || 'Manufacturing',
        location: location || 'Harohalli Industrial Area, Ramanagara',
        employmentType: employmentType || 'Full-time',
        description,
        responsibilities: responsibilities || '',
        qualifications: qualifications || '',
        skills: skills || '',
        experience: experience || '',
        salaryRange: salaryRange || 'Disclosed upon interview',
        vacancies: parsedVacancies,
        applicationOpeningDate: applicationOpeningDateValue,
        applicationDeadline: applicationDeadlineDate,
        status,
      },
      include: {
        company: true,
      },
    });
    await logAuditEvent({
      action: 'CREATE_OPPORTUNITY',
      performedBy: user.email,
      details: { opportunityId: opportunity.id, title: opportunity.title, companyId: targetCompanyId },
    });

    // Schedule durable background translation caching via Next.js 15 after()
    after(async () => {
      try {
        await pretranslateContent({
          entityType: 'opportunity',
          entityId: opportunity.id,
          fields: {
            title: opportunity.title,
            description: opportunity.description,
            responsibilities: opportunity.responsibilities || '',
            qualifications: opportunity.qualifications || '',
          },
        });
      } catch (err) {
        console.warn('[HIA Pretranslate] Opportunity translation warning:', err);
      }
    });

    return NextResponse.json({ success: true, opportunity });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to publish opportunity: ' + error.message }, { status: 500 });
  }
}
