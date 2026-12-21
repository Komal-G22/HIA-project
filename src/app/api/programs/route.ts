import { NextResponse, after } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { pretranslateContent } from '@/backend/services/translationService';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const adminView = searchParams.get('admin') === 'true';
    const user = adminView ? await getCurrentUser() : null;
    if (adminView && user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const programs = await prisma.program.findMany({
      where: {
        ...(adminView ? {} : { isPublished: true }),
        ...(category && category !== 'ALL' ? { category } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ programs }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error: any) {
    console.error('[PROGRAMS] Failed to fetch programs:', {
      name: typeof error?.name === 'string' ? error.name : 'UnknownError',
      ...(typeof error?.code === 'string' ? { code: error.code } : {}),
    });
    return NextResponse.json({ error: 'Failed to fetch programs' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Provide valid program details.' }, { status: 400 });
    }
    const { title, category, description, schedule, location, fee, targetAudience, pastRecords, image } = body;

    if (typeof title !== 'string' || !title.trim() || typeof category !== 'string' || !category.trim() || typeof description !== 'string' || !description.trim()) {
      return NextResponse.json({ error: 'Title, category, and description are required.' }, { status: 400 });
    }

    const isPublished = body.isPublished === true;
    if (body.isPublished !== undefined && typeof body.isPublished !== 'boolean') {
      return NextResponse.json({ error: 'Publication status must be true or false.' }, { status: 400 });
    }
    if (body.status !== undefined && !['UPCOMING', 'ONGOING', 'COMPLETED'].includes(body.status)) {
      return NextResponse.json({ error: 'Choose a valid program lifecycle status.' }, { status: 400 });
    }
    if (image !== undefined && image !== null && image !== '' && !isSafeImageUrl(image)) {
      return NextResponse.json({ error: 'Program image must be a relative path or HTTP(S) URL.' }, { status: 400 });
    }

    const program = await prisma.program.create({
      data: {
        title: title.trim(),
        category: category.trim(),
        description: description.trim(),
        schedule: typeof schedule === 'string' ? schedule.trim() : '',
        location: typeof location === 'string' ? location.trim() : '',
        fee: typeof fee === 'string' ? fee.trim() : '',
        targetAudience: typeof targetAudience === 'string' ? targetAudience.trim() : '',
        pastRecords: typeof pastRecords === 'string' ? pastRecords.trim() : null,
        image: typeof image === 'string' && image.trim() ? image.trim() : null,
        status: body.status || 'UPCOMING',
        isPublished,
      },
    });

    // Schedule durable background translation caching via Next.js 15 after()
    after(async () => {
      try {
        await pretranslateContent({
          entityType: 'program',
          entityId: program.id,
          fields: {
            title: program.title,
            category: program.category,
            description: program.description,
            schedule: program.schedule,
            location: program.location,
            fee: program.fee,
            targetAudience: program.targetAudience,
          },
        });
      } catch (err) {
        console.warn('[HIA Pretranslate] Program translation warning:', err);
      }
    });

    return NextResponse.json({ success: true, program });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to create program: ' + error.message }, { status: 500 });
  }
}

function isSafeImageUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const imageUrl = value.trim();
  if (imageUrl.startsWith('/') && !imageUrl.startsWith('//')) return true;
  try {
    const parsed = new URL(imageUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }
    const { id } = await params;
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Provide valid program changes.' }, { status: 400 });
    }
    const data: Record<string, unknown> = {};
    for (const field of ['title', 'category', 'description', 'schedule', 'location', 'fee', 'targetAudience', 'pastRecords']) {
      if (body[field] === undefined) continue;
      if (typeof body[field] !== 'string') return NextResponse.json({ error: `Invalid ${field}.` }, { status: 400 });
      data[field] = body[field].trim();
    }
    for (const field of ['title', 'category', 'description']) {
      if (data[field] !== undefined && !(data[field] as string)) {
        return NextResponse.json({ error: `${field} cannot be empty.` }, { status: 400 });
      }
    }
    if (body.status !== undefined) {
      if (!['UPCOMING', 'ONGOING', 'COMPLETED'].includes(body.status)) {
        return NextResponse.json({ error: 'Choose a valid program lifecycle status.' }, { status: 400 });
      }
      data.status = body.status;
    }
    if (body.isPublished !== undefined) {
      if (typeof body.isPublished !== 'boolean') return NextResponse.json({ error: 'Publication status must be true or false.' }, { status: 400 });
      data.isPublished = body.isPublished;
    }
    if (body.image !== undefined) {
      if (body.image === null || body.image === '') data.image = null;
      else if (isSafeImageUrl(body.image)) data.image = body.image.trim();
      else return NextResponse.json({ error: 'Program image must be a relative path or HTTP(S) URL.' }, { status: 400 });
    }
    if (Object.keys(data).length === 0) return NextResponse.json({ error: 'No valid program changes were provided.' }, { status: 400 });
    const program = await prisma.program.update({ where: { id }, data });
    return NextResponse.json({ success: true, program }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error: any) {
    if (error?.code === 'P2025') return NextResponse.json({ error: 'Program not found.' }, { status: 404 });
    return NextResponse.json({ error: 'Failed to update program.' }, { status: 500 });
  }
}
