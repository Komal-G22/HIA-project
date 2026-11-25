const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

function loadEnvFile(fileName) {
  const filePath = path.join(process.cwd(), fileName);
  if (!fs.existsSync(filePath)) return;

  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!match || process.env[match[1]] !== undefined) continue;

    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[match[1]] = value;
  }
}

loadEnvFile('.env');
loadEnvFile('.env.local');

function inspectDatabaseUrl(rawUrl) {
  const url = new URL(rawUrl);
  return {
    host: url.hostname,
    database: url.pathname.replace(/^\//, ''),
  };
}

const databaseUrl = process.env.DATABASE_URL;
const directUrl = process.env.DIRECT_URL;

if (
  process.env.NODE_ENV === 'production' ||
  process.env.NEXT_PUBLIC_SITE_URL?.includes('https://')
) {
  throw new Error('Test account configuration is blocked outside local development.');
}

if (!databaseUrl || !directUrl) {
  throw new Error('DATABASE_URL and DIRECT_URL must be configured.');
}

const database = inspectDatabaseUrl(databaseUrl);
const direct = inspectDatabaseUrl(directUrl);

if (
  database.database !== 'neondb' ||
  direct.database !== 'neondb' ||
  database.host !== 'ep-dark-resonance-azbasezd-pooler.c-3.ap-southeast-1.aws.neon.tech' ||
  direct.host !== 'ep-dark-resonance-azbasezd.c-3.ap-southeast-1.aws.neon.tech'
) {
  throw new Error(
    `Refusing to modify unexpected database environment: host=${database.host || 'unknown'}, database=${database.database || 'unknown'}`
  );
}

const prisma = new PrismaClient();

async function configureTestAccounts() {
  console.log(`Target: Neon development database "neondb" (${database.host})`);

  let abcCompany = await prisma.company.findFirst({
    where: {
      OR: [
        { contactEmail: 'info@abcmanufacturing.com' },
        { name: 'ABC Manufacturing Pvt. Ltd.' },
        { name: 'ABC Manufacturing Pvt. Ltd. (Test)' },
      ],
    },
  });

  if (!abcCompany) {
    abcCompany = await prisma.company.create({
      data: {
        name: 'ABC Manufacturing Pvt. Ltd. (Test)',
        membershipNo: 'HIA-TEST-0012',
        sector: 'Manufacturing & Heavy Machinery',
        address: 'Test record - KIADB Harohalli Industrial Area',
        contactEmail: 'info@abcmanufacturing.com',
        contactPhone: '+91 98451 22334',
        productsServices: 'Sample manufacturing test company.',
        description: '[TEST DATA] Sample company for HIA local member dashboard testing.',
        establishedYear: '2012',
        employeeCount: '250+',
        isPublic: false,
        status: 'ACTIVE',
        validUntil: new Date('2028-03-31'),
      },
    });
    console.log(`Created sample ABC company: ${abcCompany.id}`);
  } else {
    console.log(`Reused existing ABC company: ${abcCompany.id}`);
  }

  const [adminPasswordHash, memberPasswordHash, applicantPasswordHash] = await Promise.all([
    bcrypt.hash('admin123', 10),
    bcrypt.hash('member123', 10),
    bcrypt.hash('applicant123', 10),
  ]);

  await prisma.user.upsert({
    where: { email: 'admin@hia.org' },
    update: {
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
    create: {
      email: 'admin@hia.org',
      passwordHash: adminPasswordHash,
      name: 'HIA Executive Secretariat',
      role: 'ADMIN',
      phone: '+91 98450 12345',
    },
  });

  await prisma.user.upsert({
    where: { email: 'member@abcmanufacturing.com' },
    update: {
      passwordHash: memberPasswordHash,
      role: 'MEMBER',
      companyId: abcCompany.id,
    },
    create: {
      email: 'member@abcmanufacturing.com',
      passwordHash: memberPasswordHash,
      name: 'Rajesh Kumar (Managing Director)',
      role: 'MEMBER',
      phone: '+91 98451 22334',
      companyId: abcCompany.id,
    },
  });

  await prisma.user.upsert({
    where: { email: 'applicant@newtechind.com' },
    update: {
      passwordHash: applicantPasswordHash,
      role: 'APPLICANT',
    },
    create: {
      email: 'applicant@newtechind.com',
      passwordHash: applicantPasswordHash,
      name: 'Vikram Joshi (Founder)',
      role: 'APPLICANT',
      phone: '+91 98454 55667',
    },
  });

  let application = await prisma.membershipApplication.findFirst({
    where: { email: 'applicant@newtechind.com' },
  });

  if (!application) {
    application = await prisma.membershipApplication.create({
      data: {
        referenceNo: 'APP-TEST-1042',
        companyName: 'NewTech Automation & Robotics Pvt. Ltd. (Test)',
        companyAddress: 'Test record - 3rd Phase, KIADB Harohalli Industrial Area',
        industryType: 'Automotive & Auto Components',
        registrationDetails: '[TEST DATA] Applicant dashboard test application',
        representativeName: 'Vikram Joshi',
        representativeDesignation: 'Founder & Managing Director',
        email: 'applicant@newtechind.com',
        phone: '+91 98454 55667',
        businessDescription: '[TEST DATA] Industrial automation applicant test record.',
        status: 'APPROVED_AWAITING_PAYMENT',
        paymentStatus: 'UNPAID',
        membershipFee: 15000,
      },
    });
    console.log(`Created applicant test application: ${application.referenceNo}`);
  } else {
    console.log(`Reused existing applicant application: ${application.referenceNo}`);
  }

  console.log('Configured admin@hia.org');
  console.log('Configured member@abcmanufacturing.com');
  console.log('Configured applicant@newtechind.com');
  console.log('No existing unrelated records were modified.');
}

configureTestAccounts()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
