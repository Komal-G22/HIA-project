import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import {
  generateTranslationDraft,
  isSupportedLanguage,
  isValidTranslatedText,
} from '@/backend/services/translationService';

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

function displayTitle(key: string): string {
  const site = key.match(/^siteContent:([^:]+):(.+)$/);
  if (site) {
    const pageTitles: Record<string, string> = {
      home_hero: 'Homepage Hero', home_statistics: 'Homepage Statistics', home_cms: 'Homepage Content',
      about_cms: 'About HIA', contact_details: 'Contact Page', website_messages: 'Website Messages',
      industries_cms: 'Industries', office_bearers_2026_2028: 'Office Bearers',
      management_committee_2026_2028: 'Management Committee',
    };
    const field = site[2].replace(/_\d+(?=_|$)/g, '').split('_').filter(Boolean).slice(-3).join(' ');
    const readable = field.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\b\w/g, (letter) => letter.toUpperCase());
    return `${pageTitles[site[1]] || 'Website Content'} — ${readable || 'Content'}`;
  }
  const entity = key.match(/^(company|event|program|resource|opportunity|announcement):[^:]+:([^:]+)$/);
  if (entity) {
    const labels: Record<string, string> = { company: 'Member Company', event: 'Event', program: 'Program', resource: 'Resource', opportunity: 'Opportunity', announcement: 'Announcement' };
    const field = entity[2].replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\b\w/g, (letter) => letter.toUpperCase());
    return `${labels[entity[1]]} — ${field}`;
  }
  return 'Uncategorized Content';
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

function hashSourceText(text: string): string {
  return createHash('sha256').update(text.trim(), 'utf8').digest('hex');
}

function valueAtPath(value: unknown, path: Array<string | number>): unknown {
  let current = value;
  for (const segment of path) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string | number, unknown>)[segment];
  }
  return current;
}

async function readCurrentSourceText(client: any, review: any): Promise<string | null> {
  const target = sourceTarget(review.key);
  if (!target) {
    if (!review.key.startsWith('dom-')) return null;
    const english = await client.translation.findUnique({
      where: { key_language: { key: review.key, language: 'en' } },
    });
    if (
      english?.reviewStatus === 'REVIEWED' &&
      typeof english.sourceText === 'string' &&
      english.sourceText.trim() &&
      english.reviewedText?.trim() &&
      english.sourceHash === hashSourceText(english.sourceText)
    ) {
      return english.reviewedText.trim();
    }
    return null;
  }

  if (target.model === 'siteContent') {
    const content = await client.siteContent.findUnique({ where: { key: target.id } });
    if (!content) return null;
    let value: unknown;
    try { value = JSON.parse(content.value); } catch { value = content.value; }
    const relativeField = target.field.startsWith(`${target.id}_`)
      ? target.field.slice(target.id.length + 1)
      : target.field;
    const path = findSiteContentPath(value, relativeField);
    if (!path) return null;
    const current = valueAtPath(value, path);
    return typeof current === 'string' ? current.trim() : null;
  }

  const model = client[target.model];
  const record = await model.findUnique({
    where: { id: target.id },
    select: { [target.field]: true },
  });
  const value = record?.[target.field];
  return typeof value === 'string' ? value.trim() : null;
}

function translationPaths(key: string): string[] {
  if (key.startsWith('dom-')) return ['/'];
  const siteKey = key.match(/^siteContent:([^:]+):/);
  if (siteKey) {
    const contentPaths: Record<string, string[]> = {
      home_hero: ['/'], home_statistics: ['/'], home_cms: ['/'], about_cms: ['/about'],
      office_bearers_2026_2028: ['/about'], management_committee_2026_2028: ['/about'],
      industries_cms: ['/industries'], contact_details: ['/contact'], website_messages: ['/'],
    };
    return contentPaths[siteKey[1]] || ['/'];
  }

  const entity = key.match(/^(company|event|program|resource|opportunity|announcement):([^:]+):/);
  if (!entity) return [];
  const entityPaths: Record<string, string[]> = {
    company: ['/', '/members', '/industries', `/members/${entity[2]}`],
    event: ['/events', `/events/${entity[2]}`],
    program: ['/programs', `/programs/${entity[2]}`],
    resource: ['/resources', `/resources/${entity[2]}`],
    opportunity: ['/opportunities', `/opportunities/${entity[2]}`],
    announcement: ['/'],
  };
  return entityPaths[entity[1]] || [];
}

async function revalidateTranslationPaths(key: string): Promise<void> {
  const { revalidatePath } = await import('next/cache');
  for (const route of translationPaths(key)) {
    for (const locale of ['en', 'kn']) {
      revalidatePath(route === '/' ? `/${locale}` : `/${locale}${route}`);
    }
  }
}

async function invalidateTranslationCache(key: string): Promise<boolean> {
  try {
    await revalidateTranslationPaths(key);
    return true;
  } catch (error) {
    console.warn('[TRANSLATION REVIEW] Failed to invalidate translated page cache:', error);
    return false;
  }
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
    const englishRows = await prisma.translation.findMany({
      where: { language: 'en', key: { in: rows.map((row) => row.key) } },
    });
    const englishByKey = new Map(englishRows.map((row) => [row.key, row]));
    const translations = await Promise.all(rows.map(async (row) => {
      const english = englishByKey.get(row.key);
      const verifiedSource = await readCurrentSourceText(prisma, row);
      const sourceVerified = typeof verifiedSource === 'string' && Boolean(verifiedSource.trim());
      const currentSource = sourceVerified ? verifiedSource : '';
      const currentSourceHash = sourceVerified ? hashSourceText(currentSource) : null;
      const sourceHashMatches = sourceVerified && row.sourceHash === currentSourceHash;
      const approvedCandidate = row.reviewedText || row.translatedText;
      const currentApprovedText = sourceVerified &&
        sourceHashMatches &&
        row.reviewStatus === 'REVIEWED' &&
        isValidTranslatedText(currentSource, approvedCandidate, 'kn')
        ? approvedCandidate
        : null;
      const previousApprovedText = currentApprovedText
        ? null
        : row.reviewedText || (row.reviewedBy || row.reviewedAt ? row.translatedText : null);
      const draftCandidateIsCurrent = sourceVerified &&
        sourceHashMatches &&
        (row.reviewStatus === 'AUTO' || row.reviewStatus === 'STALE')
        && isValidTranslatedText(currentSource, row.translatedText, 'kn');
      const aiDraftText = draftCandidateIsCurrent ? row.translatedText : null;
      return {
        id: row.id,
        key: row.key,
        language: row.language,
        sourceText: sourceVerified ? currentSource : null,
        baselineSourceText: row.sourceText,
        translatedText: row.translatedText,
        sourceHash: row.sourceHash,
        currentSourceHash,
        sourceVerified,
        sourceHashMatches,
        reviewStatus: row.reviewStatus,
        currentApprovedText,
        previousApprovedText,
        aiDraftText,
        sourceEditable: Boolean(sourceTarget(row.key) || row.key.startsWith('dom-')),
        title: displayTitle(row.key),
        englishReviewStatus: english?.reviewStatus ?? null,
      };
    }));
    return NextResponse.json({ translations });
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
    if (
      input.action !== undefined &&
      !['generate', 'source', 'approve'].includes(String(input.action))
    ) {
      return NextResponse.json({ error: 'Invalid translation action.' }, { status: 400 });
    }

    if (input.action === 'generate') {
      const text = typeof input.text === 'string' ? input.text : '';
      const sourceLanguage = input.sourceLanguage;
      const targetLanguage = input.targetLanguage;
      const expectedSourceHash = input.sourceHash;
      if (
        !id ||
        !text.trim() ||
        text.length > 20_000 ||
        !isSupportedLanguage(String(sourceLanguage)) ||
        !isSupportedLanguage(String(targetLanguage)) ||
        sourceLanguage === targetLanguage ||
        (expectedSourceHash !== undefined &&
          (typeof expectedSourceHash !== 'string' || !/^[a-f0-9]{64}$/i.test(expectedSourceHash)))
      ) {
        return NextResponse.json({ error: 'Provide valid source and target language details.' }, { status: 400 });
      }
      const review = await prisma.translation.findFirst({ where: { id, language: 'kn' } });
      if (!review) return NextResponse.json({ error: 'Translation entry not found.' }, { status: 404 });
      const currentSource = await readCurrentSourceText(prisma, review);
      if (
        sourceLanguage === 'en' &&
        targetLanguage === 'kn' &&
        (!currentSource ||
          text.trim() !== currentSource ||
          (typeof expectedSourceHash === 'string' &&
            expectedSourceHash !== hashSourceText(currentSource)))
      ) {
        return NextResponse.json({
          error: 'The English source changed. Reload it before generating a Kannada draft.',
        }, { status: 409 });
      }
      try {
        const draft = await generateTranslationDraft({
          text,
          sourceLanguage: String(sourceLanguage) as 'en' | 'kn',
          targetLanguage: String(targetLanguage) as 'en' | 'kn',
        });
        return NextResponse.json({
          success: true,
          draft,
          ...(currentSource ? { sourceHash: hashSourceText(currentSource) } : {}),
        });
      } catch {
        console.warn('[TRANSLATION REVIEW] Draft generation unavailable.');
        return NextResponse.json({ error: 'Translation is unavailable at the moment. Your text has not changed.' }, { status: 503 });
      }
    }

    if (input.action !== 'source') {
      const correction = typeof input.translatedText === 'string' ? input.translatedText : typeof input.reviewedText === 'string' ? input.reviewedText : '';
      const expectedSourceHash = input.sourceHash;
      if (
        !id ||
        !correction.trim() ||
        correction.length > 20_000 ||
        (expectedSourceHash !== undefined &&
          (typeof expectedSourceHash !== 'string' || !/^[a-f0-9]{64}$/i.test(expectedSourceHash)))
      ) {
        return NextResponse.json({ error: 'Translation ID and valid Kannada text are required.' }, { status: 400 });
      }

      const outcome = await prisma.$transaction(async (tx) => {
        const existing = await tx.translation.findUnique({ where: { id } });
        if (!existing || existing.language !== 'kn') {
          return { error: 'Kannada translation not found.', status: 404 as const };
        }
        const currentSource = await readCurrentSourceText(tx, existing);
        if (!currentSource) {
          return { error: 'The current English source could not be verified.', status: 409 as const };
        }
        const currentSourceHash = hashSourceText(currentSource);
        if (
          (typeof expectedSourceHash === 'string' && expectedSourceHash !== currentSourceHash) ||
          (expectedSourceHash === undefined &&
            (existing.sourceHash !== currentSourceHash ||
              ['NEEDS_REVIEW', 'STALE'].includes(existing.reviewStatus)))
        ) {
          return {
            error: 'The English source changed. Reload the latest source and translation before approving.',
            status: 409 as const,
          };
        }
        if (
          (existing.sourceHash !== currentSourceHash ||
            existing.sourceText.trim() !== currentSource ||
            ['NEEDS_REVIEW', 'STALE'].includes(existing.reviewStatus)) &&
          correction.trim() === (existing.reviewedText || existing.translatedText).trim()
        ) {
          return {
            error: 'The previous approved Kannada is outdated. Generate or edit a current draft before approving.',
            status: 409 as const,
          };
        }
        if (!isValidTranslatedText(currentSource, correction, 'kn')) {
          return {
            error: 'Enter a valid Kannada translation for the current English source.',
            status: 400 as const,
          };
        }
        const updated = await tx.translation.updateMany({
          where: { id, language: 'kn', sourceHash: existing.sourceHash },
          data: {
            sourceText: currentSource,
            sourceHash: currentSourceHash,
            translatedText: correction.trim(),
            reviewedText: correction.trim(),
            reviewStatus: 'REVIEWED',
            reviewedBy: user.email,
            reviewedAt: new Date(),
          },
        });
        if (updated.count !== 1) {
          return {
            error: 'The source changed while saving. Reload before approving this translation.',
            status: 409 as const,
          };
        }
        return {
          translation: await tx.translation.findUnique({ where: { id } }),
          sourceHash: currentSourceHash,
          key: existing.key,
        };
      });
      if ('error' in outcome) {
        return NextResponse.json({ error: outcome.error }, { status: outcome.status });
      }
      const cacheInvalidated = await invalidateTranslationCache(outcome.key);
      return NextResponse.json({
        success: true,
        translation: outcome.translation,
        sourceHash: outcome.sourceHash,
        cacheInvalidated,
      });
    }

    const sourceText = typeof input.sourceText === 'string' ? input.sourceText.trim() : null;
    const expectedSourceHash = input.sourceHash;
    if (
      !id ||
      sourceText === null ||
      !sourceText.trim() ||
      sourceText.length > 20_000 ||
      (expectedSourceHash !== undefined &&
        (typeof expectedSourceHash !== 'string' || !/^[a-f0-9]{64}$/i.test(expectedSourceHash)))
    ) {
      return NextResponse.json({ error: 'A valid source text is required.' }, { status: 400 });
    }
    const outcome = await prisma.$transaction(async (tx) => {
      const review = await tx.translation.findUnique({ where: { id } });
      if (!review || review.language !== 'kn') return { error: 'Translation entry not found.', status: 404 as const };
      const target = sourceTarget(review.key);
      if (!target && !review.key.startsWith('dom-')) {
        return { error: 'This source has no editable original record.', status: 400 as const };
      }
      const currentSource = await readCurrentSourceText(tx, review);
      if (!currentSource) {
        return { error: 'The current English source could not be verified.', status: 409 as const };
      }
      const currentSourceHash = hashSourceText(currentSource);
      if (
        (typeof expectedSourceHash === 'string' && expectedSourceHash !== currentSourceHash) ||
        (expectedSourceHash === undefined &&
          (review.sourceHash !== currentSourceHash || review.sourceText.trim() !== currentSource))
      ) {
        return {
          error: 'The English source changed since this review loaded. Reload before saving.',
          status: 409 as const,
        };
      }
      if (!target && review.key.startsWith('dom-')) {
        const baseline = review.sourceText;
        const baselineHash = hashSourceText(baseline);
        const sourceHash = hashSourceText(sourceText);
        const updated = await tx.translation.updateMany({
          where: { key: review.key, language: 'kn', sourceHash: review.sourceHash },
          data: {
            sourceText,
            sourceHash,
            reviewStatus: 'NEEDS_REVIEW',
          },
        });
        if (updated.count !== 1) {
          return {
            error: 'The translation source changed while saving. Reload before trying again.',
            status: 409 as const,
          };
        }
        await tx.translation.upsert({
          where: { key_language: { key: review.key, language: 'en' } },
          create: {
            key: review.key, language: 'en', sourceText: baseline, translatedText: baseline,
            sourceHash: baselineHash, reviewedText: sourceText, reviewStatus: 'REVIEWED',
            reviewedBy: user.email, reviewedAt: new Date(), model: 'ADMIN_EDIT',
          },
          update: {
            reviewedText: sourceText, reviewStatus: 'REVIEWED',
            reviewedBy: user.email, reviewedAt: new Date(),
          },
        });
        const translation = await tx.translation.findUnique({ where: { id } });
        await tx.auditLog.create({
          data: { action: 'BILINGUAL_DOM_CONTENT_ENGLISH_UPDATED', performedBy: user.email, details: JSON.stringify({ key: review.key }) },
        });
        return { translation, updatedSource: sourceText, key: review.key };
      }
      let updatedSource: string;
      if (target.model === 'siteContent') {
        const content = await tx.siteContent.findUnique({ where: { key: target.id } });
        if (!content) return { error: 'Original content was not found.', status: 404 as const };
        let value: unknown;
        try { value = JSON.parse(content.value); } catch { value = content.value; }
        const relativeField = target.field.startsWith(`${target.id}_`)
          ? target.field.slice(target.id.length + 1)
          : target.field;
        const path = findSiteContentPath(value, relativeField);
        if (!path) return { error: 'Original content field was not found.', status: 404 as const };
        const current = valueAtPath(value, path);
        if (typeof current !== 'string' || current.trim() !== currentSource) {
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
        if (record[target.field].trim() !== currentSource) return { error: 'The English source changed since this review loaded. Reload before saving.', status: 409 as const };
        const write = await model.updateMany({ where: { id: target.id, [target.field]: record[target.field] }, data: { [target.field]: sourceText } });
        if (write.count !== 1) return { error: 'The English source changed while saving. Reload before trying again.', status: 409 as const };
        updatedSource = sourceText;
        await tx.auditLog.create({ data: { action: 'TRANSLATION_SOURCE_UPDATED', performedBy: user.email, details: JSON.stringify({ key: review.key }) } });
      }

      const sourceHash = hashSourceText(sourceText);
      await tx.translation.updateMany({
        where: { key: review.key, language: 'kn' },
        data: { sourceText, sourceHash, reviewStatus: 'NEEDS_REVIEW' },
      });
      return { translation: await tx.translation.findUnique({ where: { id } }), updatedSource, key: review.key };
    });
    if ('error' in outcome) return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    const cacheInvalidated = await invalidateTranslationCache(outcome.key);
    return NextResponse.json({
      success: true,
      translation: outcome.translation,
      sourceText: outcome.updatedSource,
      sourceHash: hashSourceText(outcome.updatedSource),
      cacheInvalidated,
    });
  } catch (error) {
    console.error('[TRANSLATION REVIEW] Failed to save source:', error);
    return NextResponse.json({ error: 'Failed to save English source.' }, { status: 500 });
  }
}
