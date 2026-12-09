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

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    const isMemberOrAdmin = user && (user.role === 'MEMBER' || user.role === 'ADMIN');

    const { searchParams } = new URL(req.url);
    const adminView = searchParams.get('admin') === 'true';
    if (adminView && user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }
    const category = searchParams.get('category');
    const search = searchParams.get('search') || '';

    const resources = await prisma.resource.findMany({
      where: {
        AND: [
          category && category !== 'ALL' ? { category } : {},
          search
            ? {
                OR: [
                  { title: { contains: search } },
                  { description: { contains: search } },
                ],
              }
            : {},
        ],
      },
      orderBy: { publishDate: 'desc' },
    });

    // Mark whether current user can download
    const processedResources = resources.map((res) => ({
      ...res,
      canDownload: !res.isMemberOnly || isMemberOrAdmin,
    }));

    return NextResponse.json({ resources: processedResources, isMemberOrAdmin });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch resources' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 403 });
    }

    const body = await req.json();
    const { title, description, category, fileType, fileUrl, fileSize, isMemberOnly } = body;

    if (!title || !category) {
      return NextResponse.json({ error: 'Title and category are required' }, { status: 400 });
    }
    const resourceUrl = typeof fileUrl === 'string' ? fileUrl.trim() : '/docs/sample_doc.pdf';
    if (!isSafeResourceUrl(resourceUrl)) {
      return NextResponse.json({ error: 'File URL must be a relative path or HTTP(S) URL.' }, { status: 400 });
    }
    if (isMemberOnly !== undefined && typeof isMemberOnly !== 'boolean') {
      return NextResponse.json({ error: 'Member-only access must be a boolean value.' }, { status: 400 });
    }

    const resource = await prisma.resource.create({
      data: {
        title,
        description: description || '',
        category,
        fileType: fileType || 'PDF',
        fileUrl: resourceUrl,
        fileSize: fileSize || '1.5 MB',
        isMemberOnly: Boolean(isMemberOnly),
      },
    });
    await logAuditEvent({
      action: 'CREATE_RESOURCE',
      performedBy: user.email,
      details: { resourceId: resource.id, title: resource.title },
    });

    // Schedule durable background translation caching via Next.js 15 after()
    after(async () => {
      try {
        await pretranslateContent({
          entityType: 'resource',
          entityId: resource.id,
          fields: {
            title: resource.title,
            description: resource.description || '',
            category: resource.category,
          },
        });
      } catch (err) {
        console.warn('[HIA Pretranslate] Resource translation warning:', err);
      }
    });

    return NextResponse.json({ success: true, resource });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to create resource: ' + error.message }, { status: 500 });
  }
}
