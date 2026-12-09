import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import {
  checkDistributedRateLimit,
  getTrustedClientIp,
} from '@/backend/services/rateLimiter';
import { getPrivateBlobToken } from '@/backend/services/privateBlobStorage';
import { isRecord, normalizeEmail } from '@/lib/shared/validation';

const DOCUMENT_TYPES = new Set([
  'COMPANY_REGISTRATION',
  'GST_CERTIFICATE',
  'REP_ID_PROOF',
  'COMPANY_PROFILE',
]);
const DOCUMENT_CONTENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function getConfiguredSiteOrigin(): string | null {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configuredUrl) return null;
  try {
    const url = new URL(configuredUrl);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.origin
      : null;
  } catch {
    return null;
  }
}

function getHandleUploadBody(value: unknown): HandleUploadBody | null {
  if (!isRecord(value) || !isRecord(value.payload)) return null;
  const { type, payload } = value;
  const pathname = payload.pathname;
  const multipart = payload.multipart;
  const clientPayload = payload.clientPayload;
  const validPathname = typeof pathname === 'string' ? pathname : null;
  const validMultipart = typeof multipart === 'boolean' ? multipart : null;
  let validClientPayload: string | null | undefined;
  if (typeof clientPayload === 'string') validClientPayload = clientPayload;
  else if (clientPayload === null) validClientPayload = null;

  if (type === 'blob.generate-client-token') {
    if (
      validPathname === null ||
      validMultipart === null ||
      validClientPayload === undefined
    ) return null;
    return {
      type,
      payload: {
        pathname: validPathname,
        multipart: validMultipart,
        clientPayload: validClientPayload,
      },
    };
  }

  if (type !== 'blob.upload-completed' || !isRecord(payload.blob)) return null;
  const blob = payload.blob;
  const url = blob.url;
  const downloadUrl = blob.downloadUrl;
  const blobPathname = blob.pathname;
  const contentType = blob.contentType;
  const contentDisposition = blob.contentDisposition;
  const etag = blob.etag;
  const tokenPayload = payload.tokenPayload;
  if (
    typeof url !== 'string' ||
    typeof downloadUrl !== 'string' ||
    typeof blobPathname !== 'string' ||
    typeof contentType !== 'string' ||
    typeof contentDisposition !== 'string' ||
    typeof etag !== 'string'
  ) {
    return null;
  }
  let normalizedTokenPayload: string | null | undefined;
  if (typeof tokenPayload === 'string') normalizedTokenPayload = tokenPayload;
  else if (tokenPayload === null) normalizedTokenPayload = null;
  else if (tokenPayload !== undefined) return null;

  return {
    type,
    payload: {
      blob: {
        url,
        downloadUrl,
        pathname: blobPathname,
        contentType,
        contentDisposition,
        etag,
      },
      tokenPayload: normalizedTokenPayload,
    },
  };
}

export async function POST(request: Request) {
  const token = getPrivateBlobToken();
  if (!token) {
    return NextResponse.json(
      { error: 'Private membership document storage is not configured.' },
      { status: 503 }
    );
  }

  const origin = request.headers.get('origin');
  const siteOrigin = getConfiguredSiteOrigin();
  if (!siteOrigin) {
    return NextResponse.json(
      { error: 'Private document upload origin is not configured.' },
      { status: 503 }
    );
  }
  if (!origin || origin !== siteOrigin) {
    return NextResponse.json({ error: 'Invalid upload origin.' }, { status: 403 });
  }

  const ip = getTrustedClientIp(request);
  const rate = await checkDistributedRateLimit(ip, 'membership-document-upload');
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many document uploads. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfter ?? 60) } }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const uploadBody = getHandleUploadBody(body);
  if (!uploadBody) {
    return NextResponse.json({ error: 'Invalid document upload request.' }, { status: 400 });
  }

  try {
    const result = await handleUpload({
      body: uploadBody,
      request,
      token,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        let payload: unknown;
        try {
          payload = clientPayload ? JSON.parse(clientPayload) : null;
        } catch {
          throw new Error('Invalid upload metadata.');
        }
        if (
          !isRecord(payload) ||
          !DOCUMENT_TYPES.has(String(payload.docType)) ||
          !normalizeEmail(payload.email) ||
          !/^hia-membership-documents\/[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,180}$/i.test(pathname)
        ) {
          throw new Error('Invalid membership document upload.');
        }

        return {
          allowedContentTypes: DOCUMENT_CONTENT_TYPES,
          maximumSizeInBytes: MAX_FILE_SIZE,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({
            email: normalizeEmail(payload.email),
            docType: payload.docType,
          }),
        };
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown upload error.';
    const safeMessage = token ? message.split(token).join('[redacted]') : message;
    console.error('[MEMBERSHIP DOCUMENT UPLOAD] Failed:', safeMessage);
    return NextResponse.json({ error: 'Unable to authorize this document upload.' }, { status: 400 });
  }
}
