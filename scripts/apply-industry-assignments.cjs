const fs = require('node:fs');
const path = require('node:path');
const { PrismaClient } = require('@prisma/client');
const { matchIndustryProposal } = require('./industry-company-matching.cjs');

if (!process.argv.includes('--apply')) {
  console.error('Refusing to write without the explicit --apply flag.');
  process.exit(2);
}

const root = path.resolve(__dirname, '..');
const proposal = JSON.parse(fs.readFileSync(path.join(root, 'docs/industry-classification-proposal.json'), 'utf8'));
const expectedTotal = Object.values(proposal).reduce((sum, names) => sum + names.length, 0);
const prisma = new PrismaClient();

async function main() {
  const completion = await prisma.$transaction(async (tx) => {
    const companies = await tx.company.findMany({
      select: { id: true, name: true, membershipNo: true, sector: true, status: true, isPublic: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
    const matching = matchIndustryProposal(proposal, companies);
    if (matching.resolved.length !== expectedTotal || matching.unmatched.length || matching.ambiguous.length || matching.duplicateSourceNames.length) {
      throw new Error('Precondition failed: the 91 supplied names no longer match one unique existing company each. No changes were made.');
    }
    const targetIds = matching.resolved.map((row) => row.matches[0].id);
    if (new Set(targetIds).size !== expectedTotal) throw new Error('Precondition failed: multiple supplied entries resolve to the same company. No changes were made.');
    const publicActive = companies.filter((company) => company.status === 'ACTIVE' && company.isPublic);
    if (publicActive.length !== expectedTotal || publicActive.some((company) => !targetIds.includes(company.id))) {
      throw new Error('Precondition failed: the active public company set differs from the reviewed 91 records. No changes were made.');
    }
    for (const row of matching.resolved) {
      const company = row.matches[0];
      if (company.status !== 'ACTIVE' || company.isPublic !== true || company.sector !== 'Not specified') {
        throw new Error(`Precondition failed for ${company.name} (${company.id}): status, visibility, or sector changed since review. No changes were made.`);
      }
    }

    const appliedRows = [];
    for (const row of matching.resolved) {
      const company = row.matches[0];
      const result = await tx.company.updateMany({
        where: { id: company.id, name: company.name, sector: 'Not specified', status: 'ACTIVE', isPublic: true },
        data: { sector: row.category },
      });
      if (result.count !== 1) throw new Error(`Concurrent change detected for ${company.name} (${company.id}). Entire transaction aborted.`);
      appliedRows.push({ id: company.id, membershipNo: company.membershipNo, name: company.name, category: row.category });
    }

    const counts = Object.fromEntries(Object.keys(proposal).map((category) => [category, 0]));
    for (const row of appliedRows) counts[row.category] += 1;
    if (Object.entries(proposal).some(([category, names]) => counts[category] !== names.length)) {
      throw new Error('Postcondition failed: applied category totals differ from the reviewed proposal. Entire transaction aborted.');
    }
    return { rows: appliedRows, counts };
  }, { maxWait: 10000, timeout: 60000 });

  const lines = [
    '# Industry Assignment Application Report',
    '',
    `Applied ${completion.rows.length} approved assignments on ${new Date().toISOString()} to the configured Neon database.`,
    '',
    'Only existing `Company.sector` fields were updated. All 91 IDs/names were re-matched in the transaction; each was active, public, and had `sector = "Not specified"` before the update. No company rows or unrelated fields were changed.',
    '',
    '## Applied totals',
    '',
    '| Category | Companies assigned |',
    '|---|---:|',
    ...Object.entries(completion.counts).map(([category, count]) => `| ${category} | ${count} |`),
    '',
    '## Updated existing records',
    '',
    '| Company ID | Membership number | Registered name | Category |',
    '|---|---|---|---|',
    ...completion.rows.map((row) => `| ${row.id} | ${row.membershipNo || '—'} | ${row.name} | ${row.category} |`),
    '',
  ];
  fs.writeFileSync(path.join(root, 'docs/industry-assignment-application.md'), lines.join('\n'), 'utf8');
  console.log(JSON.stringify({ applied: completion.rows.length, counts: completion.counts, report: 'docs/industry-assignment-application.md' }, null, 2));
}

main().catch((error) => { console.error(error instanceof Error ? error.message : 'Industry assignment transaction failed.'); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
