import { NextResponse } from 'next/server';
import { put, del } from '@vercel/blob';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const MAX_SIZE = 5 * 1024 * 1024;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const publicRequest = searchParams.get('public') === 'true';
    const key = searchParams.get('key');
    if (publicRequest) {
      const assets = await prisma.mediaAsset.findMany({
        where: {
          isRemoved: false,
          ...(key ? { key } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: key ? 1 : 100,
      });
      return NextResponse.json({ assets });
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
    if (!token) {
      return NextResponse.json(
        { error: 'Image storage is not configured.' },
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

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Only JPG, JPEG, PNG, and WebP files are permitted.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: 'Image size exceeds the 5 MB limit.' },
        { status: 400 }
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
    const pathname = `hia-cms/${key}/${Date.now()}-${safeName}`;
    const uploaded = await put(pathname, file, {
      access: 'public',
      token,
      addRandomSuffix: false,
    });

    const asset = await prisma.mediaAsset.create({
      data: {
        key,
        url: uploaded.url,
        pathname: uploaded.pathname,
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
    return NextResponse.json({ error: 'Failed to upload image.' }, { status: 500 });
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

    await del(asset.url);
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
