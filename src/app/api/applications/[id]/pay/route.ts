import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '@/backend/db';
import { getCurrentUser } from '@/backend/auth';
import { getAdminAccessDenial } from '@/backend/services/applicationAccess';
import {
  sendPasswordSetupEmail,
  sendVerificationEmail,
} from '@/backend/services/authEmailService';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    const accessDenial = getAdminAccessDenial(user);
    if (accessDenial) {
      return NextResponse.json(
        { error: accessDenial.error },
        { status: accessDenial.status }
      );
    }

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

    // Generate a unique membership number: HIA-2026-0XXX
    const existingNumberCount = await prisma.company.count();
    let seq = 100 + existingNumberCount + 1;
    let candidateMembershipNo = `HIA-2026-${seq.toString().padStart(4, '0')}`;
    while (
      await prisma.company.findUnique({
        where: { membershipNo: candidateMembershipNo },
        select: { id: true },
      })
    ) {
      seq += 1;
      candidateMembershipNo = `HIA-2026-${seq.toString().padStart(4, '0')}`;
    }

    // Perform atomic transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Reuse linked/matching company record if it already exists, otherwise create a new active public company.
      let existingCompany = application.companyId
        ? await tx.company.findUnique({ where: { id: application.companyId } })
        : null;

      if (!existingCompany) {
        existingCompany = await tx.company.findFirst({
          where: {
            OR: [
              { contactEmail: { equals: application.email, mode: 'insensitive' } },
              { name: { equals: application.companyName, mode: 'insensitive' } },
            ],
          },
        });
      }

      const membershipNo = existingCompany?.membershipNo || candidateMembershipNo;
      const newCompany = existingCompany
        ? await tx.company.update({
            where: { id: existingCompany.id },
            data: {
              name: existingCompany.name || application.companyName,
              membershipNo,
              sector:
                existingCompany.sector && existingCompany.sector !== 'Not specified'
                  ? existingCompany.sector
                  : application.industryType,
              address: existingCompany.address || application.companyAddress,
              contactEmail: existingCompany.contactEmail || application.email,
              contactPhone: existingCompany.contactPhone || application.phone,
              productsServices:
                existingCompany.productsServices ||
                application.businessDescription ||
                'Industrial manufacturing & services',
              description:
                existingCompany.description ||
                `${application.companyName} is an approved member of Harohalli Industrial Association operating in KIADB Harohalli.`,
              isPublic: true,
              status: 'ACTIVE',
              validUntil: existingCompany.validUntil || new Date('2028-03-31'),
            },
          })
        : await tx.company.create({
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
        const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
        user = await tx.user.create({
          data: {
            email: application.email,
            passwordHash,
            name: `${application.representativeName} (${application.representativeDesignation})`,
            role: 'MEMBER',
            phone: application.phone,
            companyId: newCompany.id,
            emailVerified: false,
            passwordSetupComplete: false,
          },
        });
      } else {
        user = await tx.user.update({
          where: { id: user.id },
          data: {
            ...(user.role === 'ADMIN' ? {} : { role: 'MEMBER' }),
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

    let emailSent = false;
    let emailSetupMessage: string | undefined;
    try {
      if (!result.user.emailVerified) {
        await sendVerificationEmail({
          id: result.user.id,
          email: result.user.email,
          name: result.user.name,
        });
        emailSent = true;
      } else if (!result.user.passwordSetupComplete) {
        await sendPasswordSetupEmail({
          id: result.user.id,
          email: result.user.email,
          name: result.user.name,
        });
        emailSent = true;
      }
    } catch (error) {
      console.error('[MEMBERSHIP ACTIVATION] Account email delivery failed:', error);
      emailSetupMessage = 'Membership activation completed, but account email delivery failed. Use the resend option on the sign-in page.';
    }

    try {
      const { revalidatePath } = await import('next/cache');
      for (const locale of ['en', 'kn', 'hi', 'ta', 'te']) {
        revalidatePath(`/${locale}/members`);
        revalidatePath(`/${locale}/members/${result.company.id}`);
        revalidatePath(`/${locale}/members/${result.membershipNo}`);
      }
    } catch {
      // Ignore outside Next.js request runtime.
    }

    return NextResponse.json({
      success: true,
      message: 'Payment verified and HIA Membership activated successfully!',
      membershipNo: result.membershipNo,
      company: result.company,
      emailSent,
      ...(emailSetupMessage ? { emailSetupMessage } : {}),
    });
  } catch (error: any) {
    console.error('Payment processing error:', error);
    return NextResponse.json({ error: 'Payment processing failed: ' + error.message }, { status: 500 });
  }
}
