import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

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
    const { isParticipantNamesPublic } = body;

    const event = await prisma.event.update({
      where: { id },
      data: { isParticipantNamesPublic: Boolean(isParticipantNamesPublic) },
    });

    return NextResponse.json({
      success: true,
      message: `Participant names visibility updated to: ${event.isParticipantNamesPublic ? 'Public' : 'Hidden (Company only)'}`,
      isParticipantNamesPublic: event.isParticipantNamesPublic,
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to update visibility' }, { status: 500 });
  }
}
