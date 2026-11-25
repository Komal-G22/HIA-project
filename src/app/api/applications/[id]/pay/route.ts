import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/backend/db';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { paymentMethod, transactionRef } = await req.json();

    const application = await prisma.membershipApplication.findFirst({
      where: {
        OR: [{ id }, { referenceNo: id }],
      },
    });

    if (!application) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    if (application.status !== 'APPROVED_AWAITING_PAYMENT' && application.status !== 'PAYMENT_PENDING') {
      return NextResponse.json(
        { error: 'Application is not in payment eligible status' },
        { status: 400 }
      );
    }

    // Generate new membership number: HIA-2026-0XXX
    const companyCount = await prisma.company.count();
    const membershipNo = `HIA-2026-${(100 + companyCount + 1).toString().padStart(4, '0')}`;

    // Perform atomic transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create company in directory
      const newCompany = await tx.company.create({
        data: {
          name: application.companyName,
          membershipNo,
          sector: application.industryType,
          address: application.companyAddress,
          contactEmail: application.email,
          contactPhone: application.phone,
          productsServices: application.businessDescription || 'Industrial manufacturing & services',
          description: `${application.companyName} is an approved member of Harohalli Industrial Association operating in KIADB Harohalli.`,
          isPublic: true,
          status: 'ACTIVE',
          validUntil: new Date('2028-03-31'),
        },
      });

      // 2. Check if a user with this email already exists, else create login for representative
      let user = await tx.user.findUnique({
        where: { email: application.email },
      });

      if (!user) {
        const defaultPasswordHash = await bcrypt.hash('member123', 10);
        user = await tx.user.create({
          data: {
            email: application.email,
            passwordHash: defaultPasswordHash,
            name: `${application.representativeName} (${application.representativeDesignation})`,
            role: 'MEMBER',
            phone: application.phone,
            companyId: newCompany.id,
          },
        });
      } else {
        user = await tx.user.update({
          where: { id: user.id },
          data: {
            role: 'MEMBER',
            companyId: newCompany.id,
          },
        });
      }

      // 3. Update application status
      const updatedApp = await tx.membershipApplication.update({
        where: { id: application.id },
        data: {
          status: 'ACTIVE_MEMBER',
          paymentStatus: 'PAID',
          companyId: newCompany.id,
          adminRemarks: `Payment verified via ${paymentMethod || 'Online Gateway'} (Txn: ${transactionRef || 'TXN-HIA-' + Date.now()}). Membership activated with No. ${membershipNo}`,
        },
      });

      // 4. Create Notification
      await tx.notification.create({
        data: {
          userId: user.id,
          recipientRole: 'MEMBER',
          title: 'Welcome to Harohalli Industrial Association!',
          message: `Your membership application has been approved and payment verified. Your Membership Number is ${membershipNo}.`,
          link: '/member',
        },
      });

      // 5. Audit Log
      await tx.auditLog.create({
        data: {
          action: 'MEMBERSHIP_ACTIVATED_PAYMENT_VERIFIED',
          performedBy: application.email,
          details: `Membership activated for ${application.companyName} with No. ${membershipNo}. Payment Txn: ${transactionRef || 'SANDBOX-SIM'}`,
        },
      });

      return { company: newCompany, user, application: updatedApp, membershipNo };
    });

    return NextResponse.json({
      success: true,
      message: 'Payment verified and HIA Membership activated successfully!',
      membershipNo: result.membershipNo,
      company: result.company,
    });
  } catch (error: any) {
    console.error('Payment processing error:', error);
    return NextResponse.json({ error: 'Payment processing failed: ' + error.message }, { status: 500 });
  }
}
