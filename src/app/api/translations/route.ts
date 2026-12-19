import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

type SourceTarget = { model: string; id: string; field: string };

function sourceTarget(key: string): SourceTarget | null {
  const siteContent = key.match(/^siteContent:([^:]+):(.+)$/);
  if (siteContent) return { model: 'siteContent', id: siteContent[1], field: siteContent[2] };
  const match = key.match(/^(company|event|program|resource|opportunity|announcement):([^:]+):([^:]+)$/);
  if (!match) return null;
  const [, model, id, field] = match;
  const allowed: Record<string, string[]> = {
    company: ['sector', 'productsServices'],
    event: ['title', 'description', 'venue', 'organizerInfo'],
    program: ['title', 'category', 'description', 'schedule', 'location', 'fee', 'targetAudience'],
    resource: ['title', 'description', 'category'],
    opportunity: ['title', 'description', 'responsibilities', 'qualifications', 'location', 'opportunityType'],
    announcement: ['title', 'content'],
  };
  return allowed[model]?.includes(field) ? { model, id, field } : null;
}

function findSiteContentPath(value: unknown, wanted: string, path: Array<string | number> = []): Array<string | number> | null {
  if (typeof value === 'string' && value.trim().length > 1) {
    const generated = path.map(String).join('_') || 'text';
    if (generated === wanted) return path;
  }
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      const found = findSiteContentPath(value[index], wanted, [...path, index]);
      if (found) return found;
    }
  } else if (value && typeof value === 'object') {
    for (const [name, child] of Object.entries(value)) {
      if (/^(id|.*id|key|.*key|icon|target|url|.*url|image|.*image|pathname|filetype|filesize)$/i.test(name)) continue;
      const found = findSiteContentPath(child, wanted, [...path, name]);
      if (found) return found;
    }
  }
  return null;
}

function setAtPath(value: unknown, path: Array<string | number>, replacement: string): unknown {
  if (!path.length) return replacement;
  const [head, ...tail] = path;
  if (Array.isArray(value) && typeof head === 'number') {
    const copy = [...value];
    copy[head] = setAtPath(copy[head], tail, replacement);
    return copy;
  }
  if (value && typeof value === 'object' && typeof head === 'string') {
    return { ...value, [head]: setAtPath((value as Record<string, unknown>)[head], tail, replacement) };
  }
  throw new Error('The source content structure has changed. Reload and try again.');
}

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    const key = new URL(req.url).searchParams.get('key');
    const rows = await prisma.translation.findMany({
      where: { language: 'kn', ...(key ? { key } : {}) },
      orderBy: { updatedAt: 'desc' },
    });
    return NextResponse.json({ translations: rows.map((row) => ({ ...row, sourceEditable: Boolean(sourceTarget(row.key)) })) });
  } catch (error) {
    console.error('[TRANSLATION REVIEW] Failed to list translations:', error);
    return NextResponse.json({ error: 'Failed to load translations.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Invalid translation update.' }, { status: 400 });
    const input = body as Record<string, unknown>;
    const id = typeof input.id === 'string' ? input.id : '';

    if (input.action !== 'source') {
      const correction = typeof input.translatedText === 'string' ? input.translatedText : typeof input.reviewedText === 'string' ? input.reviewedText : '';
      if (!id || !correction.trim()) return NextResponse.json({ error: 'Translation ID and corrected text are required.' }, { status: 400 });
      const existing = await prisma.translation.findUnique({ where: { id } });
      if (!existing || existing.language !== 'kn') return NextResponse.json({ error: 'Kannada translation not found.' }, { status: 404 });
      const translation = await prisma.translation.update({
        where: { id },
        data: { translatedText: correction.trim(), reviewedText: correction.trim(), reviewStatus: 'REVIEWED', reviewedBy: user.email, reviewedAt: new Date() },
      });
      return NextResponse.json({ success: true, translation });
    }

    const sourceText = typeof input.sourceText === 'string' ? input.sourceText : null;
    if (!id || sourceText === null || !sourceText.trim() || sourceText.length > 20_000) {
      return NextResponse.json({ error: 'A valid source text is required.' }, { status: 400 });
    }
    const outcome = await prisma.$transaction(async (tx) => {
      const review = await tx.translation.findUnique({ where: { id } });
      if (!review || review.language !== 'kn') return { error: 'Translation entry not found.', status: 404 as const };
      const target = sourceTarget(review.key);
      if (!target) return { error: 'This cached source cannot be edited here.', status: 400 as const };

      let updatedSource: string;
      if (target.model === 'siteContent') {
        const content = await tx.siteContent.findUnique({ where: { key: target.id } });
        if (!content) return { error: 'Original content was not found.', status: 404 as const };
        let value: unknown;
        try { value = JSON.parse(content.value); } catch { value = content.value; }
        const path = findSiteContentPath(value, target.field);
        if (!path) return { error: 'Original content field was not found.', status: 404 as const };
        let current = value;
        for (const segment of path) current = (current as any)?.[segment];
        if (typeof current !== 'string' || current.trim() !== review.sourceText.trim()) {
          return { error: 'The English source changed since this review loaded. Reload before saving.', status: 409 as const };
        }
        const nextValue = setAtPath(value, path, sourceText);
        const serialized = typeof nextValue === 'string' ? nextValue : JSON.stringify(nextValue);
        const write = await tx.siteContent.updateMany({ where: { key: target.id, value: content.value }, data: { value: serialized, updatedBy: user.email } });
        if (write.count !== 1) return { error: 'The English source changed while saving. Reload before trying again.', status: 409 as const };
        const updated = await tx.siteContent.findUniqueOrThrow({ where: { key: target.id } });
        updatedSource = sourceText;
        await tx.siteContentRevision.create({ data: { key: target.id, value: content.value, title: content.title, section: content.section, action: 'TRANSLATION_SOURCE_PREVIOUS', editedBy: user.email } });
        const revision = await tx.siteContentRevision.create({ data: { key: target.id, value: updated.value, title: updated.title, section: updated.section, action: 'TRANSLATION_SOURCE_UPDATED', editedBy: user.email } });
        await tx.auditLog.create({ data: { action: 'TRANSLATION_SOURCE_UPDATED', performedBy: user.email, details: JSON.stringify({ key: review.key, revisionId: revision.id }) } });
      } else {
        const model = (tx as any)[target.model];
        const record = await model.findUnique({ where: { id: target.id }, select: { id: true, [target.field]: true } });
        if (!record || typeof record[target.field] !== 'string') return { error: 'Original content field was not found.', status: 404 as const };
        if (record[target.field].trim() !== review.sourceText.trim()) return { error: 'The English source changed since this review loaded. Reload before saving.', status: 409 as const };
        const write = await model.updateMany({ where: { id: target.id, [target.field]: record[target.field] }, data: { [target.field]: sourceText } });
        if (write.count !== 1) return { error: 'The English source changed while saving. Reload before trying again.', status: 409 as const };
        updatedSource = sourceText;
        await tx.auditLog.create({ data: { action: 'TRANSLATION_SOURCE_UPDATED', performedBy: user.email, details: JSON.stringify({ key: review.key }) } });
      }

      const sourceHash = createHash('sha256').update(sourceText.trim(), 'utf8').digest('hex');
      await tx.translation.updateMany({ where: { key: review.key }, data: { sourceText: sourceText.trim(), sourceHash } });
      return { translation: await tx.translation.findUnique({ where: { id } }), updatedSource };
    });
    if ('error' in outcome) return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    return NextResponse.json({ success: true, translation: outcome.translation });
  } catch (error) {
    console.error('[TRANSLATION REVIEW] Failed to save source:', error);
    return NextResponse.json({ error: 'Failed to save English source.' }, { status: 500 });
  }
}
