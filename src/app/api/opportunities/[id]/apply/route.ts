import { NextResponse } from 'next/server';
import prisma from '@/backend/db';
import {
  isRecord,
  normalizeEmail,
  normalizeIndianMobile,
  normalizeRequiredText,
} from '@/lib/shared/validation';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body: unknown = await req.json().catch(() => null);
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Please provide valid application details.' }, { status: 400 });
    }
    const {
      applicantName,
      email,
      phone,
      experienceYears,
      qualifications,
      resumeUrl,
      additionalInfo,
    } = body;

    const normalizedName = normalizeRequiredText(applicantName, 2, 120);
    const normalizedEmail = normalizeEmail(email);
    const normalizedPhone = normalizeIndianMobile(phone);
    if (!normalizedName || !normalizedEmail || !normalizedPhone) {
      return NextResponse.json(
        { error: 'Enter a valid name, email address, and 10-digit Indian mobile number.' },
        { status: 400 }
      );
    }
    if (
      experienceYears !== undefined &&
      experienceYears !== '' &&
      (!/^\d{1,2}$/.test(String(experienceYears)) || Number(experienceYears) > 60)
    ) {
      return NextResponse.json({ error: 'Enter a valid number of years of experience.' }, { status: 400 });
    }
    if (
      (qualifications !== undefined && (typeof qualifications !== 'string' || qualifications.length > 2000)) ||
      (additionalInfo !== undefined && (typeof additionalInfo !== 'string' || additionalInfo.length > 5000))
    ) {
      return NextResponse.json({ error: 'Application details exceed the allowed length.' }, { status: 400 });
    }

    const opportunity = await prisma.opportunity.findUnique({
      where: { id },
      include: { company: true },
    });

    if (!opportunity) {
      return NextResponse.json({ error: 'Opportunity not found' }, { status: 404 });
    }

    // Check deadline
    if (new Date() > new Date(opportunity.applicationDeadline)) {
      return NextResponse.json(
        { error: 'The application deadline for this position has passed.' },
        { status: 400 }
      );
    }

    const application = await prisma.jobApplication.create({
      data: {
        opportunityId: id,
        applicantName: normalizedName,
        email: normalizedEmail,
        phone: normalizedPhone,
        experienceYears: experienceYears === undefined ? '' : String(experienceYears),
        qualifications: typeof qualifications === 'string' ? qualifications.trim() : '',
        resumeUrl: typeof resumeUrl === 'string' ? resumeUrl : '',
        additionalInfo: typeof additionalInfo === 'string' ? additionalInfo.trim() : '',
        status: 'SUBMITTED',
      },
    });

    // Notify company
    await prisma.notification.create({
      data: {
        recipientRole: 'MEMBER',
        title: `New Job Application: ${opportunity.title}`,
        message: `${normalizedName} submitted an application for ${opportunity.title}.`,
        link: '/member/opportunities',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Your application has been submitted successfully to ' + opportunity.company.name,
      application,
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to submit application: ' + error.message }, { status: 500 });
  }
}
