import { NextResponse } from 'next/server';
import { del, put } from '@vercel/blob';
import prisma, { isMissingColumnError } from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { isRecord, normalizeIndianMobile, normalizeRequiredText } from '@/lib/shared/validation';

const ALLOWED_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);
const MAX_SIZE = 5 * 1024 * 1024;

function validateImageContent(bytes: Uint8Array, declaredType: string): boolean {
  if (!ALLOWED_TYPES.has(declaredType)) return false;

  if (declaredType === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (declaredType === 'image/png') {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return signature.every((byte, index) => bytes[index] === byte);
  }

  if (declaredType === 'image/webp') {
    const riff = String.fromCharCode(...bytes.slice(0, 4));
    const webp = String.fromCharCode(...bytes.slice(8, 12));
    return riff === 'RIFF' && webp === 'WEBP';
  }

  return false;
}

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let user;
  try {
    user = await prisma.user.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        profileImageUrl: true,
        profileImageAssetId: true,
        companyId: true,
        company: {
          select: {
            id: true,
            name: true,
            membershipNo: true,
            sector: true,
            status: true,
            address: true,
            validUntil: true,
          },
        },
      },
    });
  } catch (lookupError: unknown) {
    if (!isMissingColumnError(lookupError)) {
      throw lookupError;
    }
    const baseUser = await prisma.user.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        companyId: true,
        company: {
          select: {
            id: true,
            name: true,
            membershipNo: true,
            sector: true,
            status: true,
            address: true,
            validUntil: true,
          },
        },
      },
    });
    user = baseUser
      ? { ...baseUser, profileImageUrl: null, profileImageAssetId: null }
      : null;
  }

  if (!user) {
    return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, profile: user });
}

export async function PATCH(req: Request) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body: unknown = await req.json().catch(() => null);
  if (!isRecord(body)) {
    return NextResponse.json({ error: 'Please provide valid profile details.' }, { status: 400 });
  }
  const updateData: { name?: string; phone?: string | null } = {};

  if (body.name !== undefined) {
    const name = normalizeRequiredText(body.name, 2, 120);
    if (!name) return NextResponse.json({ error: 'Enter a valid full name.' }, { status: 400 });
    updateData.name = name;
  }

  if (body.phone !== undefined) {
    if (body.phone === null || body.phone === '') {
      updateData.phone = null;
    } else {
      const phone = normalizeIndianMobile(body.phone);
      if (!phone) {
        return NextResponse.json(
          { error: 'Enter a valid 10-digit Indian mobile number.' },
          { status: 400 }
        );
      }
      updateData.phone = phone;
    }
    if (body.phone !== null && typeof body.phone !== 'string') {
      return NextResponse.json({ error: 'Invalid phone number.' }, { status: 400 });
    }
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: 'No permitted profile fields supplied.' }, { status: 400 });
  }

  const profile = await prisma.user.update({
    where: { id: session.id },
    data: updateData,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      phone: true,
      profileImageUrl: true,
      profileImageAssetId: true,
    },
  });

  return NextResponse.json({ success: true, profile });
}

export async function POST(req: Request) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: 'Image storage is not configured.' }, { status: 503 });
  }

  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'A valid image file is required.' }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: 'Only JPG, JPEG, PNG, and WebP profile images are permitted.' },
      { status: 400 }
    );
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: 'Profile image exceeds the 5 MB limit.' }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!validateImageContent(bytes, file.type)) {
    return NextResponse.json({ error: 'The uploaded file is not a valid supported image.' }, { status: 400 });
  }

  const extension = ALLOWED_TYPES.get(file.type)!;
  const pathname = `hia-profile/${session.role.toLowerCase()}/${session.id}/${Date.now()}.${extension}`;
  const uploaded = await put(pathname, file, {
    access: 'public',
    addRandomSuffix: false,
  });

  const oldUser = await prisma.user.findUnique({
    where: { id: session.id },
    select: { profileImageUrl: true, profileImageAssetId: true },
  });

  const asset = await prisma.mediaAsset.create({
    data: {
      key: `profile:${session.id}`,
      url: uploaded.url,
      pathname: uploaded.pathname,
      originalName: file.name,
      mimeType: file.type,
      size: file.size,
      altText: `${session.name} profile picture`,
      uploadedBy: session.email,
    },
  });

  await prisma.user.update({
    where: { id: session.id },
    data: {
      profileImageUrl: uploaded.url,
      profileImageAssetId: asset.id,
    },
  });

  if (oldUser?.profileImageUrl) {
    try {
      await del(oldUser.profileImageUrl);
    } catch (error) {
      console.warn('[PROFILE] Failed to delete replaced Blob:', error);
    }
  }
  if (oldUser?.profileImageAssetId) {
    await prisma.mediaAsset.updateMany({
      where: { id: oldUser.profileImageAssetId, isRemoved: false },
      data: { isRemoved: true },
    });
  }

  return NextResponse.json({
    success: true,
    profileImageUrl: uploaded.url,
    asset,
  });
}

export async function DELETE() {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { profileImageUrl: true, profileImageAssetId: true },
  });

  await prisma.user.update({
    where: { id: session.id },
    data: {
      profileImageUrl: null,
      profileImageAssetId: null,
    },
  });

  if (user?.profileImageUrl) {
    try {
      await del(user.profileImageUrl);
    } catch (error) {
      console.warn('[PROFILE] Failed to delete Blob:', error);
    }
  }

  if (user?.profileImageAssetId) {
    await prisma.mediaAsset.update({
      where: { id: user.profileImageAssetId },
      data: { isRemoved: true },
    });
  }

  return NextResponse.json({ success: true });
}
