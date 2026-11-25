import { NextResponse, after } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { pretranslateContent } from '@/backend/services/translationService';

function extractTextStrings(val: any, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  if (typeof val === 'string' && val.trim().length > 1) {
    result[prefix || 'text'] = val.trim();
  } else if (Array.isArray(val)) {
    val.forEach((item, index) => {
      Object.assign(result, extractTextStrings(item, `${prefix}_${index}`));
    });
  } else if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) {
      Object.assign(result, extractTextStrings(v, `${prefix}_${k}`));
    }
  }
  return result;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const key = searchParams.get('key');

    if (key) {
      const content = await prisma.siteContent.findUnique({
        where: { key },
      });
      return NextResponse.json({
        content: content ? JSON.parse(content.value) : null,
      });
    }

    const allContents = await prisma.siteContent.findMany();
    const result: Record<string, any> = {};
    for (const item of allContents) {
      try {
        result[item.key] = JSON.parse(item.value);
      } catch {
        result[item.key] = item.value;
      }
    }

    return NextResponse.json({ contents: result });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch content' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await req.json();
    const { key, value } = body;

    if (!key) {
      return NextResponse.json({ error: 'Content key required' }, { status: 400 });
    }

    const stringValue = typeof value === 'string' ? value : JSON.stringify(value);

    const updated = await prisma.siteContent.upsert({
      where: { key },
      update: { value: stringValue },
      create: { key, value: stringValue },
    });

    const fieldsToTranslate = extractTextStrings(value, key);
    if (Object.keys(fieldsToTranslate).length > 0) {
      // Schedule durable background translation caching via Next.js 15 after()
      after(async () => {
        try {
          await pretranslateContent({
            entityType: 'siteContent',
            entityId: key,
            fields: fieldsToTranslate,
          });
        } catch (err) {
          console.warn('[HIA Pretranslate] SiteContent translation warning:', err);
        }
      });
    }

    return NextResponse.json({ success: true, updated });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to update content: ' + error.message }, { status: 500 });
  }
}
