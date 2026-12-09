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

    if (!company.isPublic || company.status !== 'ACTIVE') {
      const currentUser = await getCurrentUser();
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

    return NextResponse.json({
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
        establishedYear: company.establishedYear,
        employeeCount: company.employeeCount,
        validUntil: company.validUntil,
        opportunities: company.opportunities,
      },
    });
  } catch (error: any) {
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
      ['productsServices', 3000],
      ['description', 5000],
      ['logo', 1000],
    ] as const) {
      if (body[field] === undefined) continue;
      const value = normalizeRequiredText(body[field], 1, maxLength);
      if (!value) {
        return NextResponse.json({ error: `${field} is required and must be valid.` }, { status: 400 });
      }
      updateData[field] = value;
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

    if (body.contactEmail !== undefined) {
      const contactEmail = normalizeEmail(body.contactEmail);
      if (!contactEmail) {
        return NextResponse.json({ error: 'Please enter a valid contact email address.' }, { status: 400 });
      }
      updateData.contactEmail = contactEmail;
    }

    if (body.contactPhone !== undefined) {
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

    return NextResponse.json({ success: true, company: updated });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to update company: ' + error.message }, { status: 500 });
  }
}
