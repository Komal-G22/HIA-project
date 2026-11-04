import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const sector = searchParams.get('sector');
    const sort = searchParams.get('sort') || 'name_asc';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');

    let orderBy: any = { name: 'asc' };
    if (sort === 'name_desc') orderBy = { name: 'desc' };
    if (sort === 'membership_asc') orderBy = { membershipNo: 'asc' };
    if (sort === 'newest') orderBy = { createdAt: 'desc' };

    const whereClause: any = {
      isPublic: true,
      status: 'ACTIVE',
      AND: [
        sector && sector !== 'ALL' ? { sector } : {},
        search
          ? {
              OR: [
                { name: { contains: search } },
                { productsServices: { contains: search } },
                { membershipNo: { contains: search } },
                { address: { contains: search } },
              ],
            }
          : {},
      ],
    };

    const totalCount = await prisma.company.count({ where: whereClause });
    const companies = await prisma.company.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        membershipNo: true,
        sector: true,
        logo: true,
        address: true,
        website: true,
        contactEmail: true,
        contactPhone: true,
        productsServices: true,
        establishedYear: true,
        employeeCount: true,
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    });

    // Also get list of distinct sectors for the filter
    const allCompanies = await prisma.company.findMany({
      where: { status: 'ACTIVE', isPublic: true },
      select: { sector: true },
    });
    const sectors = Array.from(new Set(allCompanies.map((c) => c.sector))).filter(Boolean);

    return NextResponse.json({
      companies,
      totalCount,
      totalPages: Math.ceil(totalCount / limit),
      currentPage: page,
      sectors,
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch members' }, { status: 500 });
  }
}
