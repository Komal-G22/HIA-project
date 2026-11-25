import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();

    // 1. Check logged-in approved member
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required. Please log in as an approved HIA member to register.' },
        { status: 401 }
      );
    }

    if (user.role !== 'MEMBER' && user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only approved HIA member companies can register for events.' },
        { status: 403 }
      );
    }

    if (!user.companyId && user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'No associated member company found for your account.' },
        { status: 400 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const { participants, companyIdOverride } = body;

    const targetCompanyId = user.role === 'ADMIN' && companyIdOverride ? companyIdOverride : user.companyId;

    if (!targetCompanyId) {
      return NextResponse.json({ error: 'Company ID is required.' }, { status: 400 });
    }

    // Verify company is active
    const company = await prisma.company.findUnique({
      where: { id: targetCompanyId },
    });

    if (!company || company.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Member company is not active. Please contact HIA Secretariat.' },
        { status: 403 }
      );
    }

    // Find event
    const event = await prisma.event.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        registrations: {
          include: { participants: true },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Check registration deadline
    if (new Date() > new Date(event.registrationClosingDate)) {
      return NextResponse.json(
        { error: 'Registration for this event has closed.' },
        { status: 400 }
      );
    }

    // Check duplicate registration for the company
    const existingRegistration = event.registrations.find(
      (reg) => reg.companyId === targetCompanyId
    );

    if (existingRegistration) {
      return NextResponse.json(
        {
          error: `Your company (${company.name}) has already registered for this event with ${existingRegistration.participants.length} participant(s). Duplicate registrations are not permitted.`,
        },
        { status: 409 }
      );
    }

    // Validate participants list
    if (!participants || !Array.isArray(participants) || participants.length === 0) {
      return NextResponse.json(
        { error: 'Please provide at least one participant.' },
        { status: 400 }
      );
    }

    // Enforce max participants per member company!
    if (participants.length > event.maxParticipantsPerCompany) {
      return NextResponse.json(
        {
          error: `Maximum allowed participants for this event is ${event.maxParticipantsPerCompany} per member company. You submitted ${participants.length}.`,
        },
        { status: 400 }
      );
    }

    // Validate fields for each participant
    for (let i = 0; i < participants.length; i++) {
      const p = participants[i];
      if (!p.fullName || !p.email || !p.phone) {
        return NextResponse.json(
          { error: `Participant #${i + 1}: Full Name, Email, and Phone number are required.` },
          { status: 400 }
        );
      }
    }

    // Check capacity
    const currentTotalParticipants = event.registrations.reduce(
      (sum, reg) => sum + reg.participants.length,
      0
    );

    if (currentTotalParticipants + participants.length > event.maxCapacity) {
      return NextResponse.json(
        {
          error: `Event capacity exceeded. Available slots: ${Math.max(
            0,
            event.maxCapacity - currentTotalParticipants
          )}`,
        },
        { status: 400 }
      );
    }

    const totalAmount = event.registrationFee * participants.length;

    // Create registration and participants atomically
    const registration = await prisma.eventRegistration.create({
      data: {
        eventId: event.id,
        companyId: targetCompanyId,
        registeredByUserId: user.id,
        totalAmount,
        paymentStatus: event.registrationFee > 0 ? 'COMPLETED' : 'EXEMPT', // In test/demo sandbox, instant confirmation
        participants: {
          create: participants.map((p: any) => ({
            fullName: p.fullName.trim(),
            designation: p.designation?.trim() || '',
            email: p.email.toLowerCase().trim(),
            phone: p.phone.trim(),
          })),
        },
      },
      include: {
        participants: true,
      },
    });

    // Notify member and admin
    await prisma.notification.create({
      data: {
        userId: user.id,
        recipientRole: 'MEMBER',
        title: `Registration Confirmed: ${event.title}`,
        message: `Registered ${participants.length} participant(s) from ${company.name}. Total amount: ₹${totalAmount}.`,
        link: `/events/${event.slug}`,
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        action: 'EVENT_REGISTRATION_CREATED',
        performedBy: user.email,
        details: `${company.name} registered ${participants.length} participant(s) for event ${event.title}`,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Registration confirmed for ${participants.length} participant(s) from ${company.name}!`,
      registration,
      totalAmount,
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'Failed to complete registration: ' + error.message }, { status: 500 });
  }
}
