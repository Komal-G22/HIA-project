import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== 'MEMBER' && user.role !== 'ADMIN')) {
      return NextResponse.json(
        { error: 'Member networking is restricted to approved HIA members only.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const tab = searchParams.get('tab') || 'inbox'; // inbox, sent, partners, suppliers

    let data: any = {};

    if (tab === 'inbox' && user.companyId) {
      data.inbox = await prisma.networkingInquiry.findMany({
        where: { recipientCompanyId: user.companyId },
        include: {
          senderCompany: {
            select: { id: true, name: true, membershipNo: true, sector: true, contactEmail: true, logo: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    } else if (tab === 'sent' && user.companyId) {
      data.sent = await prisma.networkingInquiry.findMany({
        where: { senderCompanyId: user.companyId },
        include: {
          recipientCompany: {
            select: { id: true, name: true, membershipNo: true, sector: true, contactEmail: true, logo: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    } else if (tab === 'partners') {
      data.partners = await prisma.company.findMany({
        where: {
          status: 'ACTIVE',
          id: user.companyId ? { not: user.companyId } : undefined,
        },
        select: {
          id: true,
          name: true,
          membershipNo: true,
          sector: true,
          productsServices: true,
          address: true,
          contactEmail: true,
          contactPhone: true,
          logo: true,
        },
        orderBy: { name: 'asc' },
      });
    } else if (tab === 'suppliers') {
      data.suppliers = await prisma.supplier.findMany({
        orderBy: { name: 'asc' },
      });
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch networking data' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== 'MEMBER' && user.role !== 'ADMIN')) {
      return NextResponse.json(
        { error: 'Member networking is restricted to approved HIA members only.' },
        { status: 403 }
      );
    }

    if (!user.companyId && user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'No member company profile linked.' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { recipientCompanyId, subject, message, attachmentUrl, senderCompanyIdOverride } = body;

    const senderCompanyId = user.role === 'ADMIN' && senderCompanyIdOverride ? senderCompanyIdOverride : user.companyId;

    if (!recipientCompanyId || !subject || !message) {
      return NextResponse.json(
        { error: 'Recipient company, subject, and message are required.' },
        { status: 400 }
      );
    }

    if (recipientCompanyId === senderCompanyId) {
      return NextResponse.json(
        { error: 'Cannot send a B2B inquiry to your own company.' },
        { status: 400 }
      );
    }

    const recipientCompany = await prisma.company.findFirst({
      where: { id: recipientCompanyId, status: 'ACTIVE' },
      select: { id: true },
    });
    if (!recipientCompany) {
      return NextResponse.json(
        { error: 'Recipient member company was not found.' },
        { status: 404 }
      );
    }

    const inquiry = await prisma.networkingInquiry.create({
      data: {
        senderCompanyId: senderCompanyId!,
        recipientCompanyId,
        subject,
        message,
        attachmentUrl: attachmentUrl || null,
        status: 'SENT',
      },
      include: {
        senderCompany: true,
        recipientCompany: true,
      },
    });

    // Notify only users belonging to the recipient company
    const recipientUsers = await prisma.user.findMany({
      where: { companyId: recipientCompanyId },
      select: { id: true },
    });
    if (recipientUsers.length > 0) {
      await prisma.notification.createMany({
        data: recipientUsers.map((recipient) => ({
          userId: recipient.id,
          title: `New B2B Inquiry from ${inquiry.senderCompany.name}`,
          message: `Subject: ${subject}`,
          link: '/member/networking?tab=inbox',
        })),
      });
    }

    return NextResponse.json({
      success: true,
      message: `Business inquiry sent successfully to ${inquiry.recipientCompany.name}!`,
      inquiry,
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to send inquiry: ' + error.message }, { status: 500 });
  }
}
