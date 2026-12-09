import 'server-only';

export function getPrivateBlobToken(): string | null {
  const token = process.env.PRIVATE_BLOB_READ_WRITE_TOKEN?.trim();
  return token || null;
}

export function isMembershipDocumentBlobUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.hostname.endsWith('.private.blob.vercel-storage.com') &&
      url.pathname.startsWith('/hia-membership-documents/')
    );
  } catch {
    return false;
  }
}
