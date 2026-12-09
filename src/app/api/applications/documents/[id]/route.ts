import { get } from '@vercel/blob';
import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import {
  getPrivateBlobToken,
  isMembershipDocumentBlobUrl,
} from '@/backend/services/privateBlobStorage';
import { getApplicationAccessDenial } from '@/backend/services/applicationAccess';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const roleDenial = getApplicationAccessDenial(user);
    if (roleDenial) {
      return NextResponse.json({ error: roleDenial.error }, { status: roleDenial.status });
    }

    const { id } = await params;
    const document = await prisma.membershipDocument.findUnique({
      where: { id },
      include: { application: { select: { email: true } } },
    });
    if (!document || !isMembershipDocumentBlobUrl(document.fileUrl)) {
      return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
    }

    const ownershipDenial = getApplicationAccessDenial(user, document.application.email);
    if (ownershipDenial) {
      return NextResponse.json(
        { error: ownershipDenial.error },
        { status: ownershipDenial.status }
      );
    }

    const token = getPrivateBlobToken();
    if (!token) {
      return NextResponse.json({ error: 'Private membership document storage is not configured.' }, { status: 503 });
    }
    const blob = await get(document.fileUrl, { access: 'private', token });
    if (!blob || blob.statusCode !== 200) {
      return NextResponse.json({ error: 'Document is unavailable.' }, { status: 404 });
    }

    return new NextResponse(blob.stream, {
      headers: {
        'Content-Type': blob.blob.contentType,
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(document.fileName)}`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    console.error('[MEMBERSHIP DOCUMENT] Download failed:', error);
    return NextResponse.json({ error: 'Unable to retrieve this document.' }, { status: 500 });
  }
}
