/**
 * Imports the HIA member list (prisma/data/hia-members.json) into the database.
 *
 * For every member code it creates (or updates) a Company and one MEMBER login
 * whose username is the member code (e.g. HIA01). The login gets a random,
 * unknown password until an admin sends the member a temporary password from
 * Admin → Member Logins. Safe to run more than once: existing emails and
 * passwords are never overwritten.
 *
 * Usage: node --env-file=.env.local scripts/import-hia-members.js
 */
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const PLACEHOLDER_EMAIL_DOMAIN = 'members.hia.invalid';
const prisma = new PrismaClient();

async function main() {
  const members = require(path.join(__dirname, '..', 'prisma', 'data', 'hia-members.json'));
  let createdCompanies = 0;
  let createdUsers = 0;
  let updated = 0;

  for (const { code, companyName } of members) {
    const existingCompany = await prisma.company.findUnique({ where: { membershipNo: code } });
    const company = existingCompany
      ? await prisma.company.update({ where: { id: existingCompany.id }, data: { name: companyName } })
      : await prisma.company.create({
          data: {
            name: companyName,
            membershipNo: code,
            sector: 'Not specified',
            address: 'Harohalli Industrial Area, Ramanagara District, Karnataka',
            contactEmail: '',
            contactPhone: '',
            productsServices: '',
            description: '',
            status: 'ACTIVE',
            // Hidden from the public directory until the admin fills in the details.
            isPublic: false,
          },
        });
    if (existingCompany) updated += 1;
    else createdCompanies += 1;

    const existingUser = await prisma.user.findUnique({ where: { memberCode: code } });
    if (existingUser) {
      await prisma.user.update({
        where: { id: existingUser.id },
        data: { companyId: company.id, name: existingUser.name || companyName },
      });
      continue;
    }

    // Unusable random password until the admin sends a temporary one.
    const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
    await prisma.user.create({
      data: {
        email: `${code.toLowerCase()}@${PLACEHOLDER_EMAIL_DOMAIN}`,
        name: companyName,
        role: 'MEMBER',
        memberCode: code,
        passwordHash,
        emailVerified: true,
        passwordSetupComplete: true,
        mustChangePassword: true,
        companyId: company.id,
      },
    });
    createdUsers += 1;
  }

  await prisma.auditLog.create({
    data: {
      action: 'MEMBER_LIST_IMPORTED',
      performedBy: 'import-hia-members script',
      details: `${members.length} members; ${createdCompanies} companies created, ${updated} updated, ${createdUsers} logins created`,
    },
  });

  console.log(
    `Members in file: ${members.length}\nCompanies created: ${createdCompanies}\nCompanies updated: ${updated}\nLogins created: ${createdUsers}`
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
