import { NextResponse, after } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import {
  pretranslateContent,
  deleteEntityTranslations,
} from '@/backend/services/translationService';

type RouteContext = { params: Promise<{ id: string }> };

/** GET /api/announcements/[id] — single announcement (active is public, inactive is admin-only) */
export async function GET(_req: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const announcement = await prisma.announcement.findUnique({ where: { id } });
    if (!announcement) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    // Inactive announcements are restricted to authenticated ADMIN users only
    if (!announcement.isActive) {
      const user = await getCurrentUser();
      if (!user || user.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
      }
    }

    return NextResponse.json({ announcement });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to fetch announcement: ' + error.message },
      { status: 500 }
    );
  }
}

/** PATCH /api/announcements/[id] — update an announcement (admin only) */
export async function PATCH(req: Request, { params }: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const { title, content, priority, expiresAt, isActive, imageUrl } = body;

    // Build update data — only include provided fields
    const data: Record<string, any> = {};
    if (title !== undefined) data.title = title;
    if (content !== undefined) data.content = content;
    if (priority !== undefined) data.priority = priority;
    if (isActive !== undefined) data.isActive = isActive;
    if (imageUrl !== undefined) data.imageUrl = imageUrl || null;
    if (expiresAt !== undefined) data.expiresAt = expiresAt ? new Date(expiresAt) : null;

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'No fields to update.' }, { status: 400 });
    }

    const announcement = await prisma.announcement.update({
      where: { id },
      data,
    });

    // Re-translate updated content in background
    after(async () => {
      try {
        // Clear stale translations then re-translate with new content
        await deleteEntityTranslations('announcement', id);
        await pretranslateContent({
          entityType: 'announcement',
          entityId: announcement.id,
          fields: {
            title: announcement.title,
            content: announcement.content,
          },
        });
      } catch (err) {
        console.warn('[HIA Pretranslate] Announcement update translation warning:', err);
      }
    });

    return NextResponse.json({ success: true, announcement });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to update announcement: ' + error.message },
      { status: 500 }
    );
  }
}

/** DELETE /api/announcements/[id] — delete via path param (admin only) */
export async function DELETE(_req: Request, { params }: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      );
    }

    const { id } = await params;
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
