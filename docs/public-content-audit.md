# Public content audit

This audit covers public routes and their visible data sources. Existing database records are production information and must be preserved. Do not run the seed script against a production database.

## CMS-managed content

| Content | Public source | CMS treatment |
| --- | --- | --- |
| Home hero text, background, statistics and gallery | `home_page` site content | Publish only saved values. Sample statistics and stock images are not production facts. |
| About copy, leadership, milestones and contact details | `about_page`, `contact_details` site content | Preserve populated CMS records; empty defaults do not represent facts. |
| Industry counts, descriptions and map/list data | `industry_data` site content | Figures and sector copy require an authoritative published record. |
| Contact address, phones, email, hours and directions | `contact_details` site content | Public footer and contact page now use saved, published values. |
| Member names, descriptions, logos, galleries and contact/profile fields | Company records | Member-owned edits remain scoped to the owner and render from the company record. |
| Events, opportunities, resources and programs | Event, opportunity, resource and program records | Treat records as real content. Empty states are UI, not seed data. |

## Demo and placeholder sources found

- `prisma/seed.js` creates sample member companies, events, jobs and other demo records. It is an explicit development fixture. Existing records are not deleted or rewritten by this work; do not run this seed against production.
- Homepage translations include a `450+` membership claim and a note identifying statistics as demonstrations. These are not backed by current CMS values and should not be presented as live facts. The homepage now omits unsaved statistic cards and sample gallery images.
- The shared site content defaults contain template prose, sample figures, and stock image URLs. Public content rendering now uses an empty shape when no published record exists; defaults remain available as structural compatibility data and are not evidence of production content.
- Programs and several route headings/empty-state labels remain application UI copy. Program descriptions, schedules, location, fees, audience and artwork should be managed through program records; some headings and explanatory copy remain translation strings and are CMS candidates if administrators need to edit them.
- Footer branding, navigation labels, legal-link labels and generic service category names are application/translation copy rather than organization-specific records. They can remain translations unless editorial CMS control is required.

## Preservation and refresh behavior

- Public CMS reads require published records. Missing/unpublished records render without invented sample copy or stock images.
- Admin CMS saves invalidate the affected localized public routes. Draft saves remain private; publish/unpublish changes invalidate both English and Kannada routes.
- Member company profile reads are fetched without cache and owner updates return the saved company data to the editor. Public company pages read the persisted company record on refresh.
- Uploads use SHA-256 content paths and reuse an existing media asset for identical bytes under the same CMS key or company/kind. Removal remains a soft removal; stored assets and records are not deleted.
