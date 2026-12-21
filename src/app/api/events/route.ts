import { NextResponse, after } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { pretranslateContent } from '@/backend/services/translationService';
import { logAuditEvent } from '@/backend/utils/logger';

function isSafeImageUrl(value: string) {
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const user = await getCurrentUser();
    const adminView = searchParams.get('admin') === 'true';
    if (adminView && user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const filter = searchParams.get('filter') || 'all';
    const search = searchParams.get('search') || '';

    const now = new Date();
    let dateFilter: any = {};
    let typeFilter: any = {};

    if (filter === 'upcoming') {
      dateFilter = { gte: now };
      typeFilter = { eventType: 'UPCOMING' };
    } else if (filter === 'past') {
      dateFilter = { lt: now };
      // Keep completed legacy events visible as historical entries without rewriting their rows.
      typeFilter = { OR: [{ eventType: 'PAST' }, { status: 'COMPLETED' }] };
    }

    const events = await prisma.event.findMany({
      where: {
        AND: [
          adminView ? {} : { isPublicVisible: true },
          typeFilter,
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
      orderBy: { date: filter === 'past' ? 'desc' : 'asc' },
    });

    if (adminView) return NextResponse.json({ events });

    const publicEvent = (event: (typeof events)[number]) => {
      const isPast = event.eventType === 'PAST' || (event.status === 'COMPLETED' && event.date < now);
      return { ...event, ...(isPast ? { eventType: 'PAST' } : {}) };
    };

    if (user?.role === 'MEMBER' && user.companyId) {
      return NextResponse.json({
        events: events.map((event) => ({
          ...publicEvent(event),
          registrations: publicEvent(event).eventType === 'PAST' ? [] : event.registrations.filter(
            (registration) => registration.company.id === user.companyId
          ),
        })),
      });
    }

    return NextResponse.json({
      events: events.map((event) => ({
        ...publicEvent(event),
        registrations: publicEvent(event).eventType === 'PAST' ? [] : event.registrations.map((registration) => ({
          participants: registration.participants.map(() => ({})),
        })),
      })),
    });
  } catch (error: any) {
    console.error('[EVENTS] Failed to fetch events:', {
      name: typeof error?.name === 'string' ? error.name : 'UnknownError',
      ...(typeof error?.code === 'string' ? { code: error.code } : {}),
    });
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
      isPublicVisible = true,
      status = 'UPCOMING',
      eventType = 'UPCOMING',
      gallery = [],
      dignitaries = null,
      attendeeInfo = null,
    } = body;

    if (!title || typeof title !== 'string' || !title.trim() || title.length > 200 || typeof date !== 'string' || !date || (eventType === 'UPCOMING' && !venue)) {
      return NextResponse.json({ error: eventType === 'PAST' ? 'A valid title and date are required.' : 'Title, date, and venue are required.' }, { status: 400 });
    }
    if (!['UPCOMING', 'PAST'].includes(eventType)) {
      return NextResponse.json({ error: 'Invalid event type.' }, { status: 400 });
    }
    if (!Array.isArray(gallery) || gallery.length > 50 || gallery.some((item) => typeof item !== 'string' || !isSafeImageUrl(item))) {
      return NextResponse.json({ error: 'Gallery must contain valid image URLs.' }, { status: 400 });
    }
    for (const [field, value] of Object.entries({ description, startTime, endTime, venue, highlights, organizerInfo, dignitaries, attendeeInfo })) {
      if (value !== undefined && value !== null && (typeof value !== 'string' || value.length > 20000)) {
        return NextResponse.json({ error: `${field} must be text no longer than 20,000 characters.` }, { status: 400 });
      }
    }
    const eventDate = new Date(date);
    const closingDate = eventType === 'PAST' ? null : registrationClosingDate ? new Date(registrationClosingDate) : new Date(date);
    const fee = registrationFee === undefined ? 0 : Number(registrationFee);
    const capacity = maxCapacity === undefined ? 100 : Number(maxCapacity);
    const companyCapacity =
      maxParticipantsPerCompany === undefined ? 2 : Number(maxParticipantsPerCompany);
    const validStatuses = ['UPCOMING', 'COMPLETED', 'CANCELLED'];
    const safeBanner = typeof bannerImage === 'string' && bannerImage.trim()
      ? bannerImage.trim()
      : eventType === 'PAST' ? null : 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1000&auto=format&fit=crop&q=80';
    if (Number.isNaN(eventDate.getTime()) || (closingDate && Number.isNaN(closingDate.getTime()))) {
      return NextResponse.json({ error: 'Event and registration dates must be valid.' }, { status: 400 });
    }
    if (eventType === 'PAST' && eventDate >= new Date()) {
      return NextResponse.json({ error: 'Past event date must be earlier than today.' }, { status: 400 });
    }
    if (eventType === 'UPCOMING' && (!Number.isFinite(fee) || fee < 0)) {
      return NextResponse.json({ error: 'Registration fee must be zero or more.' }, { status: 400 });
    }
    if (eventType === 'UPCOMING' && (!Number.isInteger(capacity) || capacity < 1 || !Number.isInteger(companyCapacity) || companyCapacity < 1)) {
      return NextResponse.json({ error: 'Event capacity values must be positive whole numbers.' }, { status: 400 });
    }
    if (eventType === 'UPCOMING' && !validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid event status.' }, { status: 400 });
    }
    if (safeBanner && !isSafeImageUrl(safeBanner)) {
      return NextResponse.json({ error: 'Banner image must be a relative path or HTTP(S) URL.' }, { status: 400 });
    }
    if (
      (body.isParticipantNamesPublic !== undefined && typeof body.isParticipantNamesPublic !== 'boolean') ||
      (body.isPublicVisible !== undefined && typeof body.isPublicVisible !== 'boolean')
    ) {
      return NextResponse.json({ error: 'Visibility options must be boolean values.' }, { status: 400 });
    }

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '') + '-' + Math.floor(Math.random() * 1000);

    const event = await prisma.event.create({
      data: {
        title,
        slug,
        bannerImage: safeBanner,
        description: description || '',
        date: eventDate,
        startTime: eventType === 'PAST' ? (startTime || '') : (startTime || '10:00 AM'),
        endTime: eventType === 'PAST' ? (endTime || '') : (endTime || '01:00 PM'),
        venue: venue || null,
        registrationFee: fee,
        registrationClosingDate: closingDate,
        maxCapacity: capacity,
        maxParticipantsPerCompany: companyCapacity,
        highlights: typeof highlights === 'string' ? highlights : JSON.stringify(highlights || []),
        organizerInfo: organizerInfo || '',
        eventType,
        gallery,
        dignitaries,
        attendeeInfo,
        isParticipantNamesPublic: Boolean(isParticipantNamesPublic),
        isPublicVisible: Boolean(isPublicVisible),
        status,
      },
    });
    await logAuditEvent({
      action: 'CREATE_EVENT',
      performedBy: user.email,
      details: { eventId: event.id, title: event.title },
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
