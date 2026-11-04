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
    const body = await req.json();
    const {
      fullName,
      companyName,
      userType,
      email,
      phone,
      category,
      subject,
      message,
      attachmentUrl,
    } = body;

    if (!fullName || !email || !phone || !category || !subject || !message) {
      return NextResponse.json(
        { error: 'Please fill in all mandatory fields.' },
        { status: 400 }
      );
    }

    const count = await prisma.contactInquiry.count();
    const inquiryNo = `INQ-2026-${(500 + count + 1).toString()}`;

    const inquiry = await prisma.contactInquiry.create({
      data: {
        inquiryNo,
        fullName: fullName.trim(),
        companyName: companyName?.trim() || 'N/A',
        userType: userType || 'Non-member',
        email: email.toLowerCase().trim(),
        phone: phone.trim(),
        category,
        subject: subject.trim(),
        message: message.trim(),
        attachmentUrl: attachmentUrl || null,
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
