if (typeof window !== 'undefined') {
  throw new Error('MemberService cannot be imported into a browser environment.');
}

import prisma from '../db/client';
import { logAuditEvent } from '../utils/logger';

export interface MemberDirectoryQuery {
  search?: string;
  sector?: string;
  sortBy?: 'name' | 'membershipNo' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export async function getMembersDirectory(query: MemberDirectoryQuery = {}) {
  const {
    search,
    sector,
    sortBy = 'name',
    sortOrder = 'asc',
    page = 1,
    limit = 50,
  } = query;

  const where: any = {
    status: 'ACTIVE',
    isPublic: true,
  };

  if (sector && sector !== 'ALL') {
    where.sector = sector;
  }

  if (search && search.trim()) {
    const s = search.trim();
    where.OR = [
      { name: { contains: s } },
      { sector: { contains: s } },
      { productsServices: { contains: s } },
      { membershipNo: { contains: s } },
      { address: { contains: s } },
    ];
  }

  const [total, members] = await Promise.all([
    prisma.company.count({ where }),
    prisma.company.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        name: true,
        membershipNo: true,
        sector: true,
        productsServices: true,
        address: true,
        website: true,
        logo: true,
        isPublic: true,
        createdAt: true,
        contactPhone: true,
        contactEmail: true,
        establishedYear: true,
        employeeCount: true,
      },
    }),
  ]);

  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    members,
  };
}

export async function getMemberCompanyById(id: string) {
  return prisma.company.findUnique({
    where: { id },
    include: {
      opportunities: {
        where: { status: 'PUBLISHED' },
        take: 5,
        orderBy: { createdAt: 'desc' },
      },
    },
  });
}

export async function updateCompanyProfile(
  companyId: string,
  data: {
    description?: string;
    productsServices?: string;
    website?: string;
    address?: string;
    contactPhone?: string;
    contactEmail?: string;
    logo?: string;
  },
  performedBy?: string
) {
  const updated = await prisma.company.update({
    where: { id: companyId },
    data,
  });

  await logAuditEvent({
    action: 'UPDATE_COMPANY_PROFILE',
    performedBy: performedBy || 'MEMBER',
    details: { companyId, fieldsUpdated: Object.keys(data) },
  });

  return updated;
}
