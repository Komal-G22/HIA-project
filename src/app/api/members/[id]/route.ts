import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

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
    const isOwner = user.companyId === id;
    const isAdmin = user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const {
      name,
      sector,
      address,
      website,
      contactEmail,
      contactPhone,
      productsServices,
      description,
      logo,
      isPublic,
      status,
      validUntil,
    } = body;

    const updateData: any = {};
    if (name) updateData.name = name;
    if (sector) updateData.sector = sector;
    if (address) updateData.address = address;
    if (website !== undefined) updateData.website = website;
    if (contactEmail) updateData.contactEmail = contactEmail;
    if (contactPhone) updateData.contactPhone = contactPhone;
    if (productsServices) updateData.productsServices = productsServices;
    if (description) updateData.description = description;
    if (logo) updateData.logo = logo;

    // Admin only fields
    if (isAdmin) {
      if (isPublic !== undefined) updateData.isPublic = isPublic;
      if (status !== undefined) updateData.status = status;
      if (validUntil !== undefined) updateData.validUntil = new Date(validUntil);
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
