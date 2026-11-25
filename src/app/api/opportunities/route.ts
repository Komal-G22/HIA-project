import { NextResponse, after } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { pretranslateContent } from '@/backend/services/translationService';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const sector = searchParams.get('sector');
    const type = searchParams.get('type');
    const location = searchParams.get('location');

    const opportunities = await prisma.opportunity.findMany({
      where: {
        status: 'PUBLISHED',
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

    return NextResponse.json({ opportunities });
  } catch (error: any) {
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
      applicationDeadline,
    } = body;

    const targetCompanyId = user.role === 'ADMIN' && companyId ? companyId : user.companyId;

    if (!targetCompanyId) {
      return NextResponse.json({ error: 'Associated company ID is required.' }, { status: 400 });
    }

    if (!title || !description || !applicationDeadline) {
      return NextResponse.json({ error: 'Title, description, and application deadline are required.' }, { status: 400 });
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
        vacancies: parseInt(vacancies) || 1,
        applicationDeadline: new Date(applicationDeadline),
        status: 'PUBLISHED',
      },
      include: {
        company: true,
      },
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
