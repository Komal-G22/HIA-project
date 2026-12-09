import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import {
  isRecord,
  normalizeEmail,
  normalizeIndianMobile,
  normalizeRequiredText,
} from '@/lib/shared/validation';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized. Admin access required.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const status = searchParams.get('status');

    const inquiries = await prisma.contactInquiry.findMany({
      where: {
        AND: [
          category && category !== 'ALL' ? { category } : {},
          status && status !== 'ALL' ? { status } : {},
        ],
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ inquiries });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch inquiries' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Please provide valid inquiry details.' }, { status: 400 });
    }

    const fullName = normalizeRequiredText(body.fullName, 2, 120);
    const companyName = body.companyName === undefined || body.companyName === ''
      ? null
      : normalizeRequiredText(body.companyName, 1, 200);
    const email = normalizeEmail(body.email);
    const phone = normalizeIndianMobile(body.phone);
    const category = normalizeRequiredText(body.category, 1, 80);
    const subject = normalizeRequiredText(body.subject, 3, 200);
    const message = normalizeRequiredText(body.message, 10, 5000);
    const userType =
      body.userType === undefined ? 'Non-member' : body.userType;
    const allowedCategories = [
      'General Inquiry',
      'Membership Inquiry',
      'Events & Programs',
      'Business Support',
      'Grievance / Support',
    ];

    if (!fullName || !email || !phone || !category || !subject || !message) {
      return NextResponse.json(
        { error: 'Please provide a valid name, email, 10-digit mobile number, subject, and message.' },
        { status: 400 }
      );
    }
    if (companyName === null && body.companyName !== undefined && body.companyName !== '') {
      return NextResponse.json({ error: 'Enter a valid company name.' }, { status: 400 });
    }
    if (!allowedCategories.includes(category)) {
      return NextResponse.json({ error: 'Select a valid inquiry category.' }, { status: 400 });
    }
    if (
      typeof userType !== 'string' ||
      !['HIA Member', 'Non-member', 'Business Organisation'].includes(userType)
    ) {
      return NextResponse.json({ error: 'Select a valid user type.' }, { status: 400 });
    }
    const attachmentUrl =
      body.attachmentUrl === undefined || body.attachmentUrl === null || body.attachmentUrl === ''
        ? null
        : typeof body.attachmentUrl === 'string' &&
            body.attachmentUrl.length <= 2048 &&
            body.attachmentUrl.startsWith('/uploads/inquiries/')
          ? body.attachmentUrl
          : null;
    if (body.attachmentUrl && !attachmentUrl) {
      return NextResponse.json({ error: 'Invalid inquiry attachment.' }, { status: 400 });
    }

    const count = await prisma.contactInquiry.count();
    const inquiryNo = `INQ-2026-${(500 + count + 1).toString()}`;

    const inquiry = await prisma.contactInquiry.create({
      data: {
        inquiryNo,
        fullName,
        companyName: companyName || 'N/A',
        userType,
        email,
        phone,
        category,
        subject,
        message,
        attachmentUrl,
        status: 'NEW',
      },
    });

    // Notify admins
    await prisma.notification.create({
      data: {
        recipientRole: 'ADMIN',
        title: `New Inquiry (${inquiryNo}): ${category}`,
        message: `From ${fullName} (${companyName || 'Visitor'}): ${subject}`,
        link: '/admin/inquiries',
      },
    });

    return NextResponse.json({
      success: true,
      inquiryNo,
      message: `Your inquiry has been submitted successfully with reference number ${inquiryNo}. The HIA Secretariat will contact you shortly.`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to submit inquiry: ' + error.message }, { status: 500 });
  }
}
