import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { INDUSTRY_CATEGORIES } from '@/lib/industryCategories';

export const dynamic = 'force-dynamic';

async function requireAdmin() {
  const user = await getCurrentUser();
  return user?.role === 'ADMIN' ? user : null;
}

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const companies = await prisma.company.findMany({
      select: { id: true, name: true, membershipNo: true, sector: true, productsServices: true, overview: true, description: true, status: true, isPublic: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
    const counts = Object.fromEntries(INDUSTRY_CATEGORIES.map((category) => [category.en, 0])) as Record<string, number>;
    for (const company of companies) if (company.sector in counts) counts[company.sector] += 1;
    return NextResponse.json({ companies, counts }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch {
    return NextResponse.json({ error: 'Could not load industry assignments.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'Invalid assignment.' }, { status: 400 });
    const { companyId, categoryId } = body as Record<string, unknown>;
    if (typeof companyId !== 'string' || !companyId || (categoryId !== null && typeof categoryId !== 'string')) return NextResponse.json({ error: 'Select a valid company and category.' }, { status: 400 });
    const category = categoryId === null ? null : INDUSTRY_CATEGORIES.find((item) => item.id === categoryId);
    if (categoryId !== null && !category) return NextResponse.json({ error: 'Unknown industry category.' }, { status: 400 });
    const result = await prisma.company.updateMany({
      where: { id: companyId },
      data: { sector: category?.en || 'Not specified' },
    });
    if (result.count !== 1) return NextResponse.json({ error: 'Company not found.' }, { status: 404 });
    return NextResponse.json({ success: true, companyId, sector: category?.en || 'Not specified', changedBy: admin.id });
  } catch {
    return NextResponse.json({ error: 'Could not save this industry assignment.' }, { status: 500 });
  }
}
