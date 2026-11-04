import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');

    const applications = await prisma.membershipApplication.findMany({
      where: status && status !== 'ALL' ? { status } : undefined,
      include: {
        documents: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ applications });
  } catch (error: any) {
    console.error('Error fetching applications:', error);
    return NextResponse.json({ error: 'Failed to fetch applications' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      companyName,
      companyAddress,
      industryType,
      registrationDetails,
      representativeName,
      representativeDesignation,
      email,
      phone,
      businessDescription,
      documents = [],
    } = body;

    if (
      !companyName ||
      !companyAddress ||
      !industryType ||
      !representativeName ||
      !email ||
      !phone
    ) {
      return NextResponse.json(
        { error: 'Please provide all required company and representative details' },
        { status: 400 }
      );
    }

    // Generate unique reference number: APP-2026-XXXX
    const count = await prisma.membershipApplication.count();
    const referenceNo = `APP-2026-${(1050 + count).toString()}`;

    const application = await prisma.membershipApplication.create({
      data: {
        referenceNo,
        companyName,
        companyAddress,
        industryType,
        registrationDetails: registrationDetails || 'Self-declared',
        representativeName,
        representativeDesignation: representativeDesignation || 'Authorized Representative',
        email: email.toLowerCase().trim(),
        phone,
        businessDescription: businessDescription || '',
        status: 'PENDING_REVIEW',
        documents: {
          create: documents.map((doc: any) => ({
            docType: doc.docType || 'OTHER',
            fileName: doc.fileName || 'document.pdf',
            fileUrl: doc.fileUrl || '/uploads/sample_doc.pdf',
            fileSize: doc.fileSize || 1024000,
          })),
        },
      },
      include: {
        documents: true,
      },
    });

    // Notify admins
    await prisma.notification.create({
      data: {
        recipientRole: 'ADMIN',
        title: 'New Membership Application Submitted',
        message: `${companyName} (${referenceNo}) has submitted an online membership application.`,
        link: '/admin/applications',
      },
    });

    // Log audit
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
  } catch (error: any) {
    console.error('Error submitting application:', error);
    return NextResponse.json({ error: 'Failed to submit application: ' + error.message }, { status: 500 });
  }
}
