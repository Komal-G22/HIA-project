import { NextResponse, after } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import {
  pretranslateContent,
} from '@/backend/services/translationService';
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

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const currentUser = await getCurrentUser();
    const isAdmin = currentUser?.role === 'ADMIN';

    const event = await prisma.event.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
      include: {
        registrations: {
          include: {
            company: {
              select: { id: true, name: true, membershipNo: true, logo: true },
            },
            participants: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    if (!event.isPublicVisible && !isAdmin) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const isPastEvent = event.eventType === 'PAST' || (event.status === 'COMPLETED' && event.date < new Date());
    if (isPastEvent && !isAdmin) {
      return NextResponse.json({
        event: { ...event, eventType: 'PAST', registrations: undefined },
        stats: { totalCompanies: 0, totalParticipants: 0, availableCapacity: 0 },
        registeredRows: [],
        userCompanyRegistration: null,
      }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
    }

    // Calculate statistics
    const totalCompanies = event.registrations.length;
    const totalParticipants = event.registrations.reduce(
      (sum, reg) => sum + reg.participants.length,
      0
    );

    // Format registered participants rows
    const registeredRows = event.registrations.map((reg, index) => {
      const showNames = event.isParticipantNamesPublic || isAdmin;
      const participantNames = showNames
        ? reg.participants.map((p) => p.fullName).join(', ')
        : `${reg.participants.length} Registered Participant(s) (Names Hidden for Privacy)`;

      return {
        slNo: index + 1,
        registrationId: reg.id,
        companyId: reg.company.id,
        companyName: reg.company.name,
        membershipNo: reg.company.membershipNo,
        participantCount: reg.participants.length,
        participantNames,
        participants: showNames ? reg.participants : [],
        paymentStatus: reg.paymentStatus,
        registeredAt: reg.createdAt,
      };
    });

    // Check if current user's company is already registered
    let userCompanyRegistration = null;
    if (currentUser?.companyId) {
      const existingReg = event.registrations.find(
        (r) => r.company.id === currentUser.companyId
      );
      if (existingReg) {
        userCompanyRegistration = {
          registered: true,
          registrationId: existingReg.id,
          participantCount: existingReg.participants.length,
          participants: existingReg.participants,
        };
      }
    }

    return NextResponse.json({
      event: {
        ...event,
        registrations: undefined, // remove raw array to avoid leaking
      },
      stats: {
        totalCompanies,
        totalParticipants,
        availableCapacity: Math.max(0, event.maxCapacity - totalParticipants),
      },
      registeredRows,
      userCompanyRegistration,
    }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error: any) {
    console.error('[EVENTS] Failed to fetch event details:', {
      name: typeof error?.name === 'string' ? error.name : 'UnknownError',
      ...(typeof error?.code === 'string' ? { code: error.code } : {}),
    });
    return NextResponse.json({ error: 'Failed to fetch event details' }, { status: 500 });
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
    const data: Record<string, any> = {};

    for (const field of [
      'title',
      'description',
      'date',
      'startTime',
      'endTime',
      'venue',
      'registrationFee',
      'registrationClosingDate',
      'maxCapacity',
      'maxParticipantsPerCompany',
      'highlights',
      'organizerInfo',
      'bannerImage',
      'isPublicVisible',
      'isParticipantNamesPublic',
      'status',
      'eventType',
      'gallery',
      'dignitaries',
      'attendeeInfo',
    ]) {
      if (body[field] !== undefined) data[field] = body[field];
    }

    if (data.title !== undefined && (typeof data.title !== 'string' || !data.title.trim() || data.title.length > 200)) {
      return NextResponse.json({ error: 'Event title is required and must be 200 characters or fewer.' }, { status: 400 });
    }
    for (const field of ['description', 'startTime', 'endTime', 'venue', 'highlights', 'organizerInfo'] as const) {
      if (data[field] !== undefined && data[field] !== null && (typeof data[field] !== 'string' || data[field].length > 20000)) {
        return NextResponse.json({ error: `${field} must be text no longer than 20,000 characters.` }, { status: 400 });
      }
    }
    if (data.eventType === 'UPCOMING' && data.venue !== undefined && !data.venue?.trim()) {
      return NextResponse.json({ error: 'Venue is required for upcoming events.' }, { status: 400 });
    }

    if (data.date) data.date = new Date(data.date);
    if (data.registrationClosingDate) {
      data.registrationClosingDate = new Date(data.registrationClosingDate);
    }
    if (data.registrationFee !== undefined) data.registrationFee = Number(data.registrationFee);
    if (data.maxCapacity !== undefined) data.maxCapacity = Number(data.maxCapacity);
    if (data.maxParticipantsPerCompany !== undefined) {
      data.maxParticipantsPerCompany = Number(data.maxParticipantsPerCompany);
    }

    for (const field of ['date', 'registrationClosingDate'] as const) {
      const value = data[field];
      if (value !== undefined && (!(value instanceof Date) || Number.isNaN(value.getTime()))) {
        return NextResponse.json({ error: `Invalid ${field}.` }, { status: 400 });
      }
    }
    if (data.eventType === 'PAST' && data.date && data.date >= new Date()) {
      return NextResponse.json({ error: 'Past event date must be earlier than today.' }, { status: 400 });
    }
    if (data.registrationFee !== undefined && (!Number.isFinite(data.registrationFee) || data.registrationFee < 0)) {
      return NextResponse.json({ error: 'Registration fee must be zero or more.' }, { status: 400 });
    }
    for (const field of ['maxCapacity', 'maxParticipantsPerCompany'] as const) {
      const value = data[field];
      if (value !== undefined && (!Number.isInteger(value) || value < 1)) {
        return NextResponse.json({ error: 'Capacity values must be positive whole numbers.' }, { status: 400 });
      }
    }
    if (data.status !== undefined && !['UPCOMING', 'COMPLETED', 'CANCELLED'].includes(String(data.status))) {
      return NextResponse.json({ error: 'Invalid event status.' }, { status: 400 });
    }
    if (data.eventType !== undefined && !['UPCOMING', 'PAST'].includes(String(data.eventType))) {
      return NextResponse.json({ error: 'Invalid event type.' }, { status: 400 });
    }
    if (data.gallery !== undefined && (!Array.isArray(data.gallery) || data.gallery.length > 50 || data.gallery.some((item: unknown) => typeof item !== 'string' || !isSafeImageUrl(item)))) {
      return NextResponse.json({ error: 'Gallery must contain valid image URLs.' }, { status: 400 });
    }
    for (const field of ['dignitaries', 'attendeeInfo'] as const) {
      if (data[field] !== undefined && data[field] !== null && (typeof data[field] !== 'string' || data[field].length > 20000)) {
        return NextResponse.json({ error: `${field} must be text no longer than 20,000 characters.` }, { status: 400 });
      }
    }
    for (const field of ['isPublicVisible', 'isParticipantNamesPublic'] as const) {
      if (data[field] !== undefined && typeof data[field] !== 'boolean') {
        return NextResponse.json({ error: `${field} must be a boolean value.` }, { status: 400 });
      }
    }
    if (typeof data.bannerImage === 'string') {
      data.bannerImage = data.bannerImage.trim();
      if (!isSafeImageUrl(data.bannerImage)) {
        return NextResponse.json({ error: 'Banner image must be a relative path or HTTP(S) URL.' }, { status: 400 });
      }
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'No fields to update.' }, { status: 400 });
    }

    const event = await prisma.event.update({ where: { id }, data });
    await logAuditEvent({
      action: 'UPDATE_EVENT',
      performedBy: user.email,
      details: { eventId: id, fields: Object.keys(data) },
    });

    after(async () => {
      try {
        await pretranslateContent({
          entityType: 'event',
          entityId: id,
          fields: {
            title: event.title,
            description: event.description,
            venue: event.venue,
            organizerInfo: event.organizerInfo,
          },
        });
      } catch (error) {
        console.warn('[HIA Pretranslate] Event translation warning:', error);
      }
    });

    return NextResponse.json({ success: true, event });
  } catch (error: any) {
    console.error('[EVENT] Update failed:', error);
    return NextResponse.json({ error: 'Failed to update event' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { id } = await params;
    await prisma.event.delete({ where: { id } });
    await logAuditEvent({
      action: 'DELETE_EVENT',
      performedBy: user.email,
      details: { eventId: id },
    });
    return NextResponse.json({ success: true, message: 'Event deleted' });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 });
  }
}
