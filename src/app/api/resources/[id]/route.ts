import { NextResponse, after } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { pretranslateContent } from '@/backend/services/translationService';
import { logAuditEvent } from '@/backend/utils/logger';

function isSafeResourceUrl(value: string) {
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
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
      'category',
      'fileType',
      'fileUrl',
      'fileSize',
      'isMemberOnly',
      'publishDate',
    ]) {
      if (body[field] !== undefined) data[field] = body[field];
    }
    if (data.publishDate) data.publishDate = new Date(data.publishDate);
    if (typeof data.fileUrl === 'string') {
      data.fileUrl = data.fileUrl.trim();
      if (!isSafeResourceUrl(data.fileUrl)) {
        return NextResponse.json({ error: 'File URL must be a relative path or HTTP(S) URL.' }, { status: 400 });
      }
    }
    if (data.publishDate instanceof Date && Number.isNaN(data.publishDate.getTime())) {
      return NextResponse.json({ error: 'Publish date is invalid.' }, { status: 400 });
    }
    if (data.isMemberOnly !== undefined && typeof data.isMemberOnly !== 'boolean') {
      return NextResponse.json({ error: 'Member-only access must be a boolean value.' }, { status: 400 });
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'No fields to update.' }, { status: 400 });
    }

    const resource = await prisma.resource.update({ where: { id }, data });
    await logAuditEvent({
      action: 'UPDATE_RESOURCE',
      performedBy: user.email,
      details: { resourceId: id, fields: Object.keys(data) },
    });
    after(async () => {
      try {
        await pretranslateContent({
          entityType: 'resource',
          entityId: id,
          fields: {
            title: resource.title,
            description: resource.description,
            category: resource.category,
          },
        });
      } catch (error) {
        console.warn('[HIA Pretranslate] Resource translation warning:', error);
      }
    });

    return NextResponse.json({ success: true, resource });
  } catch (error) {
    console.error('[RESOURCE] Update failed:', error);
    return NextResponse.json({ error: 'Failed to update resource' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { id } = await params;
    await prisma.resource.delete({ where: { id } });
    await logAuditEvent({
      action: 'DELETE_RESOURCE',
      performedBy: user.email,
      details: { resourceId: id },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[RESOURCE] Delete failed:', error);
    return NextResponse.json({ error: 'Failed to delete resource' }, { status: 500 });
  }
}
