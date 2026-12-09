# HIA Staging Readiness and Integration Audit

**Audit date:** 2026-12-05

**Authorization remediation addendum:** 2026-12-05
**Rate-limit migration addendum:** 2026-12-05
**Scope:** Phases 1–5 implementation, current Prisma schema and migrations, environment-variable names, storage and authentication flows, and existing tests.
**Initial audit safety:** No application code was changed, and no migration or test suite was run during that audit. Prisma validation, migration-status inspection, and a read-only document-count/classification query were performed. No environment-variable values or document URLs were printed. The later authorization and rate-limit addenda are documented separately below.

## Executive decision

**NEEDS TESTING — Do not expose staging externally until migration and integration checks are complete.** Application ownership enforcement is implemented. The rate limiter now has a matching Prisma model and an idempotent migration, so fresh-database provisioning is structurally covered; this migration has not been applied to any database. Verify it and distributed request behavior using an isolated staging database. Database failures still fall back to process-local limits, so distributed behavior during database outages also needs an explicit operational decision.

**NEEDS CONFIGURATION —** Staging infrastructure is feasible using separate Neon URLs and Vercel Preview environment variables, but the current private/public Blob and complete email configuration cannot be verified. They are not configured in the local environment by key presence. The Vercel environment itself is not accessible from this repository audit.

Before external staging, configure isolated staging services, apply and verify pending migrations **only on the staging database**, then run the missing integration checks using synthetic data.

## Status key

- **PASS** — verified from source, schema, or read-only inspection.
- **NEEDS CONFIGURATION** — deployment-specific setup is missing or not verifiable here.
- **NEEDS TESTING** — requires an isolated staging integration or end-to-end test.
- **BLOCKER** — unsafe or incomplete for an externally accessible staging/release.

## Completed features

- **PASS** — English/Kannada locale configuration and bilingual validation messages are present.
- **PASS** — Shared email, Indian mobile, GSTIN, and required-text validators are used by registration, login, membership application, inquiry, event registration, opportunity application, profile, company profile, and CMS contact-data paths.
- **PASS** — Auth flows include registration, email verification, password setup, login checks, resend, and reset. Tokens are generated from cryptographic randomness, stored hashed, purpose-checked, expiring, and consumed once. Forgot-password responses are generic.
- **PASS** — CMS media and profile-picture uploads use public Vercel Blob access; the routes use `BLOB_READ_WRITE_TOKEN`.
- **PASS** — Membership documents use a separate `PRIVATE_BLOB_READ_WRITE_TOKEN`, request private upload access, and are served through an authenticated download route. Public Blob URLs are rejected by the membership-document URL guard.
- **PASS** — The four required membership document types are enforced on both sides:
  - Frontend: requires `COMPANY_REGISTRATION`, `GST_CERTIFICATE`, `REP_ID_PROOF`, and `COMPANY_PROFILE`; checks accepted MIME types and the 5 MB limit before upload.
  - Backend: requires exactly one of each type, checks the private URL/path, reads Blob metadata using the private token, enforces MIME and size, and verifies PDF/JPEG/PNG signatures.
- **PASS** — Application list/status responses select document metadata without returning `fileUrl`.
- **PASS** — Document retrieval requires authentication; ADMIN users are allowed, and a user whose normalized email matches the application email is allowed as its owner. Responses are attachment-only with `private, no-store` and `nosniff`.
- **PASS** — A read-only count against the currently configured Neon database found **zero** `MembershipDocument` rows. This establishes that this particular database has no legacy document URLs; it does not verify other environments.
- **PASS** — `npx prisma validate` reports the current Prisma schema is valid.

## Prisma migrations

This is a repository/schema review only. The previous report recorded that two migrations were applied and four pending on its then-configured Neon target; that target was not identified as production or staging. No database connection or migration status query was made for this update. The seventh folder below was added afterward and has not been applied.

| Order | Exact migration folder | Tables, columns, indexes and constraints | Dependencies and compatibility |
|---:|---|---|---|
| 1 | `20261104202832_init` | Creates `User` (`id,email,passwordHash,name,role,phone,companyId,createdAt,updatedAt`); `Company` (`id,name,membershipNo,sector,logo,address,website,contactEmail,contactPhone,productsServices,description,establishedYear,employeeCount,isPublic,status,validUntil,createdAt,updatedAt`); `MembershipApplication` (`id,referenceNo,companyName,companyAddress,industryType,registrationDetails,representativeName,representativeDesignation,email,phone,businessDescription,status,adminRemarks,paymentLink,paymentStatus,membershipFee,companyId,createdAt,updatedAt`); `MembershipDocument` (`id,applicationId,docType,fileName,fileUrl,fileSize,uploadedAt`); `Event` (`id,title,slug,bannerImage,description,date,startTime,endTime,venue,registrationFee,registrationClosingDate,maxCapacity,maxParticipantsPerCompany,highlights,organizerInfo,isPublicVisible,isParticipantNamesPublic,status,createdAt,updatedAt`); `EventRegistration` (`id,eventId,companyId,registeredByUserId,totalAmount,paymentStatus,createdAt`); `EventParticipant` (`id,registrationId,fullName,designation,email,phone,createdAt`); `Program` (`id,title,category,description,schedule,location,fee,targetAudience,status,pastRecords,image,createdAt,updatedAt`); `Resource` (`id,title,description,category,fileType,fileUrl,fileSize,isMemberOnly,publishDate,downloadCount,createdAt,updatedAt`); `ContactInquiry` (`id,inquiryNo,fullName,companyName,userType,email,phone,category,subject,message,attachmentUrl,status,adminResponse,respondedAt,createdAt,updatedAt`); `Opportunity` (`id,title,companyId,opportunityType,industrySector,location,employmentType,description,responsibilities,qualifications,skills,experience,salaryRange,vacancies,applicationOpeningDate,applicationDeadline,status,createdAt,updatedAt`); `JobApplication` (`id,opportunityId,applicantName,email,phone,experienceYears,qualifications,resumeUrl,additionalInfo,status,appliedAt`); `NetworkingInquiry` (`id,senderCompanyId,recipientCompanyId,subject,message,attachmentUrl,status,createdAt`); `Supplier` (`id,name,category,products,services,location,contactEmail,contactPhone,isVerified,createdAt`); `Grievance` (`id,referenceNo,companyId,submittedByUserId,category,subject,description,attachmentUrl,status,assignedTo,adminNotes,adminResponse,resolvedAt,createdAt,updatedAt`); `Notification` (`id,userId,recipientRole,title,message,link,isRead,createdAt`); `Announcement` (`id,title,content,priority,publishedAt,expiresAt,isActive,createdAt`); `AuditLog` (`id,action,performedBy,details,timestamp`); and `SiteContent` (`id,key,value,updatedAt`). Every table has its named primary key. Unique indexes: `User.email`, `Company.membershipNo`, `MembershipApplication.referenceNo`, `Event.slug`, `ContactInquiry.inquiryNo`, `Grievance.referenceNo`, `SiteContent.key`. Foreign keys: User→Company (`SET NULL`); MembershipDocument→MembershipApplication (`CASCADE`); EventRegistration→Event/Company (`CASCADE`) and User (`RESTRICT`); EventParticipant→EventRegistration (`CASCADE`); Opportunity→Company (`CASCADE`); JobApplication→Opportunity (`CASCADE`); NetworkingInquiry→sender/recipient Company (`CASCADE`); Grievance→Company (`CASCADE`) and User (`RESTRICT`); Notification→User (`CASCADE`). | Base of the chain; no earlier dependency. **PASS for an empty database.** It is not rerunnable over existing tables: existing deployments must have this migration correctly recorded/baselined. It contains no `DROP`/`DELETE`; running it unbaselined against an existing schema fails on duplicate objects rather than safely reconciling them. |
| 2 | `20261121000000_add_translation_cache` | Creates `Translation` (`id,key,language,sourceText,translatedText,sourceHash,model,createdAt,updatedAt`); primary key `id`; indexes on `language` and `sourceHash`; unique index `(key,language)`. | No FK dependency on init, but ordered after it. **PASS for fresh migration order.** Safe when applied once via migration history; it is not idempotent if the table/indexes already exist but are unrecorded. No existing translation rows are altered or deleted. |
| 3 | `20261204212500_add_cms_media_and_translation_review` | Alters `SiteContent`: nullable `title`, `updatedBy`; `section TEXT NOT NULL DEFAULT 'GENERAL'`; `isPublished BOOLEAN NOT NULL DEFAULT true`. Alters `Translation`: `reviewStatus TEXT NOT NULL DEFAULT 'AUTO'`, nullable `reviewedText`, `reviewedBy`, `reviewedAt`. Alters `Announcement`: nullable `imageUrl`. Creates `MediaAsset` (`id,key,url,pathname,originalName,mimeType,size,altText,isRemoved,uploadedBy,createdAt,updatedAt`), PK `id`, indexes `key` and `isRemoved`. | Depends on init (`SiteContent`, `Announcement`) and migration 2 (`Translation`). **PASS structurally for fresh order.** Defaults backfill existing content/translation rows without overwriting their existing values; nullable additions preserve rows. Not rerunnable if columns or `MediaAsset` already exist but are not recorded in migration history. |
| 4 | `20261204214700_add_profile_images` | Alters `User`: nullable `profileImageUrl TEXT` and `profileImageAssetId TEXT`; no new indexes or constraints. | Depends on init (`User`). **PASS structurally for fresh order.** Nullable additions preserve existing users. `profileImageAssetId` is intentionally a scalar, not a relation. Fails if these columns already exist but the migration is unrecorded. |
| 5 | `20261204215700_add_auth_verification_tokens` | Alters `User`: `emailVerified BOOLEAN NOT NULL DEFAULT true`, `passwordSetupComplete BOOLEAN NOT NULL DEFAULT true`. Creates `AuthToken` (`id,userId,purpose,tokenHash,expiresAt,usedAt,createdAt`), PK `id`, unique index `tokenHash`, indexes `(userId,purpose)` and `(purpose,expiresAt)`, FK `userId→User.id` with `ON DELETE CASCADE ON UPDATE CASCADE`. | Depends on init (`User`). **PASS structurally for fresh order.** `true` defaults preserve access for existing accounts. Deleting a user intentionally cascades only its auth-token rows. Not rerunnable if columns/table/indexes exist but are not recorded. |
| 6 | `20261204220600_add_membership_application_gstin` | Alters `MembershipApplication`: nullable `gstin TEXT`; no index or constraint. | Depends on init (`MembershipApplication`). **PASS structurally for fresh order.** Nullable additive change preserves existing applications. Fails if the column already exists but migration is unrecorded. |
| 7 | `20261205120000_add_api_rate_limit` | Creates `ApiRateLimit` (`ip TEXT,endpoint TEXT,count INTEGER NOT NULL DEFAULT 1,expiresAt TIMESTAMP(3)`); composite PK `(ip,endpoint)`; index `expiresAt`. Uses `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`. | Standalone. **PASS for fresh migration structure.** Does not delete/rewrite rows in a compatible table. The `IF NOT EXISTS` clauses do not validate or repair a pre-existing table with missing/wrong columns, a different key, or a conflicting index definition; inspect such a table on an isolated copy before applying. |

### Migration history and schema consistency

- **PASS — Names/order:** Seven unique migration folders, with unique sortable timestamps in dependency order. The PostgreSQL migration lock matches the Prisma datasource. No duplicate folder or missing migration file was found.
- **PASS — Checked-in schema comparison:** The current models/fields/defaults/indexes/relations match the DDL across the seven folders: `SiteContent`, `Translation`, `Announcement`, `MediaAsset`, `User`, `AuthToken`, `MembershipApplication`, and `ApiRateLimit` additions are represented. `profileImageAssetId` has no FK in either schema or SQL. `npx prisma validate` passed during this read-only audit.
- **NEEDS TESTING — Physical-schema drift:** No database was contacted. The report's earlier migration-status observation (two applied, four pending) is historical and its database identity was unverified. Confirm the current staging copy's `_prisma_migrations` entries and physical columns/constraints before deployment.
- **NEEDS TESTING — Existing `ApiRateLimit`:** Its existence/shape/row count on any deployed database is unknown. The migration preserves a compatible table, but `IF NOT EXISTS` alone cannot reconcile an incompatible out-of-band table.
- **NO DATA-LOSS STATEMENT:** None of the seven checked-in SQL files contains `DROP` or `DELETE`. This does not make an unbaselined migration safe to run over existing objects: several migrations use non-idempotent `CREATE`/`ADD COLUMN` statements and can stop on duplicate objects.

## Environment variables

The table below is the **historical key-name-presence snapshot from the initial audit**; values were not inspected then and have not been inspected in this read-only audit. It is not proof that a configured value is valid. Vercel Preview/Production values remain unverified.

| Variable | Purpose | `.env.example` | Local key presence | Finding |
|---|---|---:|---:|---|
| `DATABASE_URL` | Prisma pooled PostgreSQL connection. | Listed | Present | **NEEDS CONFIGURATION** — provide a dedicated staging database URL in Preview, not the production URL. |
| `JWT_SECRET` | Signs the application session token. | Listed | Present | **NEEDS CONFIGURATION** — set an independent staging secret. |
| `NEXTAUTH_SECRET` | Listed as an auth secret. No current source consumer was found; the app’s session code uses `JWT_SECRET`. | Listed | Present | **PASS** — not currently required by the inspected runtime code; confirm whether it is legacy before removing it from documentation. |
| `NEXT_PUBLIC_SITE_URL` | Builds verification/reset links and validates the private upload origin. | Listed | Present | **NEEDS CONFIGURATION** — must be the exact staging HTTPS origin. Its current value was not checked. |
| `DIRECT_URL` | Prisma datasource direct connection used for migrations. | **Missing** | Present | **NEEDS CONFIGURATION** — add its name/purpose to `.env.example` and set a staging-only direct URL. |
| `EMAIL_PROVIDER` | Email provider selector; source only accepts `resend`. | Listed | Present | **NEEDS CONFIGURATION** — value was not inspected; set to the supported Resend provider in staging. |
| `EMAIL_API_KEY` | Resend API credential. | Listed | Present | **NEEDS CONFIGURATION** — value and provider account were not verified; use a staging-appropriate key. |
| `EMAIL_FROM` | Verified sender address required by the email service. | Listed | **Absent** | **BLOCKER for email workflows** until configured with a sender authorized by Resend. |
| `EMAIL_FROM_NAME` | Optional sender display name; code has an HIA default. | Listed | Absent | **PASS** — optional; configure if a staging-specific display name is desired. |
| `EMAIL_VERIFICATION_TTL_HOURS` | Verification-token lifetime; code defaults to 24 hours and bounds values. | Listed | Absent | **PASS** — optional default is available; verify the chosen staging policy. |
| `PASSWORD_SETUP_TTL_MINUTES` | Password-setup token lifetime; code defaults to 30 minutes. | Listed | Absent | **PASS** — optional default is available. |
| `PASSWORD_RESET_TTL_MINUTES` | Reset-token lifetime; code defaults to 30 minutes. | Listed | Absent | **PASS** — optional default is available. |
| `BLOB_READ_WRITE_TOKEN` | Public CMS images and profile pictures. | Listed | **Absent** | **NEEDS CONFIGURATION** — public media/profile upload routes return 503 without it. Use a staging store/token, not production. |
| `PRIVATE_BLOB_READ_WRITE_TOKEN` | Private membership-document uploads and reads. | Listed | **Absent** | **BLOCKER for membership document tests** until a dedicated Private Blob store/token is configured. Do not reuse the public token. |
| `GEMINI_API_KEY` | Required by the translation service for Gemini calls. | **Missing** | Present | **NEEDS CONFIGURATION** — add to `.env.example`; use a staging key/configuration. The current key value was not checked. |
| `GEMINI_MODEL` | Optional Gemini model override; source has a default. | **Missing** | Present in `.env.local` | **PASS** — optional; document it for reproducibility. |
| `PAYMENT_GATEWAY_MODE` | Payment configuration placeholder. | Listed | Present | **NEEDS TESTING** — no source reference was found in the inspected application code; verify whether this is unused or a missing integration. |
| `PAYMENT_API_KEY` | Payment credential placeholder. | Listed | Present | **NEEDS TESTING** — no source reference was found; do not treat as an active payment integration. |
| `PAYMENT_API_SECRET` | Payment credential placeholder. | Listed | Present | **NEEDS TESTING** — no source reference was found; do not treat as an active payment integration. |
| `SMS_PROVIDER` | SMS configuration placeholder. | Listed | Present | **NEEDS TESTING** — no source reference was found; SMS delivery is not verified. |
| `SMS_API_KEY` | SMS credential placeholder. | Listed | Present | **NEEDS TESTING** — no source reference was found; SMS delivery is not verified. |

`.env.example` should also document `DIRECT_URL`, `GEMINI_API_KEY`, and optionally `GEMINI_MODEL`. The project has no repository-local `.vercel/project.json` or `vercel.json`; Vercel project/environment settings therefore remain unverified.

### Staging checklist — variable names only

No values were read. Set only staging-specific credentials and URLs in the Vercel Preview environment; never copy production values into this report or source control.

| Area | Exact variable names | Staging status |
|---|---|---|
| Next.js site | `NEXT_PUBLIC_SITE_URL` | **NEEDS CONFIGURATION** — exact HTTPS staging origin for auth links and upload-origin validation. |
| Platform-managed runtime | `NODE_ENV`, `VERCEL`, `VERCEL_ENV` | Vercel/Next.js managed. Confirm Preview supplies them. The rate limiter relies on Vercel's platform-overwritten `x-forwarded-for` only when its platform runtime indicator is present; do not accept these values from requests. |
| Neon / Prisma | `DATABASE_URL`, `DIRECT_URL` | **NEEDS CONFIGURATION** — separate staging Neon URLs; pooled runtime URL and direct migration URL. `DIRECT_URL` is used by the Prisma datasource but absent from `.env.example`. |
| Session authentication | `JWT_SECRET` | **NEEDS CONFIGURATION** — separate staging-only secret; source requires at least 32 characters. |
| Legacy auth | `NEXTAUTH_SECRET` | Present in `.env.example`, but no runtime consumer was found; current HIA sessions use `JWT_SECRET`. Not required by inspected application code. |
| Resend email | `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM`, `EMAIL_FROM_NAME` | **NEEDS CONFIGURATION** — select the supported provider; configure a staging key and verified sender. `EMAIL_FROM_NAME` is optional. |
| Auth token expiry | `EMAIL_VERIFICATION_TTL_HOURS`, `PASSWORD_SETUP_TTL_MINUTES`, `PASSWORD_RESET_TTL_MINUTES` | Optional overrides; source defaults and bounds are available. |
| Private documents | `PRIVATE_BLOB_READ_WRITE_TOKEN` | **NEEDS CONFIGURATION** — dedicated private Vercel Blob store/token; do not reuse the public media token. Verify store access mode in Vercel. |
| Public media/profile images | `BLOB_READ_WRITE_TOKEN` | **NEEDS CONFIGURATION** — separate public Vercel Blob store/token. |
| Gemini translation | `GEMINI_API_KEY`, `GEMINI_MODEL` | **NEEDS CONFIGURATION** — key required; model optional with a source default. `GEMINI_API_KEY` and optional `GEMINI_MODEL` are absent from `.env.example`. |
| Unused payment/SMS placeholders | `PAYMENT_GATEWAY_MODE`, `PAYMENT_API_KEY`, `PAYMENT_API_SECRET`, `SMS_PROVIDER`, `SMS_API_KEY` | Listed in `.env.example`; no current source consumers were found. Not required to run the inspected code; do not treat as implemented integrations without separate testing. |

## Private documents and public media

- **PASS — New uploads:** The frontend calls the Blob client with private access. The upload handler uses only `PRIVATE_BLOB_READ_WRITE_TOKEN`, restricts paths and document types, and caps size at 5 MB. The application API re-reads the uploaded object and verifies metadata/content before persistence.
- **PASS — Public/private separation in source:** CMS media (`src/app/api/media/route.ts`) and profile pictures (`src/app/api/profile/route.ts`) explicitly upload with `access: 'public'`; membership document reads use `access: 'private'`.
- **PASS — Retrieval authorization:** `src/app/api/applications/documents/[id]/route.ts` checks ADMIN role or application-email ownership before fetching from private Blob storage.
- **NEEDS CONFIGURATION — Store identity:** The implementation validates the private Blob URL hostname/path and requires a separately named token. This repository cannot establish that the token configured in Vercel actually belongs to a dedicated Private Blob store. Verify the store’s access mode in Vercel and set a separate staging token.
- **PASS — Current database check:** The configured Neon database contained zero membership-document records in a read-only count. Other environments and future uploads still require verification.

## Email and authentication workflows

- **PASS — Source implementation:** Registration creates an unverified applicant, duplicate checks are case-insensitive, token purposes are separated, tokens are hashed and single-use, login blocks unverified/setup-incomplete users, and password reset uses a generic response.
- **PASS — Source implementation:** Verification, password-setup, reset, resend, and login routes use rate limiting. Passwords are bcrypt-hashed; plaintext passwords are not mailed.
- **NEEDS CONFIGURATION — Provider:** `backend/services/authEmailService.ts` requires `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM`, and `NEXT_PUBLIC_SITE_URL`. No environment values were inspected in this audit and Vercel Preview configuration is unavailable here. Live delivery is not confirmed.
- **NEEDS TESTING — Integration:** Existing authentication checks are source/contract tests; no staging test has sent and received verification, setup, resend, or reset email and exercised each token to expiry/reuse.

## Security and data-integrity findings

1. **PASS — Application ownership enforcement (remediated 2026-12-05).** `src/app/api/applications/status/route.ts` now requires authentication and permits only ADMIN access or an APPLICANT/MEMBER whose normalized account email matches the application. A non-owner receives the same 404 as a missing application. `src/app/api/applications/[id]/route.ts` and `src/app/api/applications/route.ts` remain administrator-only; `src/app/api/applications/documents/[id]/route.ts` returns 404 for a non-owner; and membership payment verification/activation at `src/app/api/applications/[id]/pay/route.ts` is now administrator-only. Public sandbox self-activation was removed from the status page; admin activation remains available. `tests/application-authorization-test.cjs` covers the access policy and route wiring. Staging API/E2E verification is still required.
2. **PASS — Rate-limit schema and migration added (2026-12-05).** A new `ApiRateLimit` model and non-destructive migration cover fresh-database provisioning. The code now derives rate-limit identity from Vercel's platform-overwritten, validated `x-forwarded-for` value; it ignores client-controlled `x-real-ip` and forwarding headers outside Vercel. Staging migration and real PostgreSQL behavior remain unverified.
3. **NEEDS CONFIGURATION — Private storage not verifiable.** Configure and verify a dedicated private Blob store/token in Preview before document testing.
4. **NEEDS CONFIGURATION — Email sender not verified.** Configure a staging Resend sender and test delivery; no values or provider settings were inspected here.
5. **NEEDS TESTING — Migration/runtime alignment.** The prior audit reported four app-feature migrations pending on its configured Neon target; the new rate-limit migration is also unapplied. The target's identity was unverified, so do not treat it as staging or production without confirmation.
6. **NEEDS TESTING — Physical-schema drift.** No database was contacted in this audit. Verify migration history, actual columns, indexes, constraints, and any pre-existing rate-limit rows on an isolated staging copy.

## Staging test plan

These are planned tests only; none were run against a database or deployment during this read-only audit.

1. **NEEDS TESTING — Fresh database:** Provision an empty disposable Neon database/branch. Run `npx prisma validate`, then `npx prisma migrate deploy` using staging-only `DATABASE_URL`/`DIRECT_URL`. Confirm all seven migrations are recorded, inspect expected tables/columns/indexes/foreign keys, and run application smoke tests.
2. **NEEDS TESTING — Existing-schema upgrade:** Use an existing staging database or a disposable database populated with synthetic/sanitized test data; never connect to or clone from production. Record row counts for existing content, users, applications, translations, and rate-limit records. Check `_prisma_migrations` and inspect `ApiRateLimit` column definitions, primary key, index, and rows before deploying. Apply only migrations reported pending, in order; compare schema and counts afterward. If objects exist without matching migration records, stop and resolve/baseline on the disposable database—do not rerun creation SQL blindly.
3. **NEEDS TESTING — PostgreSQL rate limiter:** On a dedicated test key/window verify insert, increment, 60 allowed requests and subsequent 429 responses, `Retry-After`, expiration reset, and endpoint separation. Issue concurrent requests from separate app instances and confirm one row/count is atomic. Test forged `x-forwarded-for`/`x-real-ip` values against a Vercel Preview request to confirm the limiter uses the platform-derived IP. Check and document local-memory fallback if the database is unavailable.
4. **NEEDS TESTING — Application access:** Exercise unauthenticated status (`401`), applicant self-read, cross-applicant (`404`), authorized admin listing/detail/update, non-admin admin-route rejection, unauthorized document download (`404`), and payment activation denial for non-admins.
5. **NEEDS CONFIGURATION / TESTING — Private documents:** Configure the dedicated private token/store. Upload exactly the four required document types; test missing/duplicate/invalid files and oversized files; verify owner/admin retrieval, cross-owner denial, and absence of public document URLs.
6. **NEEDS CONFIGURATION / TESTING — Email authentication:** Configure Resend and the staging sender. Test registration, duplicate normalized email, verification delivery/token expiry/reuse, password setup, login, resend, forgot/reset, and admin/member login using synthetic accounts.
7. **NEEDS TESTING — Membership workflow:** Submit synthetic applications, test admin review and status changes, verify payment activation only through authorized admin workflow, and check resulting member role/company/notifications without promoting public registrants.
8. **NEEDS CONFIGURATION / TESTING — English/Kannada, CMS and profile:** Verify locale selection and form/error translations; create/update CMS content and review/correct Kannada; verify cache invalidation; test public CMS images and admin/member profile image upload/replace/remove.
9. **NEEDS TESTING — Final checks:** Run TypeScript, unit/contract suites, browser/API E2E tests and `npm run build`. Do not run `tests/real-functional-test.js`, `tests/announcement-functional-test.js`, or live-Neon portions of `tests/multilingual-test.js` until the test configuration is confirmed to point to a disposable database.

## Staging setup instructions (not performed)

1. **NEEDS CONFIGURATION:** Create a separate Neon project/branch/database for staging, using synthetic data. Do not connect to, clone, or import from production.
2. **NEEDS CONFIGURATION:** Set `DATABASE_URL` (pooled runtime) and `DIRECT_URL` (direct migration connection) for the staging database only.
3. **NEEDS CONFIGURATION:** Add the staging variables from the checklist to Vercel **Preview** only. Keep Production values and scopes untouched. Use an independent `JWT_SECRET`, Resend credentials/sender, public Blob token, private Blob token, Gemini key, and site URL.
4. **NEEDS TESTING:** Verify the Preview deployment is connected to the expected staging project and `VERCEL_ENV` is Preview before running migration commands. Do not print URLs or credentials into logs.
5. **NEEDS TESTING:** Run `npx prisma migrate status` against the confirmed staging target. For a fresh DB, `npx prisma migrate deploy` applies this exact order:
   1. `20261104202832_init`
   2. `20261121000000_add_translation_cache`
   3. `20261204212500_add_cms_media_and_translation_review`
   4. `20261204214700_add_profile_images`
   5. `20261204215700_add_auth_verification_tokens`
   6. `20261204220600_add_membership_application_gstin`
   7. `20261205120000_add_api_rate_limit`
6. **BLOCKER — External exposure:** Do not allow external staging users until migration rehearsal, critical E2E checks, private-store verification, and email delivery are all successful. No production migration, deployment, or push is authorized by this audit.

## Remaining findings and priority

- **PASS:** Seven uniquely named, chronologically ordered migrations are present; checked-in schema additions match the migration DDL; Prisma validation passes. No migration was applied.
- **NEEDS TESTING:** Physical database history/schema is unknown in this audit. The prior two-applied/four-pending status was against an unidentified target; the new seventh migration was not applied. The six other migrations also need a fresh-database run and isolated upgrade rehearsal.
- **NEEDS TESTING:** `ApiRateLimit` migration is idempotent only for a compatible pre-existing table; it does not repair or validate incompatible out-of-band structure.
- **NEEDS CONFIGURATION:** Staging Neon/Vercel Preview variables, both Blob stores, Resend sender, and Gemini configuration are not verified. Add `DIRECT_URL` and `GEMINI_API_KEY` (and optional `GEMINI_MODEL`) to `.env.example`.
- **NEEDS TESTING:** PostgreSQL concurrency/expiry, auth endpoint integration, ownership, private documents, membership workflow, translation, CMS, and profile E2E remain unverified. Existing source tests use mocks/contracts, not a live PostgreSQL database.
- **NEEDS TESTING:** On DB connection failure the rate limiter falls back to process-local memory, so distributed limits are degraded across serverless instances. Decide whether this fallback is acceptable for staging and verify monitoring/behavior.
- **BLOCKER:** External staging exposure must wait for the migration and test sequence above. The existing production database and deployment were not accessed.

## Final answer

**Is fresh-database migration provisioning structurally ready? PASS — the seven-folder migration chain and Prisma schema are consistent by source review and `npx prisma validate`. Has it been proven against PostgreSQL? NO — no database was contacted or migrated.**

**Can staging be exposed externally now? NO.** First configure an isolated staging environment, rehearse the full chain and existing-schema path only on disposable staging, verify Vercel/Blob/Resend configuration, and complete the staged E2E sequence above.
