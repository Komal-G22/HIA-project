import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { isRecord } from '@/lib/shared/validation';
import { emptyLeadershipCategories, LEADERSHIP_CATEGORIES, LEADERSHIP_CATEGORY_IDS, type LeadershipCategoryId } from '@/lib/cms/leadership';

export const dynamic = 'force-dynamic';

type CategoryId = LeadershipCategoryId;
type LocalizedText = { en: string; kn: string };
type LeadershipMember = {
  id: string;
  name: string;
  designation: string;
  biography: LocalizedText;
  professionalBackground: LocalizedText;
  education: LocalizedText;
  achievements: LocalizedText;
  photoUrl: string;
  sortOrder: number;
  isPublished: boolean;
};
type LeadershipCategory = { description: LocalizedText; members: LeadershipMember[] };
type LeadershipData = { categories: Record<CategoryId, LeadershipCategory> };

const CMS_KEY = 'leadership_categories';
const LEGACY_COMMITTEE_KEY = 'management_committee_2026_2028';
const MAX_MEMBERS_PER_CATEGORY = 50;
const MAX_BIOGRAPHY_LENGTH = 2000;
const MAX_PROFILE_DETAIL_LENGTH = 4000;

function emptyData(): LeadershipData {
  return { categories: emptyLeadershipCategories() };
}

function parseValue(value: string | null | undefined): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function categoryId(value: unknown): CategoryId | null {
  return typeof value === 'string' && LEADERSHIP_CATEGORY_IDS.includes(value as CategoryId)
    ? value as CategoryId
    : null;
}

function localizedText(value: unknown, maximum = MAX_BIOGRAPHY_LENGTH): LocalizedText | null {
  if (!isRecord(value)) return null;
  const en = value.en;
  const kn = value.kn;
  if (typeof en !== 'string' || typeof kn !== 'string') return null;
  if (en.length > maximum || kn.length > maximum) return null;
  return { en: en.trim(), kn: kn.trim() };
}

function optionalLocalizedText(value: unknown): LocalizedText | null {
  if (value === undefined || value === null) return { en: '', kn: '' };
  return localizedText(value, MAX_PROFILE_DETAIL_LENGTH);
}

function normalizeMember(value: unknown): LeadershipMember | null {
  if (!isRecord(value)) return null;
  const { id, name, designation, biography, professionalBackground, education, achievements, photoUrl, sortOrder, isPublished } = value;
  if (typeof id !== 'string' || !id || id.length > 100) return null;
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) return null;
  if (typeof designation !== 'string' || designation.trim().length < 2 || designation.trim().length > 120) return null;
  const normalizedBiography = localizedText(biography);
  if (!normalizedBiography) return null;
  const normalizedBackground = optionalLocalizedText(professionalBackground);
  const normalizedEducation = optionalLocalizedText(education);
  const normalizedAchievements = optionalLocalizedText(achievements);
  if (!normalizedBackground || !normalizedEducation || !normalizedAchievements) return null;
  if (typeof photoUrl !== 'string' || photoUrl.length > 2048) return null;
  const normalizedPhoto = photoUrl.trim();
  if (normalizedPhoto && !normalizedPhoto.startsWith('/') && !/^https:\/\//i.test(normalizedPhoto)) return null;
  if (normalizedPhoto.startsWith('//')) return null;
  if (!Number.isInteger(sortOrder) || (sortOrder as number) < 0 || (sortOrder as number) > 10000) return null;
  if (typeof isPublished !== 'boolean') return null;
  return {
    id,
    name: name.trim(),
    designation: designation.trim(),
    biography: normalizedBiography,
    professionalBackground: normalizedBackground,
    education: normalizedEducation,
    achievements: normalizedAchievements,
    photoUrl: normalizedPhoto,
    sortOrder: sortOrder as number,
    isPublished,
  };
}

function legacyCommitteeMembers(value: unknown): LeadershipMember[] {
  const source = Array.isArray(value)
    ? value
    : isRecord(value) && Array.isArray(value.members)
      ? value.members
      : [];
  return source.flatMap((item: unknown, index: number) => {
    if (!isRecord(item) || typeof item.name !== 'string' || item.name.trim().length < 2) return [];
    const designation = typeof item.designation === 'string'
      ? item.designation
      : typeof item.role === 'string' && item.role.trim()
        ? item.role
        : 'Committee Member';
    const biography = typeof item.biography === 'string'
      ? item.biography
      : typeof item.company === 'string'
        ? item.company
        : '';
    return [{
      id: `legacy-${index}-${item.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: item.name.trim().slice(0, 120),
      designation: designation.trim().length >= 2 ? designation.trim().slice(0, 120) : 'Committee Member',
      biography: { en: biography.slice(0, MAX_BIOGRAPHY_LENGTH), kn: '' },
      professionalBackground: { en: '', kn: '' },
      education: { en: '', kn: '' },
      achievements: { en: '', kn: '' },
      photoUrl: typeof item.image === 'string' && ((item.image.startsWith('/') && !item.image.startsWith('//')) || /^https:\/\//i.test(item.image)) ? item.image.slice(0, 2048) : '',
      sortOrder: index,
      isPublished: true,
    }];
  });
}

async function readLeadershipData(
  client: typeof prisma,
  includeUnpublishedLegacy = false,
  rejectInvalidStoredMembers = false
): Promise<LeadershipData> {
  const existing = await client.siteContent.findUnique({ where: { key: CMS_KEY } });
  if (existing) {
    const saved = parseValue(existing.value);
    const data = emptyData();
    if (!isRecord(saved) || !isRecord(saved.categories)) return data;
    for (const id of LEADERSHIP_CATEGORY_IDS) {
      const category = saved.categories[id];
      if (!isRecord(category)) continue;
      const description = localizedText(category.description, 4000);
      const rawMembers = Array.isArray(category.members) ? category.members : [];
      const members = rawMembers.map(normalizeMember).filter((member): member is LeadershipMember => member !== null);
      if (rejectInvalidStoredMembers && (!description || members.length !== rawMembers.length)) {
        throw new ApiError(409, 'Saved category data needs correction before it can be changed.');
      }
      data.categories[id] = {
        description: description || { en: '', kn: '' },
        members: members.sort((a, b) => a.sortOrder - b.sortOrder),
      };
    }
    return data;
  }

  const legacy = await client.siteContent.findUnique({ where: { key: LEGACY_COMMITTEE_KEY } });
  if (!legacy || (!includeUnpublishedLegacy && !legacy.isPublished)) return emptyData();
  const data = emptyData();
  data.categories.management_committee.members = legacyCommitteeMembers(parseValue(legacy.value));
  return data;
}

function publicView(data: LeadershipData, locale: 'en' | 'kn') {
  const localized = (value: LocalizedText) => value[locale] || value.en || value.kn;
  return {
    categories: Object.fromEntries(
      LEADERSHIP_CATEGORY_IDS.map((id) => [id, {
        title: LEADERSHIP_CATEGORIES[id],
        description: data.categories[id].description[locale] || data.categories[id].description.en,
        members: data.categories[id].members
          .filter((member) => member.isPublished)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((member) => ({
            ...member,
            biography: localized(member.biography),
            professionalBackground: localized(member.professionalBackground),
            education: localized(member.education),
            achievements: localized(member.achievements),
          })),
      }])
    ),
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeUnpublished = searchParams.get('all') === 'true';
    const user = includeUnpublished ? await getCurrentUser() : null;
    if (includeUnpublished && (!user || user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const existing = await prisma.siteContent.findUnique({ where: { key: CMS_KEY } });
    if (existing && !existing.isPublished && !includeUnpublished) {
      return NextResponse.json({ ...publicView(emptyData(), 'en'), published: false }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const data = await readLeadershipData(prisma, includeUnpublished);
    if (includeUnpublished) {
      return NextResponse.json({ data, isPublished: existing?.isPublished ?? false }, { headers: { 'Cache-Control': 'no-store' } });
    }
    const locale = searchParams.get('locale') === 'kn' ? 'kn' : 'en';
    return NextResponse.json({ ...publicView(data, locale), published: existing?.isPublished ?? false }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[LEADERSHIP] Failed to load leadership content:', error);
    return NextResponse.json({ error: 'Failed to load leadership content.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    const body: unknown = await request.json().catch(() => null);
    if (!isRecord(body)) return NextResponse.json({ error: 'Invalid leadership request.' }, { status: 400 });
    const id = categoryId(body.category);
    if (!id) return NextResponse.json({ error: 'Choose a valid leadership category.' }, { status: 400 });
    if (body.action !== 'member.create') return NextResponse.json({ error: 'Invalid leadership action.' }, { status: 400 });

    const incoming = isRecord(body.member) ? body.member : {};
    const member = normalizeMember({
      ...incoming,
      id: randomUUID(),
      sortOrder: incoming.sortOrder ?? 0,
      isPublished: incoming.isPublished ?? false,
    });
    if (!member) return NextResponse.json({ error: 'Enter a valid name, designation and biography.' }, { status: 400 });

    return await mutateCategory(id, user.email, 'MEMBER_CREATED', (category) => {
      if (category.members.length >= MAX_MEMBERS_PER_CATEGORY) throw new ApiError(400, 'This category has reached its member limit.');
      member.sortOrder = Number.isInteger(incoming.sortOrder) ? incoming.sortOrder as number : category.members.length;
      category.members.push(member);
      return member;
    });
  } catch (error) {
    return handleLeadershipError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    const body: unknown = await request.json().catch(() => null);
    if (!isRecord(body)) return NextResponse.json({ error: 'Invalid leadership request.' }, { status: 400 });
    const id = categoryId(body.category);
    if (!id) return NextResponse.json({ error: 'Choose a valid leadership category.' }, { status: 400 });

    if (body.action === 'category.update') {
      const description = localizedText(body.description, 4000);
      if (!description) return NextResponse.json({ error: 'Enter valid English and Kannada descriptions.' }, { status: 400 });
      return await mutateCategory(id, user.email, 'CATEGORY_UPDATED', (category) => {
        category.description = description;
        return category;
      });
    }

    if (body.action === 'member.reorder') {
      if (!Array.isArray(body.memberIds) || body.memberIds.length > MAX_MEMBERS_PER_CATEGORY || body.memberIds.some((memberId) => typeof memberId !== 'string')) {
        return NextResponse.json({ error: 'Provide the ordered member list.' }, { status: 400 });
      }
      return await mutateCategory(id, user.email, 'MEMBERS_REORDERED', (category) => {
        const ids = body.memberIds as string[];
        if (new Set(ids).size !== ids.length || ids.length !== category.members.length || category.members.some((member) => !ids.includes(member.id))) {
          throw new ApiError(400, 'The order must include every category member exactly once.');
        }
        const byId = new Map(category.members.map((member) => [member.id, member]));
        category.members = ids.map((memberId, sortOrder) => ({ ...byId.get(memberId)!, sortOrder }));
        return category.members;
      });
    }

    if (body.action !== 'member.update' || typeof body.id !== 'string') {
      return NextResponse.json({ error: 'Invalid member update.' }, { status: 400 });
    }
    const updates = isRecord(body.member) ? body.member : {};
    return await mutateCategory(id, user.email, 'MEMBER_UPDATED', (category) => {
      const index = category.members.findIndex((member) => member.id === body.id);
      if (index < 0) throw new ApiError(404, 'Leadership member not found.');
      const merged = normalizeMember({ ...category.members[index], ...updates, id: body.id });
      if (!merged) throw new ApiError(400, 'Enter a valid name, designation, biography, photo and display order.');
      category.members[index] = merged;
      category.members.sort((a, b) => a.sortOrder - b.sortOrder);
      return merged;
    });
  } catch (error) {
    return handleLeadershipError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    const body: unknown = await request.json().catch(() => null);
    if (!isRecord(body) || body.action !== 'member.delete') return NextResponse.json({ error: 'Invalid member deletion.' }, { status: 400 });
    const id = categoryId(body.category);
    if (!id || typeof body.id !== 'string') return NextResponse.json({ error: 'Choose a valid category and member.' }, { status: 400 });
    return await mutateCategory(id, user.email, 'MEMBER_DELETED', (category) => {
      const index = category.members.findIndex((member) => member.id === body.id);
      if (index < 0) throw new ApiError(404, 'Leadership member not found.');
      return category.members.splice(index, 1)[0];
    });
  } catch (error) {
    return handleLeadershipError(error);
  }
}

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function mutateCategory<T>(
  id: CategoryId,
  editor: string,
  auditAction: string,
  mutate: (category: LeadershipCategory, data: LeadershipData) => T
) {
  const outcome = await prisma.$transaction(async (tx) => {
    const current = await tx.siteContent.findUnique({ where: { key: CMS_KEY } });
    const data = await readLeadershipData(tx as typeof prisma, true, true);
    const result = mutate(data.categories[id], data);
    const value = JSON.stringify(data);
    if (current) {
      await tx.siteContentRevision.create({
        data: { key: CMS_KEY, value: current.value, title: current.title, section: current.section, action: 'PREVIOUS', editedBy: editor },
      });
    }
    const updated = await tx.siteContent.upsert({
      where: { key: CMS_KEY },
      update: { value, title: 'Leadership Categories', section: 'ABOUT', isPublished: true, updatedBy: editor },
      create: { key: CMS_KEY, value, title: 'Leadership Categories', section: 'ABOUT', isPublished: true, updatedBy: editor },
    });
    await tx.siteContentRevision.create({
      data: { key: CMS_KEY, value: updated.value, title: updated.title, section: updated.section, action: auditAction, editedBy: editor },
    });
    await tx.auditLog.create({
      data: { action: `SITE_CONTENT_${auditAction}`, performedBy: editor, details: JSON.stringify({ key: CMS_KEY, category: id }) },
    });
    return { result, updated };
  });

  try {
    const { revalidatePath } = await import('next/cache');
    revalidatePath('/en/about');
    revalidatePath('/kn/about');
  } catch {
    // Keep the API testable outside the Next.js request runtime.
  }
  return NextResponse.json({ success: true, result: outcome.result, isPublished: outcome.updated.isPublished });
}

function handleLeadershipError(error: unknown) {
  if (error instanceof ApiError) return NextResponse.json({ error: error.message }, { status: error.status });
  console.error('[LEADERSHIP] Failed to update leadership content:', error);
  return NextResponse.json({ error: 'Failed to update leadership content.' }, { status: 500 });
}
