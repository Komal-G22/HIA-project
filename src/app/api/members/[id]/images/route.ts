import { NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { createHash } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

const ALLOWED_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);
const MAX_SIZE = 5 * 1024 * 1024;

function hasValidSignature(bytes: Uint8Array, type: string): boolean {
  if (type === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === 'image/png') {
    return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte);
  }
  if (type === 'image/webp') {
    return (
      String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
      String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
    );
  }
  return false;
}

/**
 * Uploads a company logo or gallery image. Only the company's own members and
 * admins may upload. Uses Vercel Blob when configured; during local development
 * without Blob, files are saved under public/uploads instead.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });

  const { id } = await params;
  const isOwner = user.role === 'MEMBER' && Boolean(user.companyId) && user.companyId === id;
  if (!isOwner && user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'You can only upload images for your own company.' }, { status: 403 });
  }
  const company = await prisma.company.findUnique({ where: { id }, select: { id: true, status: true } });
  if (!company) return NextResponse.json({ error: 'Company not found.' }, { status: 404 });
  if (isOwner && company.status !== 'ACTIVE') {
    return NextResponse.json({ error: 'Only active member companies can upload profile images.' }, { status: 403 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  const kind = form?.get('kind') === 'logo' ? 'logo' : 'gallery';
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Choose an image to upload.' }, { status: 400 });
  }
  const extension = ALLOWED_TYPES.get(file.type);
  if (!extension) {
    return NextResponse.json({ error: 'Only JPG, PNG and WebP images are allowed.' }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: 'Images must be 5 MB or smaller.' }, { status: 400 });
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasValidSignature(bytes, file.type)) {
    return NextResponse.json({ error: 'The file is not a valid image.' }, { status: 400 });
  }

  const digest = createHash('sha256').update(bytes).digest('hex');
  const key = `company:${id}:${kind}`;
  const fileName = `${digest}.${extension}`;
  let url: string;
  let pathname: string;
  const usesBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
  const blobPath = `hia-companies/${id}/${kind}/${fileName}`;
  const localPath = `/uploads/companies/${id}/${kind}/${fileName}`;
  const existingAsset = await prisma.mediaAsset.findFirst({
    where: { key, pathname: usesBlob ? blobPath : localPath },
  });
  if (existingAsset) {
    const asset = existingAsset.isRemoved
      ? await prisma.mediaAsset.update({ where: { id: existingAsset.id }, data: { isRemoved: false } })
      : existingAsset;
    return NextResponse.json({ success: true, url: asset.url, reused: true });
  }

  if (usesBlob) {
    const uploaded = await put(blobPath, file, { access: 'public', addRandomSuffix: false });
    url = uploaded.url;
    pathname = uploaded.pathname;
  } else if (process.env.NODE_ENV === 'development') {
    const folder = path.join(process.cwd(), 'public', 'uploads', 'companies', id, kind);
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, fileName), bytes);
    url = localPath;
    pathname = url;
  } else {
    return NextResponse.json({ error: 'Image storage is not configured.' }, { status: 503 });
  }

  await prisma.mediaAsset.create({
    data: {
      key,
      url,
      pathname,
      originalName: file.name.slice(0, 200),
      mimeType: file.type,
      size: file.size,
      uploadedBy: user.email,
    },
  });

  return NextResponse.json({ success: true, url });
  } catch (error) {
    console.error('[COMPANY IMAGE UPLOAD] Failed:', error);
    return NextResponse.json({ error: 'Image upload failed. Please try again.' }, { status: 500 });
  }
}
