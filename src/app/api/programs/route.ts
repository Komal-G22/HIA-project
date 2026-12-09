import { NextResponse, after } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { pretranslateContent } from '@/backend/services/translationService';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');

    const programs = await prisma.program.findMany({
      where: category && category !== 'ALL' ? { category } : undefined,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ programs });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch programs' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 403 });
    }

    const body = await req.json();
    const {
      title,
      category,
      description,
      schedule,
      location,
      fee,
      targetAudience,
      pastRecords,
      image,
    } = body;

    if (!title || !category || !description) {
      return NextResponse.json({ error: 'Title, category, and description are required.' }, { status: 400 });
    }

    const program = await prisma.program.create({
      data: {
        title,
        category,
        description,
        schedule: schedule || 'To be announced',
        location: location || 'HIA Training Centre, Harohalli',
        fee: fee || 'Sponsored for HIA Members',
        targetAudience: targetAudience || 'All Industrial Personnel',
        pastRecords: pastRecords || '',
        image: image || 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=600&auto=format&fit=crop&q=80',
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
