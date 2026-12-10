import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ notifications: [] });
    }

    const notifications = await prisma.notification.findMany({
      where: {
        OR: [
          { recipientRole: 'ALL' },
          { recipientRole: user.role },
          { userId: user.id },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return NextResponse.json({ notifications });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await req.json();

    if (id === 'all') {
      await prisma.notification.updateMany({
        where: {
          OR: [
            { recipientRole: 'ALL' },
            { recipientRole: user.role },
            { userId: user.id },
          ],
        },
        data: { isRead: true },
      });
    } else {
      if (typeof id !== 'string' || !id) {
        return NextResponse.json({ error: 'Notification ID is required' }, { status: 400 });
      }
      const result = await prisma.notification.updateMany({
        where: {
          id,
          OR: [
            { recipientRole: 'ALL' },
            { recipientRole: user.role },
            { userId: user.id },
          ],
        },
        data: { isRead: true },
      });
      if (result.count === 0) {
        return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to update notification' }, { status: 500 });
  }
}
