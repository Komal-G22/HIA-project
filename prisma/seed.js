const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Harohalli Industrial Association (HIA) database...');

  // Clean existing data
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.grievance.deleteMany();
  await prisma.networkingInquiry.deleteMany();
  await prisma.jobApplication.deleteMany();
  await prisma.opportunity.deleteMany();
  await prisma.contactInquiry.deleteMany();
  await prisma.resource.deleteMany();
  await prisma.program.deleteMany();
  await prisma.eventParticipant.deleteMany();
  await prisma.eventRegistration.deleteMany();
  await prisma.event.deleteMany();
  await prisma.membershipDocument.deleteMany();
  await prisma.membershipApplication.deleteMany();
  await prisma.user.deleteMany();
  await prisma.company.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.siteContent.deleteMany();

  const hashedAdminPassword = await bcrypt.hash('admin123', 10);
  const hashedMemberPassword = await bcrypt.hash('member123', 10);
  const hashedApplicantPassword = await bcrypt.hash('applicant123', 10);

  // 1. Companies (HIA Members)
  const company1 = await prisma.company.create({
    data: {
      name: 'ABC Manufacturing Pvt. Ltd.',
      membershipNo: 'HIA-2026-0012',
      sector: 'Manufacturing & Heavy Machinery',
      logo: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=200&auto=format&fit=crop&q=80',
      address: 'Plot No. 42-B, 2nd Phase, Harohalli Industrial Area, Ramanagara Dist - 562112',
      website: 'https://abcmfg-sample.com',
      contactEmail: 'info@abcmanufacturing.com',
      contactPhone: '+91 80 2782 5011',
      productsServices: 'Precision industrial machine components, CNC fabricated assemblies, heavy press tools, sheet metal enclosures.',
      description: 'ABC Manufacturing is an ISO 9001:2015 certified premier engineering and manufacturing unit operating in Harohalli since 2012. We supply high-integrity fabricated assemblies to aerospace, automotive, and power generation sectors.',
      establishedYear: '2012',
      employeeCount: '250+',
      isPublic: true,
      status: 'ACTIVE',
      validUntil: new Date('2028-03-31'),
    },
  });

  const company2 = await prisma.company.create({
    data: {
      name: 'Harohalli Engineering Works',
      membershipNo: 'HIA-2026-0027',
      sector: 'Engineering & Fabrication',
      logo: 'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?w=200&auto=format&fit=crop&q=80',
      address: 'Plot No. 18-A, 1st Phase, Harohalli Industrial Area, Ramanagara Dist - 562112',
      website: 'https://harohalliengg-sample.com',
      contactEmail: 'contact@harohalliengineering.com',
      contactPhone: '+91 80 2782 4920',
      productsServices: 'Structural steel fabrication, industrial cranes, pressure vessels, material handling equipment.',
      description: 'Harohalli Engineering Works specializes in heavy industrial fabrication, customized plant structures, and material handling systems, serving Karnataka and pan-India industrial projects.',
      establishedYear: '2015',
      employeeCount: '180+',
      isPublic: true,
      status: 'ACTIVE',
      validUntil: new Date('2027-12-31'),
    },
  });

  const company3 = await prisma.company.create({
    data: {
      name: 'Southern Auto Components',
      membershipNo: 'HIA-2026-0035',
      sector: 'Automotive & Auto Components',
      logo: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=200&auto=format&fit=crop&q=80',
      address: 'Plot No. 88, 3rd Phase, KIADB Harohalli Industrial Area, Ramanagara Dist - 562112',
      website: 'https://southernauto-sample.com',
      contactEmail: 'sales@southernauto.in',
      contactPhone: '+91 80 2782 6100',
      productsServices: 'Tier-1 automotive stampings, chassis sub-assemblies, steering knuckles, precision gear blanks.',
      description: 'Southern Auto Components is a Tier-1 OEM supplier catering to leading passenger and commercial vehicle manufacturers with automated robotic welding lines and stamping presses.',
      establishedYear: '2016',
      employeeCount: '420+',
      isPublic: true,
      status: 'ACTIVE',
      validUntil: new Date('2028-06-30'),
    },
  });

  const company4 = await prisma.company.create({
    data: {
      name: 'GreenTech Polymers & Packaging',
      membershipNo: 'HIA-2026-0048',
      sector: 'Chemicals & Packaging',
      logo: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=200&auto=format&fit=crop&q=80',
      address: 'Plot No. 104, 2nd Phase, Harohalli Industrial Area, Ramanagara Dist - 562112',
      website: 'https://greentechpolymers-sample.in',
      contactEmail: 'contact@greentechpolymers.in',
      contactPhone: '+91 80 2782 7340',
      productsServices: 'Eco-friendly biodegradable packaging films, corrugated industrial packaging, anti-static polybags.',
      description: 'Pioneers in sustainable industrial packaging solutions meeting strict environmental compliance and zero plastic discharge protocols.',
      establishedYear: '2018',
      employeeCount: '95+',
      isPublic: true,
      status: 'ACTIVE',
      validUntil: new Date('2027-09-30'),
    },
  });

  const company5 = await prisma.company.create({
    data: {
      name: 'Kaveri Agro & Food Processing Ltd.',
      membershipNo: 'HIA-2026-0054',
      sector: 'Food & Beverage',
      logo: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=200&auto=format&fit=crop&q=80',
      address: 'Plot No. 5-C, 1st Phase, Harohalli Industrial Area, Ramanagara Dist - 562112',
      website: 'https://kaverifoods-sample.com',
      contactEmail: 'admin@kaverifoods.com',
      contactPhone: '+91 80 2782 3210',
      productsServices: 'Processed fruit pulps, freeze-dried spices, organic grain milling, food-grade automated cold storage.',
      description: 'Kaveri Food Processing combines state-of-the-art cold chain facilities and cleanroom processing to export premium agro products globally.',
      establishedYear: '2014',
      employeeCount: '150+',
      isPublic: true,
      status: 'ACTIVE',
      validUntil: new Date('2027-03-31'),
    },
  });

  const company6 = await prisma.company.create({
    data: {
      name: 'Apex Industrial Logistics & Warehousing',
      membershipNo: 'HIA-2026-0062',
      sector: 'Logistics & Supply Chain',
      logo: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=200&auto=format&fit=crop&q=80',
      address: 'Plot No. 120-125, 3rd Phase, KIADB Harohalli Industrial Area, Ramanagara Dist - 562112',
      website: 'https://apexlogistics-sample.com',
      contactEmail: 'operations@apexlogistics.com',
      contactPhone: '+91 80 2782 8900',
      productsServices: 'Grade-A industrial warehousing, 3PL supply chain management, inter-state fleet freight, bonded storage.',
      description: 'Spread across 250,000 sq.ft. in Harohalli 3rd Phase, Apex Logistics provides seamless temperature-controlled and hazardous material freight logistics.',
      establishedYear: '2019',
      employeeCount: '310+',
      isPublic: true,
      status: 'ACTIVE',
      validUntil: new Date('2028-11-30'),
    },
  });

  // 2. Users
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@hia.org',
      passwordHash: hashedAdminPassword,
      name: 'HIA Executive Secretariat',
      role: 'ADMIN',
      phone: '+91 98450 12345',
    },
  });

  const memberUser1 = await prisma.user.create({
    data: {
      email: 'member@abcmanufacturing.com',
      passwordHash: hashedMemberPassword,
      name: 'Rajesh Kumar (Managing Director)',
      role: 'MEMBER',
      phone: '+91 98451 22334',
      companyId: company1.id,
    },
  });

  const memberUser2 = await prisma.user.create({
    data: {
      email: 'contact@harohalliengineering.com',
      passwordHash: hashedMemberPassword,
      name: 'Priya Sharma (Operations Head)',
      role: 'MEMBER',
      phone: '+91 98452 33445',
      companyId: company2.id,
    },
  });

  const memberUser3 = await prisma.user.create({
    data: {
      email: 'sales@southernauto.in',
      passwordHash: hashedMemberPassword,
      name: 'Arun Mohan (Plant Director)',
      role: 'MEMBER',
      phone: '+91 98453 44556',
      companyId: company3.id,
    },
  });

  const applicantUser = await prisma.user.create({
    data: {
      email: 'applicant@newtechind.com',
      passwordHash: hashedApplicantPassword,
      name: 'Vikram Joshi (Founder)',
      role: 'APPLICANT',
      phone: '+91 98454 55667',
    },
  });

  // 3. Events
  // Workshop specifically requested by prompt:
  // "Industrial Safety & Compliance Workshop", 30 October 2026, 10:00 AM to 1:00 PM, HIA Conference Hall, ₹1,000/person, max 2 per member company.
  const safetyWorkshop = await prisma.event.create({
    data: {
      title: 'Industrial Safety & Compliance Workshop 2026',
      slug: 'industrial-safety-compliance-workshop-2026',
      bannerImage: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1000&auto=format&fit=crop&q=80',
      description: 'Comprehensive technical workshop organized by Harohalli Industrial Association covering statutory occupational safety mandates, Karnataka State Fire & Emergency Services compliance, HAZMAT handling, and hazardous electrical safety protocols for factories operating in KIADB Harohalli.',
      date: new Date('2026-10-30T10:00:00+05:30'),
      startTime: '10:00 AM',
      endTime: '01:00 PM',
      venue: 'HIA Conference Hall, 2nd Phase Industrial Complex, Harohalli',
      registrationFee: 1000,
      registrationClosingDate: new Date('2026-10-29T23:59:59+05:30'),
      maxCapacity: 80,
      maxParticipantsPerCompany: 2,
      highlights: JSON.stringify([
        'Fire safety audits and mock evacuation protocols for manufacturing plants',
        'Factories Act 1948 latest compliance guidelines & inspectorate checklists',
        'Worker PPE standards, machinery guarding, and lock-out tag-out (LOTO) protocols',
        'Effluent and emissions monitoring under KSPCB norms',
        'Official Participation Certificate issued by HIA and Safety Board',
      ]),
      organizerInfo: 'HIA Safety & Regulatory Committee in collaboration with Department of Factories & Boilers, Govt of Karnataka',
      isPublicVisible: true,
      isParticipantNamesPublic: true,
      status: 'UPCOMING',
    },
  });

  const industry40Event = await prisma.event.create({
    data: {
      title: 'Industry 4.0 & Digital Manufacturing Summit',
      slug: 'industry-40-digital-manufacturing-summit',
      bannerImage: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=1000&auto=format&fit=crop&q=80',
      description: 'Annual industrial technology conference exploring IoT sensor deployment in existing machining units, predictive maintenance using machine learning, industrial robotics integration, and cyber-physical supply chain resilience for MSME manufacturers in Harohalli.',
      date: new Date('2026-11-20T09:30:00+05:30'),
      startTime: '09:30 AM',
      endTime: '04:30 PM',
      venue: 'HIA Convention Auditorium & Exhibition Grounds, Harohalli',
      registrationFee: 1500,
      registrationClosingDate: new Date('2026-11-18T18:00:00+05:30'),
      maxCapacity: 150,
      maxParticipantsPerCompany: 3,
      highlights: JSON.stringify([
        'Live demonstrations of industrial cobots and automated guided vehicles (AGVs)',
        'Keynotes from automotive tier-1 digital transformation leaders',
        'Funding schemes and subsidies under MSME Technology Upgradation (TEQUP)',
        'B2B networking luncheon with industrial automation vendors',
      ]),
      organizerInfo: 'HIA Technology & Modernization Council',
      isPublicVisible: true,
      isParticipantNamesPublic: true,
      status: 'UPCOMING',
    },
  });

  const greenIndustrialEvent = await prisma.event.create({
    data: {
      title: 'Rooftop Solar & Industrial Energy Conservation Conclave',
      slug: 'rooftop-solar-energy-conservation-conclave',
      bannerImage: 'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=1000&auto=format&fit=crop&q=80',
      description: 'Strategic seminar addressing power tariffs, open-access renewable power procurement, and rooftop solar installation subsidies for heavy power-consuming factories in Harohalli.',
      date: new Date('2026-09-15T10:00:00+05:30'),
      startTime: '10:00 AM',
      endTime: '02:00 PM',
      venue: 'HIA Conference Hall, Harohalli',
      registrationFee: 0,
      registrationClosingDate: new Date('2026-09-14T17:00:00+05:30'),
      maxCapacity: 100,
      maxParticipantsPerCompany: 2,
      highlights: JSON.stringify([
        'BESCOM tariff structures and industrial net-metering policies',
        'Financing models for 100kW - 1MW industrial rooftop solar installations',
        'Case studies from Harohalli plants achieving 35% power bill reduction',
      ]),
      organizerInfo: 'HIA Infrastructure Committee & KREDL',
      isPublicVisible: true,
      isParticipantNamesPublic: true,
      status: 'COMPLETED',
    },
  });

  // 4. Pre-register sample participants for Industrial Safety & Compliance Workshop as specified:
  // ABC Manufacturing: Rajesh Kumar, Suresh R.
  const reg1 = await prisma.eventRegistration.create({
    data: {
      eventId: safetyWorkshop.id,
      companyId: company1.id,
      registeredByUserId: memberUser1.id,
      totalAmount: 2000,
      paymentStatus: 'COMPLETED',
      participants: {
        create: [
          {
            fullName: 'Rajesh Kumar',
            designation: 'Managing Director',
            email: 'rajesh.k@abcmanufacturing.com',
            phone: '+91 98451 22334',
          },
          {
            fullName: 'Suresh R.',
            designation: 'EHS & Plant Safety Officer',
            email: 'suresh.r@abcmanufacturing.com',
            phone: '+91 98451 99887',
          },
        ],
      },
    },
  });

  // Harohalli Engineering Works: Priya S., Kiran M.
  const reg2 = await prisma.eventRegistration.create({
    data: {
      eventId: safetyWorkshop.id,
      companyId: company2.id,
      registeredByUserId: memberUser2.id,
      totalAmount: 2000,
      paymentStatus: 'COMPLETED',
      participants: {
        create: [
          {
            fullName: 'Priya S.',
            designation: 'Operations Head',
            email: 'priya.s@harohalliengineering.com',
            phone: '+91 98452 33445',
          },
          {
            fullName: 'Kiran M.',
            designation: 'Fabrication Line Supervisor',
            email: 'kiran.m@harohalliengineering.com',
            phone: '+91 98452 77665',
          },
        ],
      },
    },
  });

  // Southern Auto Components: Arun M., Divya K.
  const reg3 = await prisma.eventRegistration.create({
    data: {
      eventId: safetyWorkshop.id,
      companyId: company3.id,
      registeredByUserId: memberUser3.id,
      totalAmount: 2000,
      paymentStatus: 'COMPLETED',
      participants: {
        create: [
          {
            fullName: 'Arun M.',
            designation: 'Plant Director',
            email: 'arun.m@southernauto.in',
            phone: '+91 98453 44556',
          },
          {
            fullName: 'Divya K.',
            designation: 'Quality Assurance Lead',
            email: 'divya.k@southernauto.in',
            phone: '+91 98453 88776',
          },
        ],
      },
    },
  });

  // 5. Programs (Separate from Events)
  await prisma.program.createMany({
    data: [
      {
        title: 'Industrial Safety & Zero-Accident Facility Certification',
        category: 'Industrial Safety',
        description: 'Comprehensive 4-week ongoing modular safety certification program covering hazard identification, fire drills, chemical storage containment, and quarterly safety audits for Harohalli factory workforces.',
        schedule: 'Bi-weekly on Saturdays (10:00 AM – 1:00 PM)',
        location: 'HIA Technical Training Centre, Harohalli 2nd Phase',
        fee: 'Sponsored for HIA Members',
        targetAudience: 'Plant Managers, Safety Officers, Shop-floor Supervisors',
        status: 'ONGOING',
        pastRecords: '120+ shop-floor safety personnel certified across 45 Harohalli manufacturing plants in 2025.',
        image: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=600&auto=format&fit=crop&q=80',
      },
      {
        title: 'Advanced CNC Machining & Precision Metrology Skill Program',
        category: 'Skill Development',
        description: 'Intensive hands-on technical upskilling program in 5-axis CNC programming, toolpath optimization using Mastercam, and CMM dimensional inspection.',
        schedule: 'Evening Batches (Mon, Wed, Fri - 5:30 PM to 8:00 PM)',
        location: 'HIA Toolroom & Skilling Annex, 1st Phase',
        fee: '₹3,500 / participant (Subsidized for members)',
        targetAudience: 'Machinists, Toolmakers, Diploma Mechanical Engineers',
        status: 'UPCOMING',
        pastRecords: '85 young machine operators successfully trained with 100% placement within Harohalli units.',
        image: 'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?w=600&auto=format&fit=crop&q=80',
      },
      {
        title: 'KSPCB Environmental Norms & Zero Liquid Discharge (ZLD) Clinic',
        category: 'Workshops & Seminars',
        description: 'Technical guidance clinic in partnership with Karnataka State Pollution Control Board environmental engineers addressing CETP effluent standards, hazardous sludge disposal, and air emission reporting.',
        schedule: 'Monthly Second Thursday (2:00 PM – 5:00 PM)',
        location: 'HIA Conference Hall',
        fee: 'Free for registered HIA members',
        targetAudience: 'Factory Owners, Chemical Plant Heads, Effluent Treatment Operators',
        status: 'UPCOMING',
        pastRecords: 'Assisted 38 industrial units in obtaining expedited Consent for Operation (CFO) renewals.',
        image: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=600&auto=format&fit=crop&q=80',
      },
      {
        title: 'Lean Manufacturing & 5S Workplace Excellence Initiative',
        category: 'Technical Training',
        description: 'Factory-floor transformation program introducing value stream mapping, Kaizen visual management, waste reduction, and inventory rationalization.',
        schedule: 'Weekend Workshop Series (4 Sessions)',
        location: 'Host Plant Visits & HIA Training Hall',
        fee: '₹2,000 / company team',
        targetAudience: 'Production Heads, Continuous Improvement Managers',
        status: 'UPCOMING',
        pastRecords: 'Participating companies reported an average 18% reduction in shop-floor cycle time.',
        image: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=600&auto=format&fit=crop&q=80',
      },
    ],
  });

  // 6. Resources & Downloads
  await prisma.resource.createMany({
    data: [
      {
        title: 'KIADB Harohalli Industrial Land Allotment & Building By-laws 2026',
        description: 'Official Karnataka Industrial Areas Development Board handbook on FAR norms, setbacks, height restrictions, and factory layout approvals.',
        category: 'Government Guidelines',
        fileType: 'PDF',
        fileUrl: '/docs/kiadb-harohalli-bylaws-2026.pdf',
        fileSize: '4.2 MB',
        isMemberOnly: false,
        publishDate: new Date('2026-02-15'),
        downloadCount: 428,
      },
      {
        title: 'Karnataka Industrial Policy 2025–2030 Incentives & Concessions',
        description: 'Complete breakdown of capital investment subsidies, power tariff exemptions, and stamp duty reimbursements for MSME units in Ramanagara district.',
        category: 'Industrial Policies',
        fileType: 'PDF',
        fileUrl: '/docs/karnataka-industrial-policy-2025-2030.pdf',
        fileSize: '3.8 MB',
        isMemberOnly: false,
        publishDate: new Date('2026-01-10'),
        downloadCount: 615,
      },
      {
        title: 'HIA Circular No. 04/2026: Heavy Vehicle Traffic & Parking Guidelines',
        description: 'Mandatory traffic regulation and dedicated truck bay parking schedules along Main Spine Road and 2nd Phase connecting corridors.',
        category: 'HIA Circulars',
        fileType: 'PDF',
        fileUrl: '/docs/hia-circular-04-2026-traffic.pdf',
        fileSize: '850 KB',
        isMemberOnly: false,
        publishDate: new Date('2026-08-01'),
        downloadCount: 312,
      },
      {
        title: 'HIA Annual Industrial Infrastructure Status Report 2025–2026',
        description: 'In-depth assessment of BESCOM power feeder reliability, KIADB water pipeline extension, internal storm-water drainage, and road resurfacing progress.',
        category: 'Reports and Publications',
        fileType: 'PDF',
        fileUrl: '/docs/hia-annual-infrastructure-report-2026.pdf',
        fileSize: '6.1 MB',
        isMemberOnly: true,
        publishDate: new Date('2026-07-20'),
        downloadCount: 189,
      },
      {
        title: 'HIA Membership Application & Verification Form 2026',
        description: 'Standard downloadable physical form and checklist of statutory company attachments required for new enterprise enrollment.',
        category: 'Membership Application Forms',
        fileType: 'PDF',
        fileUrl: '/docs/hia-membership-application-form-2026.pdf',
        fileSize: '520 KB',
        isMemberOnly: false,
        publishDate: new Date('2026-01-01'),
        downloadCount: 840,
      },
      {
        title: 'Common Effluent Treatment Plant (CETP) Connection Agreement Form',
        description: 'Application template for trade effluent discharge clearance into Harohalli common treatment line.',
        category: 'Other Forms and Downloads',
        fileType: 'DOCX',
        fileUrl: '/docs/cetp-connection-form-harohalli.docx',
        fileSize: '1.2 MB',
        isMemberOnly: true,
        publishDate: new Date('2026-04-12'),
        downloadCount: 94,
      },
    ],
  });

  // 7. Opportunities (Jobs and Training posted by member industries)
  const opp1 = await prisma.opportunity.create({
    data: {
      title: 'Senior CNC Machine Programmer & Toolpath Specialist',
      companyId: company1.id,
      opportunityType: 'JOB',
      industrySector: 'Manufacturing & Heavy Machinery',
      location: 'Harohalli 2nd Phase, Ramanagara',
      employmentType: 'Full-time',
      description: 'ABC Manufacturing is seeking an experienced CNC Programmer with expertise in Fanuc and Siemens 840D controllers. The candidate will design toolpaths for high-precision components and oversee setup on 4-axis and 5-axis vertical machining centres.',
      responsibilities: 'Develop CNC machine programs using Mastercam/NX CAM; optimize machining cycles to reduce scrap rate; conduct first-article inspection with micrometers and verniers; maintain tooling inventory.',
      qualifications: 'Diploma or B.E. in Mechanical Engineering or NTTF/GTTC certified Tool & Die Maker.',
      skills: 'Mastercam, Siemens 840D, Fanuc controllers, GD&T, Precision Metrology',
      experience: '4–7 years in precision manufacturing',
      salaryRange: '₹4,80,000 – ₹7,20,000 per annum',
      vacancies: 2,
      applicationOpeningDate: new Date('2026-10-01'),
      applicationDeadline: new Date('2026-11-25'),
      status: 'PUBLISHED',
    },
  });

  const opp2 = await prisma.opportunity.create({
    data: {
      title: 'Graduate Apprentice Trainee (Mechanical / Production)',
      companyId: company2.id,
      opportunityType: 'APPRENTICESHIP',
      industrySector: 'Engineering & Fabrication',
      location: 'Harohalli 1st Phase, Ramanagara',
      employmentType: 'Apprenticeship',
      description: 'Harohalli Engineering Works invites fresh engineering graduates for a 1-year government-recognized apprenticeship under NATS scheme with stipend and absorption opportunity.',
      responsibilities: 'Assist senior engineers in welding inspection, structural steel drafting in AutoCAD, quality documentation, and inventory ledger updating.',
      qualifications: 'B.E. / B.Tech in Mechanical or Production Engineering (2025 or 2026 batch)',
      skills: 'AutoCAD, Basic Welding Knowledge, MS Excel, Safety Awareness',
      experience: 'Freshers welcome (0–1 year)',
      salaryRange: '₹22,000 / month stipend + free factory transport',
      vacancies: 5,
      applicationOpeningDate: new Date('2026-10-15'),
      applicationDeadline: new Date('2026-11-30'),
      status: 'PUBLISHED',
    },
  });

  const opp3 = await prisma.opportunity.create({
    data: {
      title: 'Automotive Quality Assurance & CMM Engineer',
      companyId: company3.id,
      opportunityType: 'JOB',
      industrySector: 'Automotive & Auto Components',
      location: 'Harohalli 3rd Phase, Ramanagara',
      employmentType: 'Full-time',
      description: 'Southern Auto Components requires a proactive Quality Engineer to lead in-process inspection and coordinate customer PPAP documentation for Tier-1 automotive deliveries.',
      responsibilities: 'Operate Zeiss Coordinate Measuring Machine (CMM); prepare PPAP, FMEA, control plans; lead root-cause analysis (8D, Fishbone) for shop-floor rejections; interface with OEM audit teams.',
      qualifications: 'B.E. in Mechanical / Automobile Engineering',
      skills: 'CMM Operation, IATF 16949 standards, PPAP documentation, SPC & MSA',
      experience: '3–5 years in automotive sheet metal stamping',
      salaryRange: '₹5,50,000 – ₹8,000,000 per annum',
      vacancies: 1,
      applicationOpeningDate: new Date('2026-10-10'),
      applicationDeadline: new Date('2026-12-05'),
      status: 'PUBLISHED',
    },
  });

  // Sample Job Application
  await prisma.jobApplication.create({
    data: {
      opportunityId: opp1.id,
      applicantName: 'Naveen Prakash',
      email: 'naveen.prakash@example.com',
      phone: '+91 97412 88990',
      experienceYears: '5 years',
      qualifications: 'Diploma in Mechanical Engineering (GTTC Bangalore)',
      resumeUrl: '/resumes/sample-naveen-prakash.pdf',
      additionalInfo: 'Extensive hands-on experience in 4-axis machining of aerospace grade aluminum and stainless steel.',
      status: 'SHORTLISTED',
    },
  });

  // 8. Suppliers & Vendors
  await prisma.supplier.createMany({
    data: [
      {
        name: 'Harohalli Industrial Gas & Safety Supply',
        category: 'Industrial Safety & Gases',
        products: 'Oxygen, Argon, Nitrogen cylinders, fire extinguishers, certified safety helmets, high-heat boiler suits.',
        services: 'Gas pipeline manifold installation, hydrostatic pressure cylinder testing, annual fire extinguisher refilling.',
        location: 'Shop 14, Commercial Complex, Harohalli Main Road',
        contactEmail: 'sales@harohalligases.in',
        contactPhone: '+91 80 2782 1144',
        isVerified: true,
      },
      {
        name: 'Cauvery Power Tools & Fasteners Co.',
        category: 'Hardware & Machine Tools',
        products: 'High-tensile fasteners (grade 8.8, 10.9), pneumatic impact wrenches, carbide cutting inserts, industrial grinding discs.',
        services: 'On-site consignment stock inventory management for fabrication units.',
        location: 'Plot 7-B, 1st Phase, Harohalli',
        contactEmail: 'orders@cauveryfasteners.com',
        contactPhone: '+91 80 2782 2255',
        isVerified: true,
      },
      {
        name: 'Karnataka Industrial Scrap & Recycling Solutions',
        category: 'Waste Management & Scrap',
        products: 'Scrap disposal authorization, copper and brass separation, metal briquetting.',
        services: 'Licensed hazardous waste pickup, authorized e-waste recycling under KSPCB manifest.',
        location: 'Survey 48, Harohalli Peripheral Road',
        contactEmail: 'recycling@karnatakascrap.org',
        contactPhone: '+91 80 2782 3366',
        isVerified: true,
      },
    ],
  });

  // 9. Membership Applications (Demonstrating workflow: Pending Review, Under Review, Approved Awaiting Payment)
  const sampleApp = await prisma.membershipApplication.create({
    data: {
      referenceNo: 'APP-2026-1042',
      companyName: 'NewTech Automation & Robotics Pvt. Ltd.',
      companyAddress: 'Plot No. 74, 3rd Phase, KIADB Harohalli Industrial Area, Ramanagara - 562112',
      industryType: 'Automotive & Auto Components',
      registrationDetails: 'CIN: U29300KA2024PTC189012, Incorporated 2024',
      representativeName: 'Vikram Joshi',
      representativeDesignation: 'Founder & Managing Director',
      email: 'applicant@newtechind.com',
      phone: '+91 98454 55667',
      businessDescription: 'Manufacturer of automated robotic welding cells, pick-and-place gantry systems, and industrial automation control panels for automotive component makers.',
      status: 'APPROVED_AWAITING_PAYMENT',
      adminRemarks: 'Documents verified by HIA Secretariat. All statutory approvals and KIADB land allotment verified in order. Payment link issued for Annual Membership Fee (₹15,000).',
      paymentLink: 'https://hia.org/pay/APP-2026-1042',
      paymentStatus: 'UNPAID',
      membershipFee: 15000,
      documents: {
        create: [
          {
            docType: 'COMPANY_REGISTRATION',
            fileName: 'NewTech_Certificate_of_Incorporation.pdf',
            fileUrl: '/uploads/docs/sample_cin.pdf',
            fileSize: 1240000,
          },
          {
            docType: 'GST_CERTIFICATE',
            fileName: 'NewTech_GST_Registration_Certificate.pdf',
            fileUrl: '/uploads/docs/sample_gst.pdf',
            fileSize: 850000,
          },
          {
            docType: 'REP_ID_PROOF',
            fileName: 'Vikram_Joshi_Aadhaar_ID.pdf',
            fileUrl: '/uploads/docs/sample_id.pdf',
            fileSize: 420000,
          },
          {
            docType: 'COMPANY_PROFILE',
            fileName: 'NewTech_Capabilities_Brochure_2026.pdf',
            fileUrl: '/uploads/docs/sample_brochure.pdf',
            fileSize: 3450000,
          },
        ],
      },
    },
  });

  const pendingApp = await prisma.membershipApplication.create({
    data: {
      referenceNo: 'APP-2026-1043',
      companyName: 'Sahyadri Precision Castings LLP',
      companyAddress: 'Plot No. 112, 2nd Phase, Harohalli Industrial Area',
      industryType: 'Manufacturing & Heavy Machinery',
      registrationDetails: 'LLPIN: AAY-4412, Registered 2023',
      representativeName: 'Anand Kulkarni',
      representativeDesignation: 'Partner',
      email: 'anand@sahyadricastings.com',
      phone: '+91 98455 66778',
      businessDescription: 'Ferrous and non-ferrous foundry producing grey iron and ductile iron castings for pumps and agricultural valves.',
      status: 'PENDING_REVIEW',
      adminRemarks: 'Application submitted online; awaiting initial scrutiny by Committee.',
      paymentStatus: 'UNPAID',
      membershipFee: 15000,
      documents: {
        create: [
          {
            docType: 'COMPANY_REGISTRATION',
            fileName: 'LLP_Agreement_Sahyadri.pdf',
            fileUrl: '/uploads/docs/sample_llp.pdf',
            fileSize: 1540000,
          },
          {
            docType: 'GST_CERTIFICATE',
            fileName: 'Sahyadri_GST_Certificate.pdf',
            fileUrl: '/uploads/docs/sample_gst2.pdf',
            fileSize: 720000,
          },
        ],
      },
    },
  });

  // 10. Grievances (Demonstrating grievance management)
  await prisma.grievance.create({
    data: {
      referenceNo: 'GRV-2026-0012',
      companyId: company1.id,
      submittedByUserId: memberUser1.id,
      category: 'Power & Energy',
      subject: 'Frequent 11kV Feeder Tripping during peak shift in 2nd Phase Sector B',
      description: 'For the last two weeks, the 11kV industrial feeder supplying Sector B has experienced unannounced power surges and momentary trips between 11:30 AM and 2:00 PM, causing CNC spindle emergency shutdowns and raw workpiece damage.',
      attachmentUrl: '/uploads/grievance/voltage_fluctuation_log.pdf',
      status: 'IN_PROGRESS',
      assignedTo: 'BESCOM Liaison Officer / HIA Infra Committee',
      adminNotes: 'Inspection request forwarded to BESCOM Harohalli Substation Executive Engineer on 24-Oct-2026.',
      adminResponse: 'BESCOM has scheduled line insulator replacement and tree-trimming along Feeder 4 on Saturday maintenance shutdown.',
    },
  });

  await prisma.grievance.create({
    data: {
      referenceNo: 'GRV-2026-0015',
      companyId: company2.id,
      submittedByUserId: memberUser2.id,
      category: 'Roads & Transportation',
      subject: 'Potholes and asphalt breakdown at 1st Phase Main Entrance Gate',
      description: 'Heavy multi-axle trailer movements have damaged the asphalt apron right outside Gate 1, causing container trucks to bottom out and creating severe morning shift traffic jams.',
      attachmentUrl: null,
      status: 'UNDER_REVIEW',
      assignedTo: 'KIADB Civil Works Division',
      adminNotes: 'Site photos collected. Included in joint HIA-KIADB quarterly road repair tender.',
      adminResponse: 'Joint inspection completed. Temporary gravel leveling executed; permanent bituminous re-carpeting scheduled for next month.',
    },
  });

  // 11. Contact Inquiries
  await prisma.contactInquiry.createMany({
    data: [
      {
        inquiryNo: 'INQ-2026-501',
        fullName: 'Dr. Ramesh Narayan',
        companyName: 'Apex Biotech Research Labs',
        userType: 'Non-member',
        email: 'ramesh.narayan@apexbiotech.org',
        phone: '+91 98860 12345',
        category: 'Membership Inquiry',
        subject: 'Eligibility criteria for R&D laboratory setup in Harohalli 3rd Phase',
        message: 'We are establishing a contract analytical testing facility and wish to understand HIA membership categories, CETP effluent quota allotments, and common laboratory support.',
        status: 'RESPONDED',
        adminResponse: 'Detailed HIA membership prospectus and KIADB environmental classification norms sent via email on 26 Oct 2026.',
        respondedAt: new Date('2026-10-26T14:30:00+05:30'),
      },
      {
        inquiryNo: 'INQ-2026-502',
        fullName: 'Mahesh Reddy',
        companyName: 'Reddy Earthmovers & Cranes',
        userType: 'Business Organisation',
        email: 'reddy.cranes@gmail.com',
        phone: '+91 99001 54321',
        category: 'Business Support',
        subject: 'Enlistment in HIA Approved Industrial Equipment Vendor Directory',
        message: 'We operate 50-ton hydraulic mobile cranes and boom lifts stationed locally in Harohalli. Request procedure to register in HIA Supplier directory for factory construction and machinery erection.',
        status: 'NEW',
      },
    ],
  });

  // 12. Networking Inquiries (Members Only B2B)
  await prisma.networkingInquiry.create({
    data: {
      senderCompanyId: company3.id,
      recipientCompanyId: company1.id,
      subject: 'Request for Quote: Heavy Stamping Die Component Machining (Batch of 50)',
      message: 'Hello Rajesh, We have an immediate RFQ for 50 sets of machined high-tensile tool steel bolster plates for our upcoming stamping press tooling. Please review our CAD drawings and advise your current CNC capacity.',
      attachmentUrl: '/docs/rfq_bolster_plate_sample.pdf',
      status: 'SENT',
    },
  });

  // 13. Announcements
  await prisma.announcement.createMany({
    data: [
      {
        title: 'HIA Biennial General Body Meeting & Elections 2026–2028 Concluded',
        content: 'Harohalli Industrial Association successfully concluded its Biennial General Body Meeting. The newly elected Office Bearers and Management Committee for the term 2026–2028 have assumed charge with renewed commitment to industrial welfare and infrastructure development.',
        priority: 'HIGH',
      },
      {
        title: 'Registration Open: Industrial Safety & Compliance Workshop (30 Oct 2026)',
        content: 'Approved member companies are encouraged to nominate up to two participants for the forthcoming mandatory occupational safety and fire compliance workshop at HIA Conference Hall.',
        priority: 'URGENT',
      },
      {
        title: 'BESCOM Scheduled Substation Maintenance Notice: Sunday 8 Nov 2026',
        content: 'Please take note that power supply across all phases of Harohalli Industrial Area will remain suspended from 9:00 AM to 5:00 PM on Sunday 8 Nov 2026 for annual preventive maintenance of transformers and busbars.',
        priority: 'NORMAL',
      },
    ],
  });

  // 14. Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: memberUser1.id,
        recipientRole: 'MEMBER',
        title: 'Event Registration Confirmed',
        message: 'Your company registration for Industrial Safety & Compliance Workshop 2026 (2 participants) is confirmed.',
        link: '/member/events',
      },
      {
        userId: memberUser1.id,
        recipientRole: 'MEMBER',
        title: 'New B2B Inquiry Received',
        message: 'Southern Auto Components has sent you a business inquiry regarding die machining.',
        link: '/member/networking',
      },
      {
        recipientRole: 'ADMIN',
        title: 'New Membership Application Submitted',
        message: 'Sahyadri Precision Castings LLP (APP-2026-1043) has submitted an application for HIA membership.',
        link: '/admin/applications',
      },
    ],
  });

  // 15. Site Content (Editable Office Bearers, Committee, History, Vision, Mission, Highlights)
  await prisma.siteContent.create({
    data: {
      key: 'office_bearers_2026_2028',
      value: JSON.stringify([
        {
          name: 'Shri R. Chandrashekar',
          designation: 'President',
          company: 'Pragati Precision Gears Pvt. Ltd.',
          image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
          message: 'Fostering industrial synergy, sustainable manufacturing, and world-class infrastructure for Harohalli.',
        },
        {
          name: 'Shri Vinod H. Gowda',
          designation: 'Vice President',
          company: 'Kaveri Hydraulics & Engineering',
          image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
          message: 'Dedicated to bridging government dialogue and addressing MSME challenges proactively.',
        },
        {
          name: 'Smt. Anitha Sundaram',
          designation: 'General Secretary',
          company: 'Sundaram Advanced Polymers Ltd.',
          image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80',
          message: 'Driving digital initiatives, member engagement, and continuous skilling programs.',
        },
        {
          name: 'Shri Manjunath V. Rao',
          designation: 'Treasurer',
          company: 'Rao Industrial Tooling Works',
          image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&auto=format&fit=crop&q=80',
          message: 'Ensuring transparent financial governance and prudent resource allocation for association services.',
        },
        {
          name: 'Shri K. S. Balasubramanian',
          designation: 'Joint Secretary',
          company: 'Southern Fasteners & Hardware',
          image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fit=crop&q=80',
          message: 'Coordinating emergency response, security liaison, and statutory compliance assistance.',
        },
      ]),
    },
  });

  await prisma.siteContent.create({
    data: {
      key: 'management_committee_2026_2028',
      value: JSON.stringify([
        { name: 'Shri Harish N. Patel', role: 'Committee Member', company: 'Apex Metal Formings' },
        { name: 'Shri Deepak Srinivas', role: 'Committee Member', company: 'Deccan Heat Treaters' },
        { name: 'Smt. Shweta Kulkarni', role: 'Committee Member', company: 'BioClean Packaging Solutions' },
        { name: 'Shri G. Ramesh Babu', role: 'Committee Member', company: 'Harohalli Cold Storage & Agro' },
        { name: 'Shri Syed Mushtaq Ahmed', role: 'Committee Member', company: 'Continental Auto Springs' },
        { name: 'Shri Vijaykumar K.', role: 'Committee Member', company: 'Nandi Precision Die Makers' },
      ]),
    },
  });

  await prisma.siteContent.create({
    data: {
      key: 'charter_members',
      value: JSON.stringify([
        { name: 'Industrial Forgecraft India Ltd.', year: 'Founding Member (2008)', sector: 'Forging & Foundry' },
        { name: 'Chamundi Heavy Steel Structures', year: 'Founding Member (2008)', sector: 'Structural Fabrication' },
        { name: 'Ramanagara Precision Castings', year: 'Founding Member (2008)', sector: 'Heavy Engineering' },
        { name: 'Bangalore Rubber & Allied Industries', year: 'Charter Member (2009)', sector: 'Polymers & Rubber' },
        { name: 'Apex Electrical Switchgear Corp.', year: 'Charter Member (2009)', sector: 'Electrical Equipment' },
      ]),
    },
  });

  await prisma.siteContent.create({
    data: {
      key: 'home_statistics',
      value: JSON.stringify({
        totalMemberIndustries: '450+',
        industrialAcresDeveloped: '3,200+',
        directEmploymentGenerated: '65,000+',
        annualExportTurnover: '₹4,800 Cr+',
        industrialPhases: '3 Active Phases',
        associationYears: '18 Years of Service',
      }),
    },
  });

  console.log('Seeding completed successfully!');
  console.log('Admin login: admin@hia.org / admin123');
  console.log('Member login: member@abcmanufacturing.com / member123');
  console.log('Applicant login: applicant@newtechind.com / applicant123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
