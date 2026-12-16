const fs = require('node:fs');
const path = require('node:path');
const { PrismaClient } = require('@prisma/client');
const { matchIndustryProposal } = require('./industry-company-matching.cjs');

const root = path.resolve(__dirname, '..');
const proposal = JSON.parse(fs.readFileSync(path.join(root, 'docs/industry-classification-proposal.json'), 'utf8'));
const prisma = new PrismaClient();

async function main() {
  const companies = await prisma.company.findMany({
    select: { id: true, name: true, membershipNo: true, sector: true, status: true, isPublic: true },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
  });
  const { rows: proposalRows, resolved, unmatched, ambiguous, duplicateSourceNames } = matchIndustryProposal(proposal, companies);
  const expectedCounts = Object.fromEntries(Object.entries(proposal).map(([category, names]) => [category, names.length]));
  const actualCounts = Object.fromEntries(Object.keys(proposal).map((category) => [category, companies.filter((company) => company.sector === category && company.status === 'ACTIVE' && company.isPublic).length]));
  const proposedMatchedCounts = Object.fromEntries(Object.keys(proposal).map((category) => [category, resolved.filter((row) => row.category === category).length]));
  const publicCompanies = companies.filter((company) => company.status === 'ACTIVE' && company.isPublic);
  const publicNotInProposal = publicCompanies.filter((company) => !proposalRows.some((row) => row.matches.some((match) => match.id === company.id)));

  const lines = [
    '# Industry Classification Match Report',
    '',
    `Read-only report generated ${new Date().toISOString()}. Source classification: [industry-classification-proposal.json](industry-classification-proposal.json). No database records were modified.`,
    '',
    '## Summary',
    '',
    `- Supplied entries: ${proposalRows.length}`,
    `- Matched to exactly one existing record: ${resolved.length}`,
    `- Unmatched: ${unmatched.length}`,
    `- Ambiguous database matches: ${ambiguous.length}`,
    `- Duplicate normalized names in the supplied list: ${duplicateSourceNames.length}`,
    `- Active, public company records: ${publicCompanies.length}`,
    `- Active, public records not represented in the supplied list: ${publicNotInProposal.length}`,
    '',
    '## Category counts',
    '',
    '| Category | Supplied target | Exact records matched | Current active public count |',
    '|---|---:|---:|---:|',
    ...Object.keys(proposal).map((category) => `| ${category} | ${expectedCounts[category]} | ${proposedMatchedCounts[category]} | ${actualCounts[category]} |`),
    '',
    'Current active public counts reflect the database as queried before any assignments. Supplied target counts are not live public counts.',
    '',
    '## Existing-record matches',
    '',
    '| Supplied company name | Existing company ID | Membership number | Registered company name | Proposed category | Current sector | Match result |',
    '|---|---|---|---|---|---|---|',
    ...proposalRows.map((row) => {
      const company = row.matches.length === 1 ? row.matches[0] : null;
      const result = row.matches.length === 1 ? 'Exact normalized match' : row.matches.length ? `Ambiguous (${row.matches.length} matches)` : 'Unmatched';
      return `| ${row.sourceName} | ${company?.id || '—'} | ${company?.membershipNo || '—'} | ${company?.name || row.matches.map((match) => match.name).join('; ') || '—'} | ${row.category} | ${company?.sector || '—'} | ${result} |`;
    }),
    '',
    '## Unmatched entries',
    '',
    ...(unmatched.length ? unmatched.map((row) => `- ${row.sourceName} — ${row.category}`) : ['None.']),
    '',
    '## Ambiguous entries',
    '',
    ...(ambiguous.length ? ambiguous.map((row) => `- ${row.sourceName} — ${row.category}: ${row.matches.map((match) => `${match.name} (${match.id})`).join(', ')}`) : ['None.']),
    '',
    '## Differences and safety',
    '',
    `- Supplied list rows: ${proposalRows.length}; unique normalized supplied names: ${proposalRows.length - duplicateSourceNames.length}.`,
    `- Matching normalizes case, punctuation, spaces, and the legal suffix forms “Private/Limited” to “Pvt/Ltd”. No fuzzy company-name matching is used.`,
    `- Active public records absent from the proposal: ${publicNotInProposal.length}${publicNotInProposal.length ? ` (${publicNotInProposal.map((company) => `${company.name} (${company.membershipNo || company.id})`).join('; ')})` : ''}.`,
    '- Hidden test records are not part of the supplied classifications and are excluded from public counts.',
    '- Company IDs, membership numbers, registered names, logos, ownership, profile fields, and statuses were only read. No inserts, updates, migrations, commits, pushes, or deployments were performed.',
    '- Bulk category updates require the user’s approval after review of this report.',
    '',
  ];

  const output = path.join(root, 'docs/industry-assignment-review.md');
  fs.writeFileSync(output, lines.join('\n'), 'utf8');
  console.log(JSON.stringify({ report: output, supplied: proposalRows.length, resolved: resolved.length, unmatched: unmatched.length, ambiguous: ambiguous.length, duplicateSourceNames: duplicateSourceNames.length, activePublic: publicCompanies.length, publicNotInProposal: publicNotInProposal.length, actualCounts, proposedMatchedCounts }, null, 2));
  if (unmatched.length || ambiguous.length || duplicateSourceNames.length || publicNotInProposal.length) process.exitCode = 2;
}

main().catch((error) => { console.error(error instanceof Error ? error.message : 'Report generation failed.'); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
