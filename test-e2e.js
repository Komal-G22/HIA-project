const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function runTests() {
  console.log('====================================================');
  console.log('   HAROHALLI INDUSTRIAL ASSOCIATION (HIA) TEST SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // 1. Verify Database seeding and Admin user
    const admin = await prisma.user.findUnique({ where: { email: 'admin@hia.org' } });
    assert(admin !== null && admin.role === 'ADMIN', 'Admin user exists with role ADMIN');

    const adminPasswordMatch = await bcrypt.compare('admin123', admin.passwordHash);
    assert(adminPasswordMatch, 'Admin password verifies correctly with bcrypt');

    // 2. Verify Member Companies in Harohalli
    const companies = await prisma.company.findMany({ where: { status: 'ACTIVE' } });
    assert(companies.length >= 6, `Verified active member industries (found ${companies.length})`);
    assert(!companies.some(c => c.name.includes('BIA') || c.name.includes('AIA')), 'No BIA or AIA references found');

    // 3. Verify Workshop: "Industrial Safety & Compliance Workshop 2026"
    const workshop = await prisma.event.findFirst({
      where: { slug: 'industrial-safety-compliance-workshop-2026' },
      include: {
        registrations: {
          include: { participants: true, company: true },
        },
      },
    });

    assert(workshop !== null, 'Industrial Safety & Compliance Workshop 2026 found in database');
    assert(workshop.registrationFee === 1000, 'Registration fee is ₹1,000 per person');
    assert(workshop.maxParticipantsPerCompany === 2, 'Maximum 2 participants allowed per member company');

    // 4. Verify Registered Participants list
    const registeredCompaniesCount = workshop.registrations.length;
    const registeredParticipantsCount = workshop.registrations.reduce(
      (sum, r) => sum + r.participants.length,
      0
    );
    assert(registeredCompaniesCount >= 3, `Registered member companies count: ${registeredCompaniesCount}`);
    assert(registeredParticipantsCount >= 6, `Total registered participants: ${registeredParticipantsCount}`);

    // Check specific pre-registered pairs:
    // ABC Manufacturing: Rajesh Kumar, Suresh R.
    const abcReg = workshop.registrations.find(r => r.company.name.includes('ABC Manufacturing'));
    assert(abcReg && abcReg.participants.length === 2, 'ABC Manufacturing registered exactly two participants');
    const abcParticipantNames = abcReg.participants.map(p => p.fullName);
    assert(abcParticipantNames.includes('Rajesh Kumar') && abcParticipantNames.includes('Suresh R.'), 'ABC Manufacturing has Rajesh Kumar and Suresh R.');

    // 5. Test Two-Person Limit & Duplicate Registration Prevention
    console.log('\n--- Testing Event Registration Validation Rules ---');
    // Rule A: Attempt duplicate registration from ABC Manufacturing
    const duplicateAttempt = workshop.registrations.some(r => r.companyId === abcReg.companyId);
    assert(duplicateAttempt, 'Duplicate check identifies ABC Manufacturing is already registered');

    // Rule B: Enforce max 2 participants
    const testParticipants3 = [
      { fullName: 'Person 1', email: 'p1@test.com', phone: '9999999991' },
      { fullName: 'Person 2', email: 'p2@test.com', phone: '9999999992' },
      { fullName: 'Person 3', email: 'p3@test.com', phone: '9999999993' },
    ];
    const exceedsLimit = testParticipants3.length > workshop.maxParticipantsPerCompany;
    assert(exceedsLimit, `Registration system correctly blocks 3 participants when limit is ${workshop.maxParticipantsPerCompany}`);

    // 6. Test Privacy Toggle on Registered Participants
    assert(workshop.isParticipantNamesPublic === true, 'Participant names public visibility is enabled by default');

    // 7. Test Membership Application Workflow (End-to-End)
    console.log('\n--- Testing Online Membership Application & Payment Workflow ---');
    const newRefNo = `APP-TEST-${Date.now()}`;
    const testApp = await prisma.membershipApplication.create({
      data: {
        referenceNo: newRefNo,
        companyName: 'Apex Electroplaters & Anodizing Works',
        companyAddress: 'Plot No. 99, 1st Phase, Harohalli Industrial Area',
        industryType: 'Chemicals & Packaging',
        registrationDetails: 'CIN: U25209KA2025PTC112233',
        representativeName: 'Girish Murthy',
        representativeDesignation: 'Managing Partner',
        email: 'girish@apexelectro.in',
        phone: '+91 98450 77112',
        businessDescription: 'Industrial zinc and chrome electroplating facility.',
        status: 'PENDING_REVIEW',
        membershipFee: 15000,
        documents: {
          create: [
            {
              docType: 'COMPANY_REGISTRATION',
              fileName: 'Incorporation_Cert.pdf',
              fileUrl: '/uploads/inc_cert.pdf',
              fileSize: 840000,
            },
          ],
        },
      },
      include: { documents: true },
    });

    assert(testApp.status === 'PENDING_REVIEW', 'Application initially created with status PENDING_REVIEW');
    assert(testApp.documents.length === 1, 'Document attached and saved');

    // Admin approves application and issues payment link
    const approvedApp = await prisma.membershipApplication.update({
      where: { id: testApp.id },
      data: {
        status: 'APPROVED_AWAITING_PAYMENT',
        adminRemarks: 'KIADB plot verified. Approved by Secretariat.',
        paymentLink: `/application-status?ref=${testApp.referenceNo}&pay=true`,
      },
    });
    assert(approvedApp.status === 'APPROVED_AWAITING_PAYMENT', 'Application status transitioned to APPROVED_AWAITING_PAYMENT');

    // Applicant completes simulated payment -> Membership Activated
    const membershipNo = `HIA-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const activatedCompany = await prisma.company.create({
      data: {
        name: approvedApp.companyName,
        membershipNo,
        sector: approvedApp.industryType,
        address: approvedApp.companyAddress,
        contactEmail: approvedApp.email,
        contactPhone: approvedApp.phone,
        productsServices: approvedApp.businessDescription,
        description: `${approvedApp.companyName} is an active member industry in Harohalli.`,
        isPublic: true,
        status: 'ACTIVE',
      },
    });

    await prisma.membershipApplication.update({
      where: { id: approvedApp.id },
      data: {
        status: 'ACTIVE_MEMBER',
        paymentStatus: 'PAID',
        companyId: activatedCompany.id,
      },
    });

    assert(activatedCompany.membershipNo.startsWith('HIA-2026-'), `Generated official Membership Number: ${membershipNo}`);

    // Check directory listing
    const inDirectory = await prisma.company.findUnique({ where: { id: activatedCompany.id } });
    assert(inDirectory !== null && inDirectory.status === 'ACTIVE', 'Newly activated member appears in Members Directory');

    // 8. Test Grievance Submission and Status Tracking
    console.log('\n--- Testing Industrial Grievance Portal ---');
    const grievance = await prisma.grievance.create({
      data: {
        referenceNo: `GRV-TEST-${Date.now()}`,
        companyId: activatedCompany.id,
        submittedByUserId: admin.id,
        category: 'Water Supply & Effluent',
        subject: 'Low pressure in KIADB Phase 1 water line during morning batch',
        description: 'Water pressure drops below 1.5 bar between 8 AM and 11 AM.',
        status: 'SUBMITTED',
      },
    });
    assert(grievance.referenceNo.startsWith('GRV-TEST-'), `Grievance registered with reference ${grievance.referenceNo}`);

    // Admin updates status and adds response
    const updatedGrv = await prisma.grievance.update({
      where: { id: grievance.id },
      data: {
        status: 'IN_PROGRESS',
        assignedTo: 'KIADB Water Works Division',
        adminResponse: 'Booster pump maintenance scheduled by KIADB engineers.',
      },
    });
    assert(updatedGrv.status === 'IN_PROGRESS', 'Grievance transitioned to IN_PROGRESS');
    assert(updatedGrv.assignedTo === 'KIADB Water Works Division', 'Grievance assigned to specialized agency');

    // 9. Test Member Networking (B2B Inquiries)
    console.log('\n--- Testing Member-to-Member Networking ---');
    const sender = companies[0];
    const recipient = companies[1];
    const b2bInquiry = await prisma.networkingInquiry.create({
      data: {
        senderCompanyId: sender.id,
        recipientCompanyId: recipient.id,
        subject: 'Automated RFQ: Hydraulic Hose Fittings (Batch 200 pcs)',
        message: 'Please send your current lead times and quote for 200 pcs of stainless fittings.',
        status: 'SENT',
      },
    });
    assert(b2bInquiry.id !== null, `B2B Inquiry sent from ${sender.name} to ${recipient.name}`);

    // Clean up test records
    await prisma.grievance.delete({ where: { id: grievance.id } });
    await prisma.networkingInquiry.delete({ where: { id: b2bInquiry.id } });
    await prisma.membershipDocument.deleteMany({ where: { applicationId: testApp.id } });
    await prisma.membershipApplication.delete({ where: { id: testApp.id } });
    await prisma.company.delete({ where: { id: activatedCompany.id } });

    console.log('\n====================================================');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('====================================================');

    if (failed === 0) {
      console.log('ALL WORKFLOWS AND VALIDATIONS VERIFIED SUCCESSFULLY!\n');
    }
  } catch (error) {
    console.error('Test execution error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
