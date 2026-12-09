if (typeof window !== 'undefined') {
  throw new Error('EventService cannot be imported into a browser environment.');
}

import prisma from '../db/client';
import { validateEventParticipants } from '../validators/rules';
import { ParticipantInput } from '../../types/models';
import { logAuditEvent } from '../utils/logger';

export async function getEvents(filter: 'ALL' | 'UPCOMING' | 'PAST' = 'ALL') {
  const now = new Date();
  let where: any = { isPublicVisible: true };

  if (filter === 'UPCOMING') {
    where.date = { gte: now };
  } else if (filter === 'PAST') {
    where.date = { lt: now };
  }

  return prisma.event.findMany({
    where,
    orderBy: { date: filter === 'PAST' ? 'desc' : 'asc' },
    include: {
      registrations: {
        include: {
          participants: true,
          company: { select: { id: true, name: true, membershipNo: true } },
        },
      },
    },
  });
}

export async function getEventByIdOrSlug(idOrSlug: string) {
  return prisma.event.findFirst({
    where: {
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    include: {
      registrations: {
        include: {
          participants: true,
          company: {
            select: {
              id: true,
              name: true,
              membershipNo: true,
            },
          },
        },
      },
    },
  });
}

export async function registerEventParticipants(params: {
  eventIdOrSlug: string;
  companyId: string;
  registeredByUserId: string;
  participants: ParticipantInput[];
}) {
  const event = await getEventByIdOrSlug(params.eventIdOrSlug);
  if (!event) {
    throw new Error('Event not found.');
  }

  const now = new Date();
  if (event.registrationClosingDate && new Date(event.registrationClosingDate) < now) {
    throw new Error('Registration for this event has closed.');
  }

  const maxAllowed = event.maxParticipantsPerCompany || 2;
  const validation = validateEventParticipants(params.participants, maxAllowed);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const existingRegistration = await prisma.eventRegistration.findFirst({
    where: {
      eventId: event.id,
      companyId: params.companyId,
    },
  });

  if (existingRegistration) {
    throw new Error('Your company is already registered for this event.');
  }

  if (event.maxCapacity) {
    const totalCurrentParticipants = event.registrations.reduce(
      (sum, r) => sum + r.participants.length,
      0
    );
    if (totalCurrentParticipants + params.participants.length > event.maxCapacity) {
      throw new Error(
        `Event registration capacity exceeded. Only ${event.maxCapacity - totalCurrentParticipants} seat(s) remaining.`
      );
    }
  }

  const feePerPerson = event.registrationFee || 0;
  const totalAmount = feePerPerson * params.participants.length;

  const registration = await prisma.eventRegistration.create({
    data: {
      eventId: event.id,
      companyId: params.companyId,
      registeredByUserId: params.registeredByUserId,
      totalAmount,
      paymentStatus: totalAmount > 0 ? 'COMPLETED' : 'FREE',
      participants: {
        create: params.participants.map((p) => ({
          fullName: p.fullName.trim(),
          email: p.email.trim(),
          phone: p.phone.trim(),
          designation: p.designation?.trim() || null,
        })),
      },
    },
    include: {
      participants: true,
      company: true,
      event: true,
    },
  });

  await logAuditEvent({
    action: 'REGISTER_EVENT',
    performedBy: params.registeredByUserId,
    details: {
      eventTitle: event.title,
      companyId: params.companyId,
      participantCount: params.participants.length,
      totalAmount,
    },
  });

  return registration;
}

export async function toggleEventNameVisibility(eventId: string, showNames: boolean) {
  const updated = await prisma.event.update({
    where: { id: eventId },
    data: { isParticipantNamesPublic: showNames },
  });

  await logAuditEvent({
    action: 'TOGGLE_PARTICIPANT_NAMES',
    performedBy: 'ADMIN',
    details: { eventId, isParticipantNamesPublic: showNames },
  });

  return updated;
}
