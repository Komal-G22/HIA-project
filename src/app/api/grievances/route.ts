import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== 'MEMBER' && user.role !== 'ADMIN')) {
      return NextResponse.json(
        { error: 'Member grievance access is restricted to approved members and administrators.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');

    let whereClause: any = {};

    if (user.role === 'MEMBER') {
      whereClause.companyId = user.companyId;
    }

    if (status && status !== 'ALL') {
      whereClause.status = status;
    }

    const grievances = await prisma.grievance.findMany({
      where: whereClause,
      include: {
        company: {
          select: { id: true, name: true, membershipNo: true },
        },
        user: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ grievances });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to fetch grievances' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== 'MEMBER' && user.role !== 'ADMIN')) {
      return NextResponse.json(
        { error: 'Only approved HIA member representatives can file grievances.' },
        { status: 403 }
      );
    }

    if (!user.companyId && user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'No member company linked with your profile.' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { category, subject, description, attachmentUrl, companyIdOverride } = body;

    const targetCompanyId = user.role === 'ADMIN' && companyIdOverride ? companyIdOverride : user.companyId;

    if (!category || !subject || !description) {
      return NextResponse.json(
        { error: 'Category, subject, and description are required.' },
        { status: 400 }
      );
    }

    // Generate unique reference number: GRV-2026-XXXX
    const count = await prisma.grievance.count();
    const referenceNo = `GRV-2026-${(1020 + count).toString()}`;

    const grievance = await prisma.grievance.create({
      data: {
        referenceNo,
        companyId: targetCompanyId!,
        submittedByUserId: user.id,
        category,
        subject,
        description,
        attachmentUrl: attachmentUrl || null,
        status: 'SUBMITTED',
      },
      include: {
        company: true,
      },
    });

    // Notify Admins
    await prisma.notification.create({
      data: {
        recipientRole: 'ADMIN',
        title: `New Grievance Lodged: ${referenceNo}`,
        message: `${grievance.company.name} submitted an industrial grievance regarding ${category}.`,
        link: '/admin/grievances',
      },
    });

    return NextResponse.json({
      success: true,
      referenceNo,
      grievance,
      message: `Industrial grievance filed successfully with Reference No. ${referenceNo}.`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to submit grievance: ' + error.message }, { status: 500 });
  }
}
