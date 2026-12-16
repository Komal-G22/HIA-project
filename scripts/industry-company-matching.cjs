function normalizeCompanyName(value) {
  return value
    .toLocaleLowerCase('en')
    .replace(/\bprivate\b/g, 'pvt')
    .replace(/\blimited\b/g, 'ltd')
    .replace(/[^a-z0-9]/g, '');
}

function matchIndustryProposal(proposal, companies) {
  const byNormalizedName = new Map();
  for (const company of companies) {
    const key = normalizeCompanyName(company.name);
    byNormalizedName.set(key, [...(byNormalizedName.get(key) || []), company]);
  }
  const rows = Object.entries(proposal).flatMap(([category, names]) => names.map((sourceName) => ({
    category,
    sourceName,
    matches: byNormalizedName.get(normalizeCompanyName(sourceName)) || [],
  })));
  const duplicateSourceNames = rows.filter((row, index) => rows.findIndex((candidate) => normalizeCompanyName(candidate.sourceName) === normalizeCompanyName(row.sourceName)) !== index);
  return {
    rows,
    resolved: rows.filter((row) => row.matches.length === 1),
    unmatched: rows.filter((row) => row.matches.length === 0),
    ambiguous: rows.filter((row) => row.matches.length > 1),
    duplicateSourceNames,
  };
}

module.exports = { normalizeCompanyName, matchIndustryProposal };
