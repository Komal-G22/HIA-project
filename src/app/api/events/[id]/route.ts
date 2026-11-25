import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { deleteEntityTranslations } from '@/backend/services/translationService';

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
    });
  } catch (error: any) {
    console.error('Error fetching event details:', error);
    return NextResponse.json({ error: 'Failed to fetch event details' }, { status: 500 });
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
    await deleteEntityTranslations('event', id);
    return NextResponse.json({ success: true, message: 'Event deleted' });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 });
  }
}
