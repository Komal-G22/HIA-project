if (typeof window !== 'undefined') {
  throw new Error('MemberService cannot be imported into a browser environment.');
}

import prisma from '../db/client';
import { logAuditEvent } from '../utils/logger';

export interface MemberDirectoryQuery {
  search?: string;
  sector?: string;
  sort?: string;
  sortBy?: 'name' | 'membershipNo' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
  includeAll?: boolean;
}

export interface PublicDirectoryCompany {
  profileSlug: string;
  name: string;
  membershipNo: string | null;
  sector: string;
  logo: string | null;
  overview: string | null;
  description: string;
  productsServices: string;
  address: string;
  website: string | null;
  status: string;
  establishedYear: string | null;
  employeeCount: string | null;
}

export interface AdminDirectoryCompany extends PublicDirectoryCompany {
  id: string;
  contactEmail: string;
  contactPhone: string;
  isPublic: boolean;
}

function extractMemberNumber(code: string | null | undefined): number {
  if (!code) return Number.MAX_SAFE_INTEGER;
  const match = code.match(/^HIA0*(\d+)/i);
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

function compareMembershipCode(a: string | null | undefined, b: string | null | undefined): number {
  const numA = extractMemberNumber(a);
  const numB = extractMemberNumber(b);
  if (numA !== numB) return numA - numB;
  return (a || '').localeCompare(b || '', undefined, { numeric: true, sensitivity: 'base' });
}

export async function getPublicMembersDirectory(query: MemberDirectoryQuery = {}) {
  const search = (query.search || '').trim();
  const sector = query.sector;
  const sort = query.sort || 'membership_asc';
  const rawPage = Number(query.page ?? 1);
  const rawLimit = Number(query.limit ?? 15);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.floor(rawLimit), 1), 100) : 15;
  const isAdminAll = Boolean(query.includeAll);

  const filters: any[] = [];
  if (!isAdminAll) {
    filters.push({ isPublic: true, status: 'ACTIVE' });
  }
  if (sector && sector !== 'ALL') {
    filters.push({ sector });
  }
  if (search) {
    filters.push({
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { membershipNo: { contains: search, mode: 'insensitive' } },
        { overview: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { productsServices: { contains: search, mode: 'insensitive' } },
        { sector: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } },
      ],
    });
  }

  const whereClause = filters.length > 0 ? { AND: filters } : {};

  let orderBy: any = { membershipNo: 'asc' };
  if (sort === 'name_asc') orderBy = { name: 'asc' };
  else if (sort === 'name_desc') orderBy = { name: 'desc' };
  else if (sort === 'newest') orderBy = { createdAt: 'desc' };

  const selectFields = {
    id: true,
    name: true,
    membershipNo: true,
    sector: true,
    logo: true,
    overview: true,
    description: true,
    productsServices: true,
    address: true,
    website: true,
    status: true,
    establishedYear: true,
    employeeCount: true,
    ...(isAdminAll
      ? {
          contactEmail: true,
          contactPhone: true,
          isPublic: true,
        }
      : {}),
  };

  const totalCount = await prisma.company.count({ where: whereClause });
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const safePage = Math.min(page, totalPages);

  let rows: any[];
  if (sort === 'membership_asc') {
    const allMatched = await prisma.company.findMany({
      where: whereClause,
      select: selectFields,
    });
    allMatched.sort((a, b) => compareMembershipCode(a.membershipNo, b.membershipNo) || a.name.localeCompare(b.name));
    const start = (safePage - 1) * limit;
    rows = allMatched.slice(start, start + limit);
  } else {
    rows = await prisma.company.findMany({
      where: whereClause,
      select: selectFields,
      orderBy,
      skip: (safePage - 1) * limit,
      take: limit,
    });
  }

  const companies = rows.map((c) => {
    const publicSummary: PublicDirectoryCompany = {
      profileSlug: c.membershipNo || c.id,
      name: c.name,
      membershipNo: c.membershipNo,
      sector: c.sector,
      logo: c.logo,
      overview: c.overview,
      description: c.description,
      productsServices: c.productsServices,
      address: c.address,
      website: c.website,
      status: c.status,
      establishedYear: c.establishedYear,
      employeeCount: c.employeeCount,
    };
    if (isAdminAll) {
      return {
        ...publicSummary,
        id: c.id,
        contactEmail: c.contactEmail,
        contactPhone: c.contactPhone,
        isPublic: c.isPublic,
      } satisfies AdminDirectoryCompany;
    }
    return publicSummary;
  });

  const sectorRows = await prisma.company.findMany({
    where: isAdminAll ? {} : { status: 'ACTIVE', isPublic: true },
    select: { sector: true },
    distinct: ['sector'],
  });
  const sectors = sectorRows
    .map((c) => c.sector)
    .filter((s) => Boolean(s) && s !== 'Not specified')
    .sort((a, b) => a.localeCompare(b));

  return {
    companies,
    totalCount,
    totalPages,
    currentPage: safePage,
    pageSize: limit,
    sectors,
  };
}

export async function getMembersDirectory(query: MemberDirectoryQuery = {}) {
  const result = await getPublicMembersDirectory({
    search: query.search,
    sector: query.sector,
    sort:
      query.sort ??
      (query.sortBy === 'membershipNo'
        ? 'membership_asc'
        : query.sortBy === 'createdAt'
          ? 'newest'
          : query.sortOrder === 'desc'
            ? 'name_desc'
            : 'name_asc'),
    page: query.page ?? 1,
    limit: query.limit ?? 50,
  });

  return {
    total: result.totalCount,
    page: result.currentPage,
    limit: result.pageSize,
    totalPages: result.totalPages,
    members: result.companies,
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
