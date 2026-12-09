import { get, head } from '@vercel/blob';
import { NextResponse } from 'next/server';
import prisma, { isMissingColumnError } from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import {
  getPrivateBlobToken,
  isMembershipDocumentBlobUrl,
} from '@/backend/services/privateBlobStorage';
import { getAdminAccessDenial } from '@/backend/services/applicationAccess';
import {
  isRecord,
  normalizeEmail,
  normalizeGSTIN,
  normalizeIndianMobile,
  normalizeRequiredText,
} from '@/lib/shared/validation';

const REQUIRED_DOCUMENT_TYPES = [
  'COMPANY_REGISTRATION',
  'GST_CERTIFICATE',
  'REP_ID_PROOF',
  'COMPANY_PROFILE',
] as const;
const ALLOWED_DOCUMENT_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);
const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024;
const ALLOWED_INDUSTRIES = new Set([
  'Manufacturing & Heavy Machinery',
  'Engineering & Fabrication',
  'Automotive & Auto Components',
  'Food & Beverage',
  'Logistics & Supply Chain',
  'IT, Telecom & Digital',
  'Chemicals & Packaging',
]);

type ValidatedDocument = {
  docType: (typeof REQUIRED_DOCUMENT_TYPES)[number];
  fileName: string;
  fileUrl: string;
  fileSize: number;
};

function hasValidDocumentSignature(type: string, bytes: Uint8Array): boolean {
  if (type === 'application/pdf') {
    return bytes.length >= 5 && String.fromCharCode(...bytes.slice(0, 5)) === '%PDF-';
  }
  if (type === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (type === 'image/png') {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return signature.every((byte, index) => bytes[index] === byte);
  }
  return false;
}

async function validateDocuments(value: unknown): Promise<ValidatedDocument[] | null> {
  const token = getPrivateBlobToken();
  if (!token || !Array.isArray(value) || value.length !== REQUIRED_DOCUMENT_TYPES.length) {
    return null;
  }

  const seen = new Set<string>();
  const documents: ValidatedDocument[] = [];
  for (const item of value) {
    if (!isRecord(item) || typeof item.docType !== 'string') return null;
    if (
      !REQUIRED_DOCUMENT_TYPES.includes(item.docType as (typeof REQUIRED_DOCUMENT_TYPES)[number]) ||
      seen.has(item.docType) ||
      !isMembershipDocumentBlobUrl(item.fileUrl)
    ) {
      return null;
    }

    const fileName = normalizeRequiredText(item.fileName, 1, 180);
    if (!fileName || /[\\/:]/.test(fileName)) return null;

    const metadata = await head(item.fileUrl, { token });
    if (
      metadata.size < 1 ||
      metadata.size > MAX_DOCUMENT_SIZE ||
      !ALLOWED_DOCUMENT_TYPES.has(metadata.contentType)
    ) {
      return null;
    }

    const file = await get(item.fileUrl, { access: 'private', token });
    if (!file || file.statusCode !== 200) return null;
    const bytes = new Uint8Array(await new Response(file.stream).arrayBuffer());
    if (
      bytes.length !== metadata.size ||
      !hasValidDocumentSignature(metadata.contentType, bytes)
    ) {
      return null;
    }

    seen.add(item.docType);
    documents.push({
      docType: item.docType as ValidatedDocument['docType'],
      fileName,
      fileUrl: item.fileUrl,
      fileSize: metadata.size,
    });
  }

  return REQUIRED_DOCUMENT_TYPES.every((type) => seen.has(type))
    ? documents
    : null;
}

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    const accessDenial = getAdminAccessDenial(user);
    if (accessDenial) {
      return NextResponse.json(
        { error: accessDenial.error },
        { status: accessDenial.status }
      );
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    let applications;
    try {
      applications = await prisma.membershipApplication.findMany({
        where: status && status !== 'ALL' ? { status } : undefined,
        include: {
          documents: {
            select: { id: true, docType: true, fileName: true, fileSize: true, uploadedAt: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (lookupError: unknown) {
      if (!isMissingColumnError(lookupError)) {
        throw lookupError;
      }
      applications = await prisma.membershipApplication.findMany({
        where: status && status !== 'ALL' ? { status } : undefined,
        select: {
          id: true,
          referenceNo: true,
          companyName: true,
          companyAddress: true,
          industryType: true,
          registrationDetails: true,
          representativeName: true,
          representativeDesignation: true,
          email: true,
          phone: true,
          businessDescription: true,
          status: true,
          adminRemarks: true,
          paymentLink: true,
          paymentStatus: true,
          membershipFee: true,
          companyId: true,
          createdAt: true,
          updatedAt: true,
          documents: {
            select: { id: true, docType: true, fileName: true, fileSize: true, uploadedAt: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }
    return NextResponse.json({ applications });
  } catch (error) {
    console.error('[APPLICATIONS] Failed to fetch applications:', error);
    return NextResponse.json({ error: 'Failed to fetch applications' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Please provide valid application details.' }, { status: 400 });
    }

    const companyName = normalizeRequiredText(body.companyName, 2, 200);
    const companyAddress = normalizeRequiredText(body.companyAddress, 10, 1000);
    const representativeName = normalizeRequiredText(body.representativeName, 2, 120);
    const representativeDesignation = normalizeRequiredText(body.representativeDesignation, 2, 120);
    const industryType =
      typeof body.industryType === 'string' ? body.industryType.trim() : '';
    const email = normalizeEmail(body.email);
    const phone = normalizeIndianMobile(body.phone);
    const gstin =
      body.gstin === undefined || body.gstin === ''
        ? null
        : normalizeGSTIN(body.gstin);
    const registrationDetails =
      body.registrationDetails === undefined || body.registrationDetails === ''
        ? 'Self-declared'
        : normalizeRequiredText(body.registrationDetails, 1, 200);
    const businessDescription =
      body.businessDescription === undefined || body.businessDescription === ''
        ? ''
        : normalizeRequiredText(body.businessDescription, 1, 5000);

    if (
      !companyName ||
      !companyAddress ||
      !representativeName ||
      !representativeDesignation ||
      !email ||
      !phone ||
      (body.gstin !== undefined && body.gstin !== '' && !gstin) ||
      !registrationDetails ||
      businessDescription === null ||
      !ALLOWED_INDUSTRIES.has(industryType)
    ) {
      return NextResponse.json(
        { error: 'Enter valid company, representative, email, mobile, and registration details.' },
        { status: 400 }
      );
    }
    if (body.termsAccepted !== true) {
      return NextResponse.json({ error: 'Please accept the membership terms before submitting.' }, { status: 400 });
    }

    const privateToken = getPrivateBlobToken();
    if (!privateToken) {
      return NextResponse.json(
        { error: 'Private membership document storage is not configured.' },
        { status: 503 }
      );
    }
    const documents = await validateDocuments(body.documents);
    if (!documents) {
      return NextResponse.json(
        { error: 'Upload one valid file for each required document using private HIA document storage.' },
        { status: 400 }
      );
    }

    const count = await prisma.membershipApplication.count();
    const referenceNo = `APP-2026-${(1050 + count).toString()}`;
    const application = await prisma.membershipApplication.create({
      data: {
        referenceNo,
        companyName,
        companyAddress,
        industryType,
        registrationDetails,
        gstin,
        representativeName,
        representativeDesignation,
        email,
        phone,
        businessDescription,
        status: 'PENDING_REVIEW',
        documents: {
          create: documents,
        },
      },
      include: {
        documents: {
          select: { id: true, docType: true, fileName: true, fileSize: true, uploadedAt: true },
        },
      },
    });

    await prisma.notification.create({
      data: {
        recipientRole: 'ADMIN',
        title: 'New Membership Application Submitted',
        message: `${companyName} (${referenceNo}) has submitted an online membership application.`,
        link: '/admin/applications',
      },
    });
    await prisma.auditLog.create({
      data: {
        action: 'MEMBERSHIP_APPLICATION_SUBMITTED',
        performedBy: email,
        details: `Application ${referenceNo} submitted by ${companyName}`,
      },
    });

    return NextResponse.json({
      success: true,
      referenceNo,
      application,
      message: 'Membership application submitted successfully. Please track your application using your reference number.',
    });
  } catch (error) {
    console.error('[APPLICATIONS] Failed to submit application:', error);
    return NextResponse.json({ error: 'Failed to submit application.' }, { status: 500 });
  }
}
