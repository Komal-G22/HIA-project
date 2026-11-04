if (typeof window !== 'undefined') {
  throw new Error('OpportunityService cannot be imported into a browser environment.');
}

import prisma from '../db/client';
import { logAuditEvent } from '../utils/logger';

export interface CreateOpportunityDTO {
  companyId: string;
  title: string;
  opportunityType: string;
  industrySector: string;
  location?: string;
  employmentType?: string;
  description: string;
  responsibilities?: string;
  qualifications?: string;
  skills?: string;
  experience?: string;
  salaryRange?: string;
  vacancies?: number;
  applicationDeadline?: string | Date;
}

export async function createOpportunity(data: CreateOpportunityDTO, performedBy?: string) {
  const opportunity = await prisma.opportunity.create({
    data: {
      companyId: data.companyId,
      title: data.title,
      opportunityType: data.opportunityType || 'JOB',
      industrySector: data.industrySector || 'General Manufacturing',
      location: data.location || 'KIADB Harohalli Industrial Area',
      employmentType: data.employmentType || 'Full-time',
      description: data.description,
      responsibilities: data.responsibilities || 'Standard industrial production & operations responsibilities.',
      qualifications: data.qualifications || 'Diploma / B.E. / ITI or equivalent in relevant industrial trade.',
      skills: data.skills || 'Technical skills relevant to trade',
      experience: data.experience || '1-3 years in manufacturing environment',
      salaryRange: data.salaryRange || 'Competitive Industry Standards',
      vacancies: data.vacancies || 1,
      applicationDeadline: data.applicationDeadline
        ? new Date(data.applicationDeadline)
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      status: 'PUBLISHED',
    },
    include: {
      company: { select: { id: true, name: true, membershipNo: true } },
    },
  });

  await logAuditEvent({
    action: 'CREATE_OPPORTUNITY',
    performedBy: performedBy || 'MEMBER',
    details: { title: data.title, companyId: data.companyId },
  });

  return opportunity;
}

export async function submitJobApplication(params: {
  opportunityId: string;
  applicantName: string;
  email: string;
  phone: string;
  experienceYears?: string;
  qualifications?: string;
  resumeUrl?: string;
  additionalInfo?: string;
}) {
  const opportunity = await prisma.opportunity.findUnique({
    where: { id: params.opportunityId },
  });

  if (!opportunity) {
    throw new Error('Opportunity not found.');
  }

  const application = await prisma.jobApplication.create({
    data: {
      opportunityId: params.opportunityId,
      applicantName: params.applicantName,
      email: params.email,
      phone: params.phone,
      experienceYears: params.experienceYears || '2+ years',
      qualifications: params.qualifications || 'Industrial trade certification',
      resumeUrl: params.resumeUrl || '/uploads/resumes/sample-candidate-resume.pdf',
      additionalInfo: params.additionalInfo || null,
      status: 'SUBMITTED',
    },
  });

  await logAuditEvent({
    action: 'SUBMIT_JOB_APPLICATION',
    performedBy: params.applicantName,
    details: { opportunityId: params.opportunityId, email: params.email },
  });

  return application;
}
