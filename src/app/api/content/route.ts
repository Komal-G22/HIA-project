import { NextResponse, after } from 'next/server';
import { revalidatePath } from 'next/cache';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { pretranslateContent } from '@/backend/services/translationService';
import { isAllowedCmsVisualPath, setCmsVisualValue, type CmsVisualPath } from '@/lib/cms/visualEdit';
import {
  isRecord,
  normalizeEmail,
  normalizeIndianContactPhone,
} from '@/lib/shared/validation';
import { officeBearerValueForPublic } from '@/lib/cms/officeBearerContent';

const MAX_CONTENT_LENGTH = 1024 * 1024;
const OFFICE_BEARERS_KEY = 'office_bearers_2026_2028';
export const dynamic = 'force-dynamic';
const CONTENT_ACTIONS = ['draft', 'publish', 'unpublish', 'restore', 'field'] as const;
type ContentAction = (typeof CONTENT_ACTIONS)[number];

function normalizeContactContent(value: unknown, field = ''): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => normalizeContactContent(item, field));
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        normalizeContactContent(item, key),
      ])
    );
  }
  if (typeof value !== 'string' || !value.trim()) return value;

  const normalizedField = field.replace(/[^a-z]/gi, '').toLowerCase();
  if (/(url|href|link|image|banner|logo)$/.test(normalizedField)) {
    const url = value.trim();
    if (url.startsWith('/') && !url.startsWith('//')) return url;
    if (url.startsWith('#')) return url;
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw new Error('Links and image URLs must use a supported web address.');
    }
    const allowedProtocols = /href|link/.test(normalizedField)
      ? ['http:', 'https:', 'mailto:', 'tel:']
      : ['http:', 'https:'];
    if (allowedProtocols.includes(parsed.protocol)) return url;
    throw new Error('Links and image URLs must use a supported web address.');
  }
  if (['email', 'contactemail', 'emailaddress', 'contactemailaddress'].includes(normalizedField)) {
    const email = normalizeEmail(value);
    if (!email) throw new Error('Please enter a valid contact email address.');
    return email;
  }
  if (
    ['phone', 'mobile', 'telephone', 'tel', 'contactphone', 'contactmobile', 'contacttelephone']
      .includes(normalizedField)
  ) {
    const numbers = value.split(/\s*[/,;|]\s*/);
    const normalized = numbers.map(normalizeIndianContactPhone);
    if (normalized.some((number) => !number)) {
      throw new Error('Enter valid Indian contact phone numbers.');
    }
    return normalized.join(' / ');
  }
  return value;
}

function extractTextStrings(
  val: unknown,
  prefix = '',
  fieldName = ''
): Record<string, string> {
  const result: Record<string, string> = {};
  if (
    typeof val === 'string' &&
    val.trim().length > 1 &&
    !/^(id|.*id|key|.*key|icon|target|url|.*url|image|.*image|pathname|filetype|filesize)$/i.test(fieldName)
  ) {
    result[prefix || 'text'] = val.trim();
  } else if (Array.isArray(val)) {
    val.forEach((item, index) => {
      Object.assign(result, extractTextStrings(item, `${prefix}_${index}`, fieldName));
    });
  } else if (val && typeof val === 'object') {
    for (const [key, nestedValue] of Object.entries(val)) {
      Object.assign(result, extractTextStrings(nestedValue, `${prefix}_${key}`, key));
    }
  }
  return result;
}

function parseContentValue(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function revisionResponse(revision: {
  id: string;
  key: string;
  value: string;
  title: string | null;
  section: string;
  action: string;
  editedBy: string | null;
  createdAt: Date;
}) {
  return { ...revision, value: parseContentValue(revision.value) };
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const key = searchParams.get('key');
    const showAll = searchParams.get('all') === 'true';
    const includeHistory = searchParams.get('history') === 'true';
    const previewId = searchParams.get('previewId');
    const adminRequested = showAll || includeHistory || Boolean(previewId);
    const user = adminRequested ? await getCurrentUser() : null;

    if (adminRequested && (!user || user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    if ((includeHistory || previewId) && !key) {
      return NextResponse.json({ error: 'A content key is required.' }, { status: 400 });
    }

    if (key) {
      const content = await prisma.siteContent.findUnique({ where: { key } });
      if (!adminRequested && content && !content.isPublished) {
        return NextResponse.json({ content: null });
      }

      if (includeHistory || previewId) {
        const [revisions, preview] = await Promise.all([
          includeHistory
            ? prisma.siteContentRevision.findMany({
                where: { key },
                orderBy: { createdAt: 'desc' },
                take: 100,
              })
            : Promise.resolve([]),
          previewId
            ? prisma.siteContentRevision.findFirst({
                where: { id: previewId, key },
              })
            : Promise.resolve(null),
        ]);
        if (previewId && !preview) {
          return NextResponse.json({ error: 'Content revision not found.' }, { status: 404 });
        }
        return NextResponse.json({
          content: content ? parseContentValue(content.value) : null,
          current: content,
          revisions: revisions.map(revisionResponse),
          preview: preview ? revisionResponse(preview) : null,
        });
      }

      return NextResponse.json({
        content: content
          ? !adminRequested && key === OFFICE_BEARERS_KEY
            ? officeBearerValueForPublic(parseContentValue(content.value))
            : parseContentValue(content.value)
          : null,
        isPublished: Boolean(content?.isPublished),
      });
    }

    const allContents = await prisma.siteContent.findMany({
      where: showAll ? undefined : { isPublished: true },
      orderBy: { updatedAt: 'desc' },
    });
    const contents: Record<string, unknown> = {};
    for (const item of allContents) {
      const value = parseContentValue(item.value);
      contents[item.key] = !showAll && item.key === OFFICE_BEARERS_KEY
        ? officeBearerValueForPublic(value)
        : value;
    }

    return NextResponse.json({
      contents,
      ...(showAll
        ? {
            entries: allContents.map((item) => ({
              key: item.key,
              title: item.title,
              section: item.section,
              isPublished: item.isPublished,
              updatedAt: item.updatedAt,
            })),
          }
        : {}),
    });
  } catch (error) {
    console.error('[CMS] Failed to fetch site content:', error);
    return NextResponse.json({ error: 'Failed to fetch content.' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body: unknown = await req.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Please provide valid content details.' }, { status: 400 });
    }

    const key = typeof body.key === 'string' ? body.key.trim() : '';
    if (!key || key.length > 120) {
      return NextResponse.json({ error: 'A valid content key is required.' }, { status: 400 });
    }

    let action: ContentAction;
    if (typeof body.action === 'string') {
      if (!CONTENT_ACTIONS.includes(body.action as ContentAction)) {
        return NextResponse.json({ error: 'Invalid content action.' }, { status: 400 });
      }
      action = body.action as ContentAction;
    } else {
      action = body.isPublished === false ? 'unpublish' : 'publish';
    }

    if (
      body.title !== undefined &&
      body.title !== null &&
      (typeof body.title !== 'string' || body.title.length > 200)
    ) {
      return NextResponse.json({ error: 'Title must be 200 characters or fewer.' }, { status: 400 });
    }
    if (
      body.section !== undefined &&
      (typeof body.section !== 'string' || body.section.length > 120)
    ) {
      return NextResponse.json({ error: 'Section must be 120 characters or fewer.' }, { status: 400 });
    }

    if (action === 'restore' && typeof body.revisionId !== 'string') {
      return NextResponse.json({ error: 'A revision must be selected to restore content.' }, { status: 400 });
    }
    if (action !== 'unpublish' && action !== 'restore' && body.value === undefined) {
      return NextResponse.json({ error: 'Content value is required.' }, { status: 400 });
    }

    let fieldPath: CmsVisualPath | undefined;
    let normalizedFieldValue: string | undefined;
    if (action === 'field') {
      if (
        typeof body.value !== 'string' ||
        body.value.length > 20000 ||
        !isAllowedCmsVisualPath(key, body.fieldPath)
      ) {
        return NextResponse.json({ error: 'The visual CMS field is invalid.' }, { status: 400 });
      }
      fieldPath = body.fieldPath;
      const fieldName = [...fieldPath].reverse().find((part) => typeof part === 'string');
      try {
        const normalized = normalizeContactContent(
          body.value,
          typeof fieldName === 'string' ? fieldName : ''
        );
        if (typeof normalized !== 'string') {
          return NextResponse.json({ error: 'Visual CMS values must be text.' }, { status: 400 });
        }
        normalizedFieldValue = normalized;
      } catch (error) {
        return NextResponse.json(
          { error: error instanceof Error ? error.message : 'Invalid CMS field value.' },
          { status: 400 }
        );
      }
    }

    let serializedValue: string | undefined;
    if (body.value !== undefined && action !== 'field') {
      let normalizedValue: unknown;
      try {
        normalizedValue = normalizeContactContent(body.value);
      } catch (error) {
        return NextResponse.json(
          { error: error instanceof Error ? error.message : 'Invalid contact information.' },
          { status: 400 }
        );
      }
      serializedValue =
        typeof normalizedValue === 'string'
          ? normalizedValue
          : JSON.stringify(normalizedValue);
      if (serializedValue.length > MAX_CONTENT_LENGTH) {
        return NextResponse.json({ error: 'Content exceeds the 1 MB limit.' }, { status: 413 });
      }
    }

    const outcome = await prisma.$transaction(async (tx) => {
      const current = await tx.siteContent.findUnique({ where: { key } });
      if (action === 'field' && (!current || !current.isPublished)) {
        return { error: 'Published CMS content was not found.', status: 409 as const };
      }
      const restoreSource =
        action === 'restore'
          ? await tx.siteContentRevision.findFirst({
              where: { id: body.revisionId as string, key },
            })
          : null;

      if (action === 'restore' && !restoreSource) {
        return { error: 'Content revision not found.', status: 404 as const };
      }
      if (action === 'unpublish' && !current) {
        return { error: 'Published content was not found.', status: 404 as const };
      }

      let value: string;
      if (action === 'field') {
        try {
          value = JSON.stringify(
            setCmsVisualValue(
              parseContentValue(current!.value),
              fieldPath!,
              normalizedFieldValue!
            )
          );
        } catch (error) {
          return {
            error: error instanceof Error ? error.message : 'The selected CMS field could not be updated.',
            status: 400 as const,
          };
        }
        if (value.length > MAX_CONTENT_LENGTH) {
          return { error: 'Content exceeds the 1 MB limit.', status: 413 as const };
        }
      } else {
        value =
          action === 'restore' && restoreSource
            ? restoreSource.value
            : action === 'unpublish'
              ? current!.value
              : serializedValue!;
      }
      const title =
        action === 'restore' && restoreSource
          ? restoreSource.title
          : typeof body.title === 'string'
            ? body.title
            : current?.title ?? key;
      const section =
        action === 'restore' && restoreSource
          ? restoreSource.section
          : typeof body.section === 'string'
            ? body.section
            : current?.section ?? 'GENERAL';

      if (action === 'draft') {
        const revision = await tx.siteContentRevision.create({
          data: { key, value, title, section, action: 'DRAFT', editedBy: user.email },
        });
        await tx.auditLog.create({
          data: {
            action: 'SITE_CONTENT_DRAFT_SAVED',
            performedBy: user.email,
            details: JSON.stringify({ key, revisionId: revision.id }),
          },
        });
        return { revision, content: current, published: false };
      }

      if (current) {
        await tx.siteContentRevision.create({
          data: {
            key,
            value: current.value,
            title: current.title,
            section: current.section,
            action: 'PREVIOUS',
            editedBy: user.email,
          },
        });
      }

      const updated =
        action === 'unpublish'
          ? await tx.siteContent.update({
              where: { key },
              data: { isPublished: false, updatedBy: user.email },
            })
          : await tx.siteContent.upsert({
              where: { key },
              update: {
                value,
                title,
                section,
                isPublished: true,
                updatedBy: user.email,
              },
              create: {
                key,
                value,
                title,
                section,
                isPublished: true,
                updatedBy: user.email,
              },
            });

      const revision = await tx.siteContentRevision.create({
        data: {
          key,
          value: updated.value,
          title: updated.title,
          section: updated.section,
          action: action === 'field' ? 'VISUAL_FIELD_UPDATE' : action.toUpperCase(),
          editedBy: user.email,
        },
      });
      await tx.auditLog.create({
        data: {
          action: `SITE_CONTENT_${{
            publish: 'PUBLISHED',
            unpublish: 'UNPUBLISHED',
            restore: 'RESTORED',
            draft: 'DRAFT_SAVED',
            field: 'VISUAL_FIELD_UPDATED',
          }[action]}`,
          performedBy: user.email,
          details: JSON.stringify({
            key,
            revisionId: revision.id,
            ...(action === 'field' ? { fieldPath } : {}),
          }),
        },
      });

      return { revision, content: updated, published: action !== 'unpublish' };
    });

    if ('error' in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }

    if (outcome.published && outcome.content && key !== 'website_messages') {
      const fieldsToTranslate = extractTextStrings(
        parseContentValue(outcome.content.value),
        key
      );
      if (Object.keys(fieldsToTranslate).length > 0) {
        after(async () => {
          try {
            await pretranslateContent({
              entityType: 'siteContent',
              entityId: key,
              fields: fieldsToTranslate,
            });
          } catch (error) {
            console.warn('[HIA Pretranslate] SiteContent translation warning:', error);
          }
        });
      }
    }

    if (action !== 'draft') {
      revalidatePath('/[locale]', 'layout');
      const affectedPaths: Record<string, string[]> = {
        home_hero: ['/'],
        home_statistics: ['/'],
        home_cms: ['/'],
        about_cms: ['/about'],
        office_bearers_2026_2028: ['/about'],
        management_committee_2026_2028: ['/about'],
        charter_members: ['/about'],
        leadership_categories: ['/about'],
        industries_cms: ['/industries'],
        contact_details: ['/contact'],
        website_messages: ['/'],
      };
      const locales = ['en', 'kn'];
      for (const route of affectedPaths[key] || []) {
        for (const locale of locales) {
          revalidatePath(route === '/' ? `/${locale}` : `/${locale}${route}`);
        }
      }
    }

    return NextResponse.json({
      success: true,
      updated: outcome.content,
      revision: revisionResponse(outcome.revision),
      published: outcome.published,
    });
  } catch (error) {
    console.error('[CMS] Failed to update site content:', error);
    return NextResponse.json({ error: 'Failed to update content.' }, { status: 500 });
  }
}
