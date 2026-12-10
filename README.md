# 🏭 Harohalli Industrial Association (HIA)

### Official Enterprise Portal & Industrial Management Platform

**Connecting Industries. Enabling Growth. Strengthening Harohalli.**

Welcome to the official repository of the **Harohalli Industrial Association (HIA)** — a modern, full-stack digital platform designed to connect industries, streamline association operations, and strengthen the industrial ecosystem of the KIADB Harohalli Industrial Area, Karnataka.

The platform brings together public industry discovery, digital membership management, event registrations, industrial grievance management, member networking, employment opportunities, and administrative operations in one unified portal.

---

## 🌐 Project Overview

The HIA Enterprise Portal is designed to serve industries across the KIADB Harohalli Industrial Area, including Phases 1, 2, and 3.

It provides a centralized digital ecosystem for:

- Industrial discovery and public member directories.
- Online membership applications and enrollment.
- Member profiles and company information management.
- Events, workshops, and industrial registrations.
- Grievance submission and resolution tracking.
- Business-to-business (B2B) networking.
- Industrial employment and job opportunities.
- Administrative management and website content control.

The platform aims to improve accessibility, transparency, operational efficiency, and communication between the association and its member industries.

---

## ✨ Key Features

### 🏢 Public Website
- Modern, responsive corporate website.
- Industrial information and association overview.
- Public membership directory.
- Company profiles and business information.
- Events, programs, announcements, and resources.
- Contact and membership application facilities.

### 👥 Membership Management
- Online membership application workflow.
- Application scrutiny and approval process.
- Membership status management.
- Company profile creation and updates.
- Membership directory with search and sector filters.
- Public visibility controls for member companies.

### 📅 Events & Programs
- Event and workshop management.
- Online participant registration.
- Delegate quota management.
- Duplicate registration prevention.
- Event information and registration tracking.
- Attendee privacy controls.

### 🛡️ Industrial Grievance Management
- Online infrastructure grievance submission.
- Grievance reference tracking.
- Status updates and resolution workflow.
- Administrative grievance management.

### 🤝 B2B Networking
- Member-to-member business communication.
- Supplier and business discovery.
- Networking inquiry management.
- Member-focused business collaboration.

### 💼 Employment & Opportunities
- Industrial vacancy management.
- Job opportunity publishing.
- Candidate applications.
- Employment-related information management.

### ⚙️ Administration Console
- Administrative dashboard.
- Membership application management.
- Member directory visibility controls.
- Event and registration management.
- Grievance management.
- Website content management.
- Administrative operations and access control.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, Next.js 15, TypeScript |
| Styling | Tailwind CSS |
| Backend | Next.js API Routes, Node.js |
| Database | PostgreSQL (Neon) |
| ORM | Prisma |
| Authentication | JWT-based authentication and session management |
| AI & Translation | Google Gemini |
| Deployment | Vercel |
| Version Control | Git and GitHub |

---

## 🏗️ Project Architecture

The project follows a modular architecture that separates frontend components, backend business logic, API handlers, and database operations.

```text
HIA/
│
├── backend/                         # Server-side architecture
│   ├── api/                         # API response utilities
│   ├── auth/                        # Authentication and sessions
│   ├── db/                          # Prisma database client
│   ├── middleware/                  # Authorization and RBAC
│   ├── services/                    # Business logic services
│   ├── utils/                       # Server-side utilities
│   └── validators/                  # Input validation
│
├── frontend/                        # Reusable frontend architecture
│   ├── components/
│   │   ├── admin/                   # Admin components
│   │   ├── common/                  # Reusable UI primitives
│   │   ├── dashboard/               # Dashboard widgets
│   │   ├── forms/                   # Interactive forms
│   │   ├── home/                    # Homepage components
│   │   ├── layout/                  # Navigation and layouts
│   │   └── members/                 # Member components
│   │
│   └── styles/
│       └── globals.css              # Global styles and theme
│
├── prisma/                          # Database schema and Prisma setup
│   └── schema.prisma
│
├── public/                          # Static assets and public resources
│
├── src/
│   └── app/
│       ├── (dashboard)/             # Dashboard and authentication pages
│       ├── [locale]/                # Localized public website
│       └── api/                     # API route handlers
│
├── .env.example                     # Environment variable template
├── .gitignore                       # Git ignore configuration
├── package.json                     # Dependencies and scripts
├── package-lock.json                # Dependency lockfile
├── tsconfig.json                    # TypeScript configuration
└── README.md                        # Project documentation
```

*Note: This is a high-level architecture overview. Individual files and additional directories may exist beyond those shown.*

---

## 🎨 Frontend Architecture

The frontend is organized into reusable React components and page-specific modules to maintain consistency and simplify development.

### Component Modules

| Directory | Responsibility |
|---|---|
| `frontend/components/common/` | Buttons, badges, cards, modals, inputs, and alerts |
| `frontend/components/layout/` | Navbar, footer, page headers, and shared layouts |
| `frontend/components/home/` | Homepage banners, statistics, announcements, and galleries |
| `frontend/components/members/` | Member cards, filters, and member navigation |
| `frontend/components/admin/` | Administration navigation and layout |
| `frontend/components/dashboard/` | Statistics, activity feeds, and quick actions |
| `frontend/components/forms/` | Membership, event, inquiry, grievance, and job forms |
| `frontend/styles/` | Global styles and design tokens |

### Frontend Design Principles

- Component reusability.
- Responsive layouts.
- Consistent visual design.
- Modular page organization.
- Maintainable styling.
- Accessible user interactions.

---

## ⚙️ Backend Architecture

The backend contains server-side functionality responsible for authentication, database operations, authorization, validation, and application business logic.

### Backend Modules

| Directory | Responsibility |
|---|---|
| `backend/db/` | Prisma client initialization |
| `backend/auth/` | JWT authentication and session handling |
| `backend/middleware/` | Role-based access control |
| `backend/validators/` | Input and business data validation |
| `backend/utils/` | File upload validation and logging |
| `backend/api/` | Standardized API responses |
| `backend/services/` | Application-specific business logic |

### Business Services

The service layer organizes functionality into dedicated modules:

- `applicationService.ts` — Membership enrollment, application scrutiny, and payment workflows.
- `eventService.ts` — Event queries, registrations, delegate quotas, and attendee privacy.
- `memberService.ts` — Public member directory, search, filtering, and company profile updates.
- `grievanceService.ts` — Industrial grievance tracking and resolution workflows.
- `inquiryService.ts` — Public inquiry handling and response management.
- `networkingService.ts` — B2B messaging and supplier directory operations.
- `opportunityService.ts` — Industrial vacancies and job application management.

### Security Principles

- Server-side database access.
- Authentication and authorization checks.
- Role-based access control.
- Input validation.
- Protected administrative operations.
- Separation of frontend and backend responsibilities.

Client components should communicate with backend functionality through supported API routes rather than directly importing server-only modules.

---

## 🗄️ Database Architecture

The application uses **PostgreSQL with Prisma ORM**, with the database hosted on Neon.

Prisma provides structured database access and type-safe queries.

### Core Database Domains

| Domain | Description |
|---|---|
| Users | Authentication, accounts, and user roles |
| Companies | Member companies and business profiles |
| Membership Applications | Membership enrollment and verification |
| Events | Events, registrations, and participants |
| Programs | Training and industrial development programs |
| Resources | Association documents and resources |
| Contact Inquiries | Public inquiries and communication |
| Grievances | Infrastructure complaints and tracking |
| Opportunities | Industrial vacancies and job applications |
| Networking | B2B inquiries and supplier information |
| Notifications | Platform notifications and announcements |
| Audit Logs | Administrative and operational activity |
| Site Content | Website content management |

---

## 🔐 Authentication & Authorization

The platform uses server-side authentication and role-based access control to manage access to protected features.

### User Roles

| Role | Access |
|---|---|
| ADMIN | Administrative dashboard and management operations |
| MEMBER | Member dashboard and authorized member services |
| APPLICANT | Membership application and application status |

### Security Considerations

- Protected authentication routes.
- Server-side role verification.
- Restricted administrative functionality.
- Secure session handling.
- Environment-based secret management.

**Demonstration credentials are intentionally not published in this repository.** Access requires authorized account credentials.

---

## 🌍 Multilingual Support

The HIA website supports multiple languages to improve accessibility for its users.

Supported languages:

- English
- Kannada
- Hindi
- Tamil
- Telugu

The translation system uses Google Gemini for supported translation workflows.

---

## 🎨 HIA Design System

The website follows a consistent corporate identity based on HIA branding.

| Design Token | Color | Usage |
|---|---|---|
| Primary Navy | `#0A192F` | Main brand identity |
| Deep Navy | `#0F2444` | Dark sections and surfaces |
| Royal Blue | `#1D4ED8` | Primary interactive elements |
| Secondary Blue | `#2563EB` | Highlights and accents |
| Accent Lime | `#84CC16` | Brand highlights |
| Light Lime | `#A3E635` | Secondary accents |
| Light Blue | `#F0F7FF` | Background surfaces |
| White | `#FFFFFF` | Main content backgrounds |

**Branding guideline:** Maintain consistent use of the official Harohalli Industrial Association identity throughout the platform.

---

## 🚀 Getting Started

Follow these instructions to set up the project locally.

### Prerequisites

Make sure the following tools are installed:

- Node.js
- npm
- Git
- PostgreSQL database access

### 1. Clone the Repository

```bash
git clone https://github.com/Komal-G22/HIA-project.git
```

### 2. Navigate to the Project

```bash
cd HIA-project
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a local `.env` file using `.env.example` as a reference.

Configure the required values, including:

```env
DATABASE_URL="your_postgresql_connection_string"
JWT_SECRET="your_secure_secret"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

Other environment variables may be required depending on the enabled integrations and application features.

**Important:** Never commit `.env` files, API keys, database credentials, or authentication secrets to GitHub.

### 5. Generate Prisma Client

```bash
npx prisma generate
```

### 6. Start the Development Server

```bash
npm run dev
```

### 7. Open the Application

Visit:

```text
http://localhost:3000
```

*Database schema changes should only be applied after verifying the target database and reviewing the required migration or schema-update procedure. Do not run production database commands as part of routine local setup.*

---

## 🧪 Development & Verification

Useful development commands:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Start the production server |
| `npx tsc --noEmit` | Check TypeScript errors |
| `npx prisma generate` | Generate Prisma Client |

Run only the verification scripts and database setup commands that are present and configured in the repository.

---

## ☁️ Deployment

The project uses Vercel for deployment.

Typical deployment workflow:

1. Push approved changes to the GitHub repository.
2. Vercel detects the connected GitHub branch.
3. The deployment build runs.
4. Review the build and deployment logs.
5. Verify the production website after deployment.

Production environment variables must be configured securely in the deployment environment.

---

## 🔒 Repository Security

Security is an important part of the HIA platform.

Please follow these guidelines:

- Never publish passwords or demonstration credentials.
- Never commit `.env` files.
- Never expose database connection strings.
- Never publish API keys, JWT secrets, or access tokens.
- Keep private member information out of public documentation.
- Use authorized access for administrative operations.
- Review code changes before merging into the production branch.

---

## 📌 Project Goals

The HIA Enterprise Portal aims to:

- Digitize association operations.
- Simplify membership management.
- Improve industrial communication.
- Strengthen business collaboration.
- Improve access to industrial opportunities.
- Provide a centralized digital platform for member industries.
- Support the long-term digital growth of the Harohalli industrial ecosystem.

---

## 👨‍💻 Development & Contributions

This project is maintained through Git and GitHub.

Repository: [HIA-project](https://github.com/Komal-G22/HIA-project)

Contributions and improvements should follow the existing project architecture, coding conventions, and security practices.

---

## 🏭 About Harohalli Industrial Association

**Harohalli Industrial Association (HIA)** represents and supports the industrial community in the Harohalli industrial area of Karnataka.

The digital portal is intended to strengthen industry connectivity, improve access to association services, and support a more connected industrial ecosystem.

---

<div align="center">

### HAROHALLI INDUSTRIAL ASSOCIATION

**Connecting Industries. Enabling Growth.**

*Building a Stronger Harohalli Industrial Community.*

</div>