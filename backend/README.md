# ⚙️ HIA Backend Architecture

The backend of **Harohalli Industrial Association (HIA)** powers the platform's core business logic, authentication, authorization, database operations, validation, and API services.

Built around a modular, service-oriented architecture, it separates server-side responsibilities from the frontend to improve security, maintainability, and scalability.

---

## 📂 Project Structure

```text
backend/
│
├── db/                         # Database client initialization
│   ├── client.ts               # PrismaClient singleton and connection handling
│   └── index.ts                # Database exports
│
├── auth/                       # Authentication and session management
│   ├── jwt.ts                  # JWT signing, verification, and session resolution
│   └── index.ts                # Authentication exports
│
├── middleware/                 # Authorization and access control
│   ├── rbac.ts                 # Role-based access control and authorization guards
│   └── index.ts                # Middleware exports
│
├── validators/                 # Input validation
│   ├── rules.ts                # GSTIN, PAN, phone, email, and participant validation
│   └── index.ts                # Validator exports
│
├── utils/                      # Server-side utilities
│   ├── uploads.ts              # Upload MIME type and file size validation
│   ├── logger.ts               # Audit logging and operational logging
│   └── index.ts                # Utility exports
│
├── api/                        # API response helpers
│   ├── response.ts             # Success, error, and exception response handling
│   └── index.ts                # API exports
│
└── services/                   # Domain-specific business logic
    ├── applicationService.ts   # Membership enrollment, scrutiny, payment, and HIA ID
    ├── eventService.ts         # Event queries, delegate quotas, and duplicate checks
    ├── memberService.ts        # Member directory, search, filters, and profile updates
    ├── grievanceService.ts    # Grievance tracking and agency routing
    ├── inquiryService.ts       # Contact inquiries and response handling
    ├── networkingService.ts    # B2B messaging and supplier directory
    ├── opportunityService.ts   # Industrial vacancies and job applications
    └── index.ts                # Service exports
```

---

## 🧩 Backend Modules

| Module | Responsibility |
|:---|:---|
| `db` | Prisma database client initialization and management |
| `auth` | JWT authentication and session resolution |
| `middleware` | Role-based access control and authorization |
| `validators` | Validation of user inputs and business data |
| `utils` | File upload validation, audit logs, and utilities |
| `api` | Standardized API success and error responses |
| `services` | Encapsulated business logic for HIA platform features |

---

## 🔒 Server-Side Security

The backend is designed to keep sensitive operations exclusively on the server.

**Server-only protection**

Backend modules use runtime checks to prevent accidental browser-side execution:

```typescript
if (typeof window !== 'undefined') {
  throw new Error(
    'Server module cannot be loaded in a browser/client environment.'
  );
}
```

**Client-server communication**

- Client components should not directly import backend modules.
- Database operations and business logic remain server-side.
- Client components communicate through Next.js API route handlers.
- Authentication and role-based authorization are handled by server-side guards.

---

## 🔌 API Integration

Next.js API route handlers in `src/app/api/` use backend modules through the project's path aliases.

Example:

```typescript
import { requireAdmin } from '@/backend/middleware';
import { eventService } from '@/backend';
import { apiSuccess, handleApiError } from '@/backend/api';

export async function POST(req: Request) {
  try {
    await requireAdmin();

    const result =
      await eventService.toggleEventNameVisibility(...);

    return apiSuccess({
      success: true,
      event: result
    });
  } catch (error) {
    return handleApiError(error);
  }
}
```

---

## 🏛️ Architecture Principles

- **Separation of Concerns** — Backend and frontend responsibilities remain separated.
- **Modularity** — Authentication, validation, utilities, and business logic have dedicated modules.
- **Security** — Server-side authorization protects restricted operations.
- **Reusability** — Shared services and utilities reduce duplicated logic.
- **Consistency** — Standardized API responses simplify error handling.
- **Maintainability** — Organized service modules make future enhancements easier.

---

*Harohalli Industrial Association (HIA) — Connecting Industries, Enabling Growth.*