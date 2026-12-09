import { NextResponse, after } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import {
  pretranslateContent,
  deleteEntityTranslations,
} from '@/backend/services/translationService';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const showAll = searchParams.get('all') === 'true';

    let whereClause: Record<string, any> = { isActive: true };

    if (showAll) {
      const user = await getCurrentUser();
      if (user && user.role === 'ADMIN') {
        whereClause = {};
      }
    }

    const announcements = await prisma.announcement.findMany({
      where: whereClause,
      orderBy: { publishedAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({ announcements });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to fetch announcements' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { title, content, priority = 'NORMAL', expiresAt, imageUrl } = body;

    if (!title || !content) {
      return NextResponse.json(
        { error: 'Title and content are required.' },
        { status: 400 }
      );
    }

    const announcement = await prisma.announcement.create({
      data: {
        title,
        content,
        priority,
        imageUrl: typeof imageUrl === 'string' ? imageUrl : null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive: true,
      },
    });

    // Schedule durable background translation caching via Next.js 15 after()
    after(async () => {
      try {
        await pretranslateContent({
          entityType: 'announcement',
          entityId: announcement.id,
          fields: {
            title: announcement.title,
            content: announcement.content,
          },
        });
      } catch (err) {
        console.warn(
          '[HIA Pretranslate] Announcement translation warning:',
          err
        );
      }
    });

    return NextResponse.json({ success: true, announcement });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to create announcement: ' + error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Announcement ID is required.' },
        { status: 400 }
      );
    }

    await prisma.announcement.delete({ where: { id } });
    await deleteEntityTranslations('announcement', id);

    return NextResponse.json({
      success: true,
      message: 'Announcement deleted successfully',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to delete announcement: ' + error.message },
      { status: 500 }
    );
  }
}
