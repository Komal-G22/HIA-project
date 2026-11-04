# Harohalli Industrial Association (HIA) – Official Enterprise Portal

Welcome to the official, full-stack website and enterprise management portal for the **Harohalli Industrial Association (HIA)**.

This portal serves over 450 member industries in the KIADB Harohalli Industrial Area (Phases 1, 2, and 3), Ramanagara District, Karnataka. It delivers public discovery, statutory membership enrollment workflows, event registrations with strict participant quotas, an industrial grievance portal, a members-only B2B networking hub, employment opportunities, and an executive administration console.

---

## 🏗️ Architectural Overview & Structure

The project is structured according to clean architecture principles for **Next.js 14 App Router**, clearly segregating browser/client frontend components from server-only backend services, database operations, and utilities.

```
HIA/
├── prisma/                          # Database Domain
│   ├── dev.db                       # Relational SQLite database
│   ├── schema.prisma                # Relational Prisma schema
│   └── seed.js                      # Harohalli industries & demo seeding script
│
├── src/
│   ├── app/                         # Pages & API Routing (Next.js 14 App Router)
│   │   ├── (public pages)           # /, /about, /industries, /members, /events, /programs,
│   │   │                            # /resources, /opportunities, /contact, /join, /auth
│   │   ├── member/                  # Member Portal (/member/*)
│   │   ├── admin/                   # Secretariat Admin Console (/admin/*)
│   │   └── api/                     # REST API Route Handlers (/api/*)
│   │
│   ├── components/                  # Frontend UI & Layout Architecture
│   │   ├── ui/                      # Reusable UI primitives (Button, Badge, Card, Modal, Input, etc.)
│   │   ├── layout/                  # Navigation & branding (Navbar, Footer, PageHeader, SectionHeader)
│   │   ├── forms/                   # Dedicated workflow forms (EventRegistration, Grievance, Inquiry, etc.)
│   │   ├── dashboard/               # Reusable analytics components (StatCard, ActivityFeed, QuickActions)
│   │   ├── member/                  # Member portal layout components (MemberSidebar, MemberHeader)
│   │   └── admin/                   # Admin portal layout components (AdminSidebar, AdminHeader)
│   │
│   ├── server/                      # Server-Only Backend Architecture
│   │   ├── db.ts                    # Prisma Client singleton
│   │   ├── auth.ts                  # JWT token signing, verification & session resolver
│   │   ├── rbac.ts                  # Role-Based Access Control guards (requireAdmin, requireMember)
│   │   ├── validators/              # Server-side validation rules (GSTIN, PAN, participant limit)
│   │   ├── services/                # Encapsulated business logic:
│   │   │   ├── applicationService.ts # Onboarding, scrutiny & HIA membership number generation
│   │   │   ├── eventService.ts       # Event queries, 2-delegate quotas & attendee privacy
│   │   │   ├── memberService.ts      # Public directory queries, search, sector filters
│   │   │   ├── grievanceService.ts   # Infrastructure ticket lodging, status transitions
│   │   │   ├── inquiryService.ts     # Contact desk routing & response management
│   │   │   ├── networkingService.ts  # B2B messaging & supplier matchmaking
│   │   │   └── opportunityService.ts # Industrial vacancies & job application processing
│   │   └── utils/
│   │       ├── uploads.ts           # File upload MIME & size validation
│   │       └── logger.ts            # Audit trail & server logger
│   │
│   └── lib/                         # Shared Utilities & Compatibility Bridge
│       ├── utils.ts                 # Client/server safe formatters (cn, formatCurrency, formatDate)
│       ├── auth.ts                  # Backward-compatible re-export from server/auth
│       ├── prisma.ts                # Backward-compatible re-export from server/db
│       └── server/                  # Barrel export for server services
│
├── .env                             # Local environment variables
├── .env.example                     # Environment variables template
├── .gitignore                       # Git ignore rules for Next.js, Node & build cache
├── package.json                     # Dependencies & scripts
├── test-e2e.js                      # Automated 23-point verification test suite
├── tailwind.config.js               # Corporate branding color palette
└── tsconfig.json                    # TypeScript compiler configuration
```

---

## 🎨 Design System & Corporate Branding

The visual language follows modern industrial corporate design standards:
- **Primary Color:** Dark Navy Blue (`#0A192F` / `#0F2444`)
- **Secondary Color:** Royal Blue (`#1D4ED8` / `#2563EB`)
- **Accent Color:** Lime Green (`#84CC16` / `#A3E635`)
- **Backgrounds:** Clean White (`#FFFFFF`) and Light Blue (`#F0F7FF`)
- **Brand Integrity:** Exclusively branded as **Harohalli Industrial Association (HIA)** (no mentions of BIA or AIA).

---

## 💻 Frontend Architecture

The frontend is built with React 18, Next.js 14 App Router, and Tailwind CSS:
1. **Pages & Routing (`src/app/`):**
   - **Public Pages:** `/`, `/about`, `/industries`, `/members`, `/members/[id]`, `/events`, `/events/[id]`, `/programs`, `/resources`, `/opportunities`, `/opportunities/[id]`, `/contact`, `/join`, `/application-status`, `/auth`.
   - **Member Portal (`/member`):** Dashboard, company profile, registrations, invoices, grievances, B2B networking desk, job management, and confidential resources.
   - **Admin Console (`/admin`):** Executive overview, application scrutiny, member directory controls, event management with attendee privacy toggle, grievance redressal, and CMS content editor.
2. **Reusable UI Primitives (`src/components/ui/`):**
   - `Button`: Primary, secondary, accent, outline, and danger buttons with loading states.
   - `Badge`: Status badges for membership, grievance, and payment statuses.
   - `Card`: Semantic container cards with header, content, and footer subdivisions.
   - `Modal`: Accessible backdrop dialogs with Escape key and focus containment.
   - `Input`: Accessible input fields with validation error displays and helper text.
   - `LoadingSpinner`: Accessible loading states.
   - `Alert`: Alert banners for success, info, warning, and error states.
3. **Layout Components (`src/components/layout/`):**
   - `Navbar`: Global sticky navigation with dropdown menus, mobile drawer, and session indicator.
   - `Footer`: Official association footer with secretariat coordinates and statutory disclaimer.
   - `PageHeader`: Standardized hero header with breadcrumb navigation.
   - `SectionHeader`: Section titles with lime badge accents.
4. **Interactive Workflow Forms (`src/components/forms/`):**
   - `ContactInquiryForm`: Inquiry submission with auto-selected categories.
   - `EventRegistrationForm`: 2-delegate registration form with capacity and duplicate validation.
   - `GrievanceSubmissionForm`: Infrastructure ticket submission with reference tracking.
   - `JobApplicationForm`: Candidate application with resume and qualification fields.
   - `MembershipApplicationForm`: Multi-section membership application with statutory documents.
5. **Dashboard Widgets (`src/components/dashboard/`):**
   - `StatCard`: KPI metric cards with trend indicators.
   - `ActivityFeed`: Recent association milestones and audit timeline.
   - `QuickActions`: Role-specific shortcut cards.
6. **Portal Chrome (`src/components/member/` & `src/components/admin/`):**
   - `MemberSidebar` & `MemberHeader`: Member navigation shell.
   - `AdminSidebar` & `AdminHeader`: Admin navigation shell.

---

## ⚙️ Backend Architecture

The backend isolates server logic into distinct, maintainable modules:
1. **API Route Handlers (`src/app/api/`):**
   - Clean, lightweight HTTP controllers handling request validation, invoking domain services, and returning JSON responses.
2. **Authentication & Session (`src/server/auth.ts`):**
   - Issues 7-day signed JWT tokens stored in HTTP-only `hia_session` cookies.
   - Verifies session tokens against the SQLite database on each request.
3. **Role-Based Authorization (`src/server/rbac.ts`):**
   - Guards endpoints with typed helper functions: `requireAdmin()`, `requireMember()`, and `requireAuth()`.
4. **Domain Services (`src/server/services/`):**
   - `applicationService`: Manages onboarding, reviews, and converts paid applications into active member companies with `HIA-2026-XXXX` numbers.
   - `eventService`: Enforces 2-participant limits per company, verifies registration capacity, checks duplicates, and toggles attendee visibility.
   - `memberService`: Handles directory queries, search, sectoral filtering, and company profile updates.
   - `grievanceService`: Dockets infrastructure complaints (`GRV-2026-XXXX`) and manages status escalation (Submitted -> In Progress -> Resolved).
   - `inquiryService`: Processes public inquiries (`INQ-2026-XXXX`) across 5 departments.
   - `networkingService`: Facilitates member-to-member B2B messaging and supplier directory.
   - `opportunityService`: Manages industrial recruitment notices and job applications.
5. **Validation (`src/server/validators/`):**
   - Validates Indian GSTIN, PAN, phone numbers, email addresses, and event participant limits.
6. **File Upload Simulation (`src/server/utils/uploads.ts`):**
   - Validates file MIME types, enforces 10 MB limits, and generates secure storage paths.
7. **Audit Logging (`src/server/utils/logger.ts`):**
   - Records all administrative and member actions in the relational `AuditLog` table.

---

## 🗄️ Database Architecture

The database uses **Prisma ORM** with **SQLite** (`prisma/dev.db`):
- **Core Entities:**
  - `User`: Accounts with role-based access (`ADMIN`, `MEMBER`, `APPLICANT`).
  - `Company`: Member enterprises with membership numbers, sectors, and public contact information.
  - `MembershipApplication` & `MembershipDocument`: Statutory onboarding applications and verification documents.
  - `Event`, `EventRegistration` & `EventParticipant`: Conclaves and workshops supporting multi-delegate registrations.
  - `Program`: Training and skill development programs.
  - `Resource`: Policy documents and circulars with public vs. member-only download flags.
  - `ContactInquiry`: Public service desk inquiries.
  - `Opportunity` & `JobApplication`: Recruitment and industrial procurement notices.
  - `NetworkingInquiry` & `Supplier`: B2B private inquiries and verified vendor listings.
  - `Grievance`: Infrastructure tickets with agency assignment and resolution tracking.
  - `Notification`, `Announcement`, `AuditLog`, `SiteContent`: Communication feeds and audit tracking.

---

## 🔑 Demonstration Accounts

The database comes pre-seeded with realistic sample accounts:

| Role | Email | Password | Access Level |
|---|---|---|---|
| **Administrator** | `admin@hia.org` | `admin123` | Full Admin Console (`/admin`) |
| **Active Member** | `member@abcmanufacturing.com` | `member123` | ABC Manufacturing Pvt. Ltd. (`/member`) |
| **Active Member** | `contact@harohalliengineering.com` | `member123` | Harohalli Engineering Works (`/member`) |
| **Applicant** | `applicant@newtechind.com` | `applicant123` | NewTech Automation (`/application-status`) |

*(One-click quick-fill buttons are available on the Login page at `/auth`).*

---

## 🛠️ Environment Variables

The project requires the following environment variables (defined in `.env` and documented in `.env.example`):

| Variable Name | Purpose | Example / Default |
|---|---|---|
| `DATABASE_URL` | SQLite database connection URL | `"file:./dev.db"` |
| `JWT_SECRET` | Secret key for signing session tokens | Secure token string |
| `NEXTAUTH_URL` | Application root URL | `"http://localhost:3000"` |
| `NEXTAUTH_SECRET` | NextAuth compatibility secret | Secure secret string |
| `NEXT_PUBLIC_SITE_URL`| Public canonical URL for meta tags | `"http://localhost:3000"` |
| `PAYMENT_GATEWAY_MODE`| Payment gateway driver | `"sandbox"` or `"live"` |
| `SMS_PROVIDER` | Notification SMS provider | `"mock"` or `"twilio"` |
| `EMAIL_PROVIDER` | Notification email provider | `"mock"` or `"resend"` |

---

## 🚀 How to Run the Project

### 1. Installation
Ensure Node.js (v18+) and npm are installed. Install dependencies:
```bash
npm install
```

### 2. Generate Prisma Client
```bash
npx prisma generate
```

### 3. Database Setup (Optional if `dev.db` is already present)
```bash
# Push schema changes to SQLite (preserves data unless --force-reset is passed)
npx prisma db push

# Re-seed sample data if starting with a clean database
npm run db:seed
```

### 4. Run Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

### 5. Build for Production
```bash
npm run build
npm start
```

### 6. Run Automated Verification Tests
```bash
node test-e2e.js
```
Executes all **23 automated tests** covering database seeding, duplicate event registrations, the 2-person participant limit, sandbox fee payment, grievance status escalation, and B2B inquiries.

---

*Harohalli Industrial Association (HIA) — Building a Stronger Harohalli Industrial Community.*
