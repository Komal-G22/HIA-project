# Harohalli Industrial Association (HIA) – Backend Architecture

This directory contains the **server-only backend architecture** for the HIA enterprise portal. It isolates all database operations, authentication flows, authorization guards, validation logic, and business domain services away from the browser frontend.

---

## 📁 Directory Structure & Responsibilities

```
backend/
├── db/                     # Database client initialization
│   ├── client.ts           # PrismaClient singleton with connection logging & server guard
│   └── index.ts            # Database barrel export
│
├── auth/                   # Authentication logic
│   ├── jwt.ts              # JWT signing, verifyToken & getCurrentUser session resolver
│   └── index.ts            # Auth barrel export
│
├── middleware/             # Authorization & role guards
│   ├── rbac.ts             # requireAdmin, requireMember, requireAuth, and AuthorizationError
│   └── index.ts            # Middleware barrel export
│
├── validators/             # Input validation rules
│   ├── rules.ts            # GSTIN, PAN, Indian phone, email, and participant limit checks
│   └── index.ts            # Validators barrel export
│
├── utils/                  # Server-side utilities
│   ├── uploads.ts          # File upload MIME type checking & size limits (10 MB)
│   ├── logger.ts           # Audit logging to relational AuditLog table & operational logger
│   └── index.ts            # Utils barrel export
│
├── api/                    # API route helpers & controllers
│   ├── response.ts         # apiSuccess, apiError, and handleApiError response utilities
│   └── index.ts            # API barrel export
│
└── services/               # Encapsulated Domain Business Logic
    ├── applicationService.ts # Membership enrollment, scrutiny, payment, & HIA ID generation
    ├── eventService.ts       # Event queries, 2-delegate quotas, duplicate check & privacy
    ├── memberService.ts      # Public directory queries, search, sectoral filtering & updates
    ├── grievanceService.ts   # Infrastructure ticket logging, transitions & agency routing
    ├── inquiryService.ts     # Public contact inquiry intake & response handling
    ├── networkingService.ts  # Member-to-member B2B messaging & supplier directory
    ├── opportunityService.ts # Industrial vacancies & candidate job applications
    └── index.ts              # Services barrel export
```

---

## 🔒 Server-Only Protection

All backend modules are protected against accidental client bundling using runtime server guards:
```typescript
if (typeof window !== 'undefined') {
  throw new Error('Server module cannot be loaded in a browser/client environment.');
}
```
Client components should never import directly from `backend/`. Instead, client components interact with backend functionality via Next.js API route handlers in `src/app/api/`.

---

## 🧩 Usage in Next.js API Routes

API route handlers in `src/app/api/` import cleanly from `@/backend`:

```typescript
import { requireAdmin } from '@/backend/middleware';
import { eventService } from '@/backend';
import { apiSuccess, handleApiError } from '@/backend/api';

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const result = await eventService.toggleEventNameVisibility(...);
    return apiSuccess({ success: true, event: result });
  } catch (error) {
    return handleApiError(error);
  }
}
```
