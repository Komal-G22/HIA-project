/**
 * Creates (or resets) three test members HIA901, HIA902, HIA903 for trying the
 * first-time member login. Run again to reset them so they can be tried again;
 * pass --remove to delete them.
 *
 * Usage:
 *   node --env-file=.env.local scripts/test-members.js
 *   node --env-file=.env.local scripts/test-members.js --remove
 */
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const TEST_MEMBERS = [
  { code: 'HIA901', companyName: 'Test Company One (testing only)' },
  { code: 'HIA902', companyName: 'Test Company Two (testing only)' },
  { code: 'HIA903', companyName: 'Test Company Three (testing only)' },
];

async function main() {
  const remove = process.argv.includes('--remove');
  for (const { code, companyName } of TEST_MEMBERS) {
    const placeholder = `${code.toLowerCase()}@members.hia.invalid`;
    if (remove) {
      await prisma.user.deleteMany({ where: { memberCode: code } });
      await prisma.company.deleteMany({ where: { membershipNo: code } });
      console.log(`Removed ${code}`);
      continue;
    }
    const company = await prisma.company.upsert({
      where: { membershipNo: code },
      update: { name: companyName, contactEmail: '' },
      create: {
        name: companyName,
        membershipNo: code,
        sector: 'Testing',
        address: 'Harohalli Industrial Area (test record)',
        contactEmail: '',
        contactPhone: '',
        productsServices: '',
        description: 'Test member used to try the first-time login. Safe to delete.',
        status: 'ACTIVE',
        isPublic: false,
      },
    });
    const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
    const fresh = {
      email: placeholder,
      passwordHash,
      mustChangePassword: true,
      tempPasswordSentAt: null,
      companyId: company.id,
    };
    await prisma.user.upsert({
      where: { memberCode: code },
      update: fresh,
      create: {
        ...fresh,
        name: companyName,
        role: 'MEMBER',
        memberCode: code,
        emailVerified: true,
        passwordSetupComplete: true,
      },
    });
    console.log(`Ready: ${code} (${companyName})`);
  }
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
