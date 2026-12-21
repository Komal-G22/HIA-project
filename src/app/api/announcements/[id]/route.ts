import { NextResponse, after } from 'next/server';
import { revalidatePath } from 'next/cache';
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

    if (title !== undefined && (
      typeof title !== 'string' ||
      !title.trim() ||
      title.trim().length > 200
    )) {
      return NextResponse.json({ error: 'Title must contain 1 to 200 characters.' }, { status: 400 });
    }
    if (content !== undefined && (
      typeof content !== 'string' ||
      !content.trim() ||
      content.length > 20000
    )) {
      return NextResponse.json({ error: 'Content must contain 1 to 20,000 characters.' }, { status: 400 });
    }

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

    const announcement = await prisma.$transaction(async (tx) => {
      const updated = await tx.announcement.update({
        where: { id },
        data,
      });
      await tx.auditLog.create({
        data: {
          action: 'ANNOUNCEMENT_UPDATED',
          performedBy: user.email,
          details: JSON.stringify({ announcementId: id, fields: Object.keys(data) }),
        },
      });
      return updated;
    });

    // Re-translate updated content in background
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
        console.warn('[HIA Pretranslate] Announcement update translation warning:', err);
      }
    });

    revalidatePath('/[locale]', 'layout');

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
