import { NextResponse } from 'next/server';
import prisma from '@/backend/db';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const {
      applicantName,
      email,
      phone,
      experienceYears,
      qualifications,
      resumeUrl,
      additionalInfo,
    } = body;

    if (!applicantName || !email || !phone) {
      return NextResponse.json(
        { error: 'Name, email, and phone number are required' },
        { status: 400 }
      );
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
        applicantName: applicantName.trim(),
        email: email.toLowerCase().trim(),
        phone: phone.trim(),
        experienceYears: experienceYears || '',
        qualifications: qualifications || '',
        resumeUrl: resumeUrl || '/resumes/sample_resume.pdf',
        additionalInfo: additionalInfo || '',
        status: 'SUBMITTED',
      },
    });

    // Notify company
    await prisma.notification.create({
      data: {
        recipientRole: 'MEMBER',
        title: `New Job Application: ${opportunity.title}`,
        message: `${applicantName} submitted an application for ${opportunity.title}.`,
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
