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
  ['application/pdf', 'pdf'],
  ['application/msword', 'doc'],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'docx'],
]);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_DOCUMENT_SIZE = 20 * 1024 * 1024;

function hasValidSignature(bytes: Uint8Array, type: string): boolean {
  if (type === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === 'image/png') return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte);
  if (type === 'image/webp') return String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
  if (type === 'application/pdf') return String.fromCharCode(...bytes.slice(0, 5)) === '%PDF-';
  if (type === 'application/msword') return [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1].every((byte, index) => bytes[index] === byte);
  if (type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  return false;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const publicRequest = searchParams.get('public') === 'true';
    const key = searchParams.get('key');
    if (publicRequest) {
      // The public media endpoint exists for the shared website logo only.
      // Exposing arbitrary keys here would reveal URLs for draft CMS uploads.
      if (key !== 'logo') {
        return NextResponse.json({ assets: [] }, { headers: { 'Cache-Control': 'no-store' } });
      }
      const [logoAssets, publishedContent] = await Promise.all([
        prisma.mediaAsset.findMany({
          where: { isRemoved: false, key },
          orderBy: { createdAt: 'desc' },
          take: 100,
        }),
        prisma.siteContent.findMany({
          where: { isPublished: true },
          select: { value: true },
        }),
      ]);
      const publishedValues = publishedContent.map((content: { value: string }) => {
        try { return JSON.parse(content.value); } catch { return content.value; }
      });
      const isReferenced = (value: unknown, url: string): boolean => {
        if (value === url) return true;
        if (Array.isArray(value)) return value.some((item) => isReferenced(item, url));
        if (value && typeof value === 'object') return Object.values(value).some((item) => isReferenced(item, url));
        return false;
      };
      const assets = logoAssets.filter((asset: { url: string }) =>
        publishedValues.some((value: unknown) => isReferenced(value, asset.url))
      ).slice(0, 1);
      return NextResponse.json({ assets }, { headers: { 'Cache-Control': 'no-store' } });
    }

    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const assets = await prisma.mediaAsset.findMany({
      where: {
        isRemoved: false,
        ...(key ? { key } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({ assets });
  } catch (error) {
    console.error('[MEDIA] Failed to list assets:', error);
    return NextResponse.json({ error: 'Failed to list media assets' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    if (!token && process.env.NODE_ENV !== 'development') {
      return NextResponse.json(
        { error: 'File storage is not configured.' },
        { status: 503 }
      );
    }

    const form = await req.formData();
    const file = form.get('file');
    const key = String(form.get('key') || 'cms');
    const altText = String(form.get('altText') || '');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'A valid image file is required.' }, { status: 400 });
    }

    const extension = ALLOWED_TYPES.get(file.type);
    if (!extension) {
      return NextResponse.json(
        { error: 'Choose a JPG, PNG, WebP, PDF or Word document.' },
        { status: 400 }
      );
    }

    const maxSize = file.type.startsWith('image/') ? MAX_IMAGE_SIZE : MAX_DOCUMENT_SIZE;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: file.type.startsWith('image/') ? 'Image size exceeds the 5 MB limit.' : 'Document size exceeds the 20 MB limit.' },
        { status: 400 }
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!hasValidSignature(bytes, file.type)) {
      return NextResponse.json({ error: 'The file content does not match a supported image or document.' }, { status: 400 });
    }

    const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80) || 'cms';
    const digest = createHash('sha256').update(bytes).digest('hex');
    const fileName = `${digest}.${extension}`;
    let url: string;
    let pathname: string;
    const blobPath = `hia-cms/${safeKey}/${fileName}`;
    const localPath = `/uploads/cms/${safeKey}/${fileName}`;
    const existingAsset = await prisma.mediaAsset.findFirst({
      where: { key, pathname: token ? blobPath : localPath },
    });
    if (existingAsset) {
      const asset = existingAsset.isRemoved
        ? await prisma.mediaAsset.update({ where: { id: existingAsset.id }, data: { isRemoved: false, altText: altText || null } })
        : existingAsset;
      return NextResponse.json({ success: true, asset, reused: true });
    }
    if (token) {
      pathname = blobPath;
      const uploaded = await put(pathname, file, {
        access: 'public',
        token,
        addRandomSuffix: false,
      });
      url = uploaded.url;
      pathname = uploaded.pathname;
    } else {
      const directory = path.join(process.cwd(), 'public', 'uploads', 'cms', safeKey);
      await mkdir(directory, { recursive: true });
      await writeFile(path.join(directory, fileName), bytes);
      url = localPath;
      pathname = localPath;
    }

    const asset = await prisma.mediaAsset.create({
      data: {
        key,
        url,
        pathname,
        originalName: file.name,
        mimeType: file.type,
        size: file.size,
        altText: altText || null,
        uploadedBy: user.email,
      },
    });

    return NextResponse.json({ success: true, asset });
  } catch (error) {
    console.error('[MEDIA] Upload failed:', error);
    return NextResponse.json({ error: 'Failed to upload media file.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Media asset ID is required.' }, { status: 400 });
    }

    const asset = await prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) {
      return NextResponse.json({ error: 'Media asset not found.' }, { status: 404 });
    }

    await prisma.mediaAsset.update({
      where: { id },
      data: { isRemoved: true },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[MEDIA] Delete failed:', error);
    return NextResponse.json({ error: 'Failed to remove image.' }, { status: 500 });
  }
}
