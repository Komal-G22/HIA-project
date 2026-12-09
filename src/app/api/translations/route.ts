import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const key = searchParams.get('key');
    const rows = await prisma.translation.findMany({
      where: {
        language: 'kn',
        ...(key ? { key } : {}),
      },
      orderBy: { updatedAt: 'desc' },
      take: 200,
    });

    return NextResponse.json({ translations: rows });
  } catch (error) {
    console.error('[TRANSLATION REVIEW] Failed to list translations:', error);
    return NextResponse.json({ error: 'Failed to load translations.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await req.json();
    const { id, translatedText, reviewedText } = body;
    const correction =
      typeof translatedText === 'string'
        ? translatedText
        : typeof reviewedText === 'string'
          ? reviewedText
          : '';

    if (!id || !correction.trim()) {
      return NextResponse.json(
        { error: 'Translation ID and corrected text are required.' },
        { status: 400 }
      );
    }

    const translation = await prisma.translation.update({
      where: { id },
      data: {
        translatedText: correction.trim(),
        reviewedText: correction.trim(),
        reviewStatus: 'REVIEWED',
        reviewedBy: user.email,
        reviewedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, translation });
  } catch (error) {
    console.error('[TRANSLATION REVIEW] Failed to save correction:', error);
    return NextResponse.json({ error: 'Failed to save translation correction.' }, { status: 500 });
  }
}
