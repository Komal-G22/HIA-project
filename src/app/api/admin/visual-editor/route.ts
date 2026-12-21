import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/backend/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Admin access required.' },
      { status: 403, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  return NextResponse.json(
    { enabled: true },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
