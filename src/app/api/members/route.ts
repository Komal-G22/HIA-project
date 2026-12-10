import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/backend/auth';
import { getPublicMembersDirectory } from '@/backend/services/memberService';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const sector = searchParams.get('sector') || 'ALL';
    const sort = searchParams.get('sort') || 'membership_asc';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '15', 10);

    const wantsAll = searchParams.get('all') === 'true';
    const currentUser = wantsAll ? await getCurrentUser() : null;
    const includeAll = Boolean(wantsAll && currentUser?.role === 'ADMIN');

    const result = await getPublicMembersDirectory({
      search,
      sector,
      sort,
      page,
      limit,
      includeAll,
    });

    return NextResponse.json(result, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch members' }, { status: 500 });
  }
}
