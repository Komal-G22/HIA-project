import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { Prisma } from '@prisma/client';
import {
  isRecord,
  normalizeEmail,
  normalizeIndianContactPhone,
  normalizeRequiredText,
} from '@/lib/shared/validation';

export const dynamic = 'force-dynamic';

type GalleryItem = { url: string; caption: string };

function parseGallery(value: string | null | undefined): GalleryItem[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item) => item && typeof item.url === 'string').map((item) => ({
          url: item.url,
          caption: typeof item.caption === 'string' ? item.caption : '',
        }))
      : [];
  } catch {
    return [];
  }
}

/** Accepts http(s) image links and files uploaded to this site (/uploads/...). */
function normalizeImageUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const url = value.trim();
  if (!url || url.length > 1000) return null;
  if (url.startsWith('/uploads/') && !url.includes('..')) return url;
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function optionalText(value: unknown, maxLength: number): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return '';
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text.length > maxLength ? null : text;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const company = await prisma.company.findFirst({
      where: {
        OR: [{ id }, { membershipNo: id }],
      },
      include: {
        opportunities: {
          where: { status: 'PUBLISHED' },
          select: {
            id: true,
            title: true,
            opportunityType: true,
            location: true,
            employmentType: true,
            applicationDeadline: true,
          },
        },
      },
    });

    if (!company) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 });
    }

    const currentUser = await getCurrentUser();
    const canEdit = Boolean(
      currentUser &&
        (currentUser.role === 'ADMIN' ||
          (currentUser.role === 'MEMBER' && currentUser.companyId === company.id))
    );
    if (!company.isPublic || company.status !== 'ACTIVE') {
      const canViewPrivateCompany =
        currentUser &&
        (currentUser.role === 'ADMIN' ||
          (currentUser.role === 'MEMBER' &&
            Boolean(currentUser.companyId) &&
            currentUser.companyId === company.id));
      if (!canViewPrivateCompany) {
        return NextResponse.json({ error: 'Company not found' }, { status: 404 });
      }
    }

    return NextResponse.json(
      {
        company: {
          id: company.id,
          name: company.name,
          membershipNo: company.membershipNo,
          sector: company.sector,
          logo: company.logo,
          address: company.address,
          website: company.website,
          contactEmail: company.contactEmail,
          contactPhone: company.contactPhone,
          productsServices: company.productsServices,
          description: company.description,
          overview: company.overview,
          gallery: parseGallery(company.gallery),
          status: company.status,
          isPublic: company.isPublic,
          establishedYear: company.establishedYear,
          employeeCount: company.employeeCount,
          validUntil: company.validUntil,
          opportunities: company.opportunities,
        },
        canEdit,
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error: any) {
    console.error('[MEMBERS] Failed to fetch member:', {
      name: typeof error?.name === 'string' ? error.name : 'UnknownError',
      ...(typeof error?.code === 'string' ? { code: error.code } : {}),
    });
    return NextResponse.json({ error: 'Failed to fetch member' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const isOwner =
      user.role === 'MEMBER' &&
      Boolean(user.companyId) &&
      user.companyId === id;
    const isAdmin = user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: you can only edit your own company profile.' },
        { status: 403 }
      );
    }

    const body: unknown = await req.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Please provide valid company details.' }, { status: 400 });
    }

    const updateData: Prisma.CompanyUpdateInput = {};
    for (const [field, maxLength] of [
      ['name', 200],
      ['sector', 120],
      ['address', 1000],
    ] as const) {
      if (body[field] === undefined) continue;
      const value = normalizeRequiredText(body[field], 1, maxLength);
      if (!value) {
        return NextResponse.json({ error: `${field} is required and must be valid.` }, { status: 400 });
      }
      updateData[field] = value;
    }

    for (const [field, maxLength, label] of [
      ['productsServices', 3000, 'Products and services'],
      ['description', 5000, 'Company description'],
    ] as const) {
      const value = optionalText(body[field], maxLength);
      if (value === undefined) continue;
      if (value === null) {
        return NextResponse.json({ error: `${label} must be under ${maxLength} characters.` }, { status: 400 });
      }
      updateData[field] = value;
    }

    if (body.overview !== undefined) {
      const overview = optionalText(body.overview, 600);
      if (overview === null || overview === undefined) {
        return NextResponse.json({ error: 'About company must be under 600 characters.' }, { status: 400 });
      }
      updateData.overview = overview || null;
    }

    if (body.employeeCount !== undefined) {
      const employeeCount = optionalText(body.employeeCount, 40);
      if (employeeCount === null || employeeCount === undefined) {
        return NextResponse.json({ error: 'Enter a valid company size.' }, { status: 400 });
      }
      updateData.employeeCount = employeeCount || null;
    }

    if (body.establishedYear !== undefined) {
      const year = optionalText(body.establishedYear, 4);
      const yearNumber = Number(year);
      if (
        year === null ||
        year === undefined ||
        (year && (!/^\d{4}$/.test(year) || yearNumber < 1800 || yearNumber > new Date().getFullYear()))
      ) {
        return NextResponse.json({ error: 'Enter a valid year of establishment, e.g. 2008.' }, { status: 400 });
      }
      updateData.establishedYear = year || null;
    }

    if (body.logo !== undefined) {
      if (body.logo === '' || body.logo === null) updateData.logo = null;
      else {
        const logo = normalizeImageUrl(body.logo);
        if (!logo) return NextResponse.json({ error: 'The company logo link is not valid.' }, { status: 400 });
        updateData.logo = logo;
      }
    }

    if (body.gallery !== undefined) {
      if (!Array.isArray(body.gallery) || body.gallery.length > 12) {
        return NextResponse.json({ error: 'Add up to 12 company images.' }, { status: 400 });
      }
      const gallery: GalleryItem[] = [];
      for (const item of body.gallery) {
        const url = isRecord(item) ? normalizeImageUrl(item.url) : null;
        const caption = isRecord(item) ? optionalText(item.caption ?? '', 160) : null;
        if (!url || caption === null || caption === undefined) {
          return NextResponse.json({ error: 'One of the company images is not valid.' }, { status: 400 });
        }
        gallery.push({ url, caption });
      }
      updateData.gallery = JSON.stringify(gallery);
    }

    if (body.website !== undefined) {
      if (body.website === '') updateData.website = null;
      else if (typeof body.website !== 'string') {
        return NextResponse.json({ error: 'Enter a valid company website.' }, { status: 400 });
      } else {
        try {
          const website = new URL(body.website.trim());
          if (!['http:', 'https:'].includes(website.protocol) || !website.hostname.includes('.')) {
            throw new Error('Invalid URL');
          }
          updateData.website = website.toString();
        } catch {
          return NextResponse.json({ error: 'Enter a valid company website.' }, { status: 400 });
        }
      }
    }

    if (body.contactEmail === '') {
      updateData.contactEmail = '';
    } else if (body.contactEmail !== undefined) {
      const contactEmail = normalizeEmail(body.contactEmail);
      if (!contactEmail) {
        return NextResponse.json({ error: 'Please enter a valid contact email address.' }, { status: 400 });
      }
      updateData.contactEmail = contactEmail;
    }

    if (body.contactPhone === '') {
      updateData.contactPhone = '';
    } else if (body.contactPhone !== undefined) {
      const contactPhone = normalizeIndianContactPhone(body.contactPhone);
      if (!contactPhone) {
        return NextResponse.json({ error: 'Enter a valid Indian contact number.' }, { status: 400 });
      }
      updateData.contactPhone = contactPhone;
    }

    // Admin only fields
    if (isAdmin) {
      if (body.isPublic !== undefined) {
        if (typeof body.isPublic !== 'boolean') {
          return NextResponse.json({ error: 'Public visibility must be true or false.' }, { status: 400 });
        }
        updateData.isPublic = body.isPublic;
      }
      if (body.status !== undefined) {
        if (typeof body.status !== 'string' || !['ACTIVE', 'SUSPENDED', 'PENDING'].includes(body.status)) {
          return NextResponse.json({ error: 'Invalid company status.' }, { status: 400 });
        }
        updateData.status = body.status;
      }
      if (body.validUntil !== undefined) {
        const validUntil = new Date(String(body.validUntil));
        if (!Number.isFinite(validUntil.getTime())) {
          return NextResponse.json({ error: 'Enter a valid membership expiry date.' }, { status: 400 });
        }
        updateData.validUntil = validUntil;
      }
    } else if (
      body.membershipNo !== undefined ||
      body.isPublic !== undefined ||
      body.status !== undefined ||
      body.validUntil !== undefined
    ) {
      return NextResponse.json({ error: 'Only administrators can change membership number or status.' }, { status: 403 });
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No valid company details were provided.' }, { status: 400 });
    }
    const updated = await prisma.company.update({
      where: { id },
      data: updateData,
    });
    await prisma.auditLog.create({
      data: {
        action: 'COMPANY_PROFILE_UPDATED',
        performedBy: user.email,
        details: `${updated.membershipNo || updated.id}: ${Object.keys(updateData).join(', ')}`,
      },
    });

    try {
      const { revalidatePath } = await import('next/cache');
      for (const locale of ['en', 'kn', 'hi', 'ta', 'te']) {
        revalidatePath(`/${locale}/members`);
        revalidatePath(`/${locale}/members/${updated.id}`);
        if (updated.membershipNo) {
          revalidatePath(`/${locale}/members/${updated.membershipNo}`);
        }
      }
    } catch {
      // Ignore outside Next.js request runtime.
    }

    return NextResponse.json({
      success: true,
      company: { ...updated, gallery: parseGallery(updated.gallery) },
    });
  } catch (error: any) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({ error: 'Company not found.' }, { status: 404 });
    }
    console.error('[COMPANY UPDATE] Failed:', error?.message);
    return NextResponse.json({ error: 'Failed to update company. Please try again.' }, { status: 500 });
  }
}
