import { NextResponse, after } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { pretranslateContent } from '@/backend/services/translationService';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const filter = searchParams.get('filter') || 'all';
    const search = searchParams.get('search') || '';

    const now = new Date();
    let dateFilter: any = {};

    if (filter === 'upcoming') {
      dateFilter = { gte: now };
    } else if (filter === 'past') {
      dateFilter = { lt: now };
    }

    const events = await prisma.event.findMany({
      where: {
        AND: [
          filter !== 'all' ? { date: dateFilter } : {},
          search
            ? {
                OR: [
                  { title: { contains: search } },
                  { description: { contains: search } },
                  { venue: { contains: search } },
                ],
              }
            : {},
        ],
      },
      include: {
        registrations: {
          include: {
            participants: true,
            company: {
              select: { id: true, name: true, membershipNo: true },
            },
          },
        },
      },
      orderBy: { date: 'asc' },
    });

    return NextResponse.json({ events });
  } catch (error: any) {
    console.error('Error fetching events:', error);
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 403 });
    }

    const body = await req.json();
    const {
      title,
      description,
      date,
      startTime,
      endTime,
      venue,
      registrationFee,
      registrationClosingDate,
      maxCapacity,
      maxParticipantsPerCompany,
      highlights,
      organizerInfo,
      bannerImage,
      isParticipantNamesPublic = true,
    } = body;

    if (!title || !date || !venue) {
      return NextResponse.json({ error: 'Title, date, and venue are required.' }, { status: 400 });
    }

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '') + '-' + Math.floor(Math.random() * 1000);

    const event = await prisma.event.create({
      data: {
        title,
        slug,
        bannerImage: bannerImage || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1000&auto=format&fit=crop&q=80',
        description: description || '',
        date: new Date(date),
        startTime: startTime || '10:00 AM',
        endTime: endTime || '01:00 PM',
        venue,
        registrationFee: parseFloat(registrationFee) || 0,
        registrationClosingDate: registrationClosingDate ? new Date(registrationClosingDate) : new Date(date),
        maxCapacity: parseInt(maxCapacity) || 100,
        maxParticipantsPerCompany: parseInt(maxParticipantsPerCompany) || 2,
        highlights: typeof highlights === 'string' ? highlights : JSON.stringify(highlights || []),
        organizerInfo: organizerInfo || 'Harohalli Industrial Association (HIA)',
        isParticipantNamesPublic: Boolean(isParticipantNamesPublic),
      },
    });

    // Schedule durable background translation caching via Next.js 15 after()
    after(async () => {
      try {
        await pretranslateContent({
          entityType: 'event',
          entityId: event.id,
          fields: {
            title: event.title,
            description: event.description,
            venue: event.venue,
          },
        });
      } catch (err) {
        console.warn('[HIA Pretranslate] Event translation warning:', err);
      }
    });

    return NextResponse.json({ success: true, event });
  } catch (error: any) {
    console.error('Error creating event:', error);
    return NextResponse.json({ error: 'Failed to create event: ' + error.message }, { status: 500 });
  }
}
