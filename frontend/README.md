# 🏗️ HIA Frontend Architecture

The frontend of **Harohalli Industrial Association (HIA)** is built with a modular, component-driven architecture designed for scalability, maintainability, and a consistent user experience.

It organizes reusable UI components, page-specific sections, interactive forms, dashboard elements, and global styles into clearly defined modules.

---

## 📂 Project Structure

```text
frontend/
│
├── components/
│   │
│   ├── common/                 # Reusable UI primitives
│   │   ├── Badge.tsx
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Modal.tsx
│   │   ├── Input.tsx
│   │   ├── LoadingSpinner.tsx
│   │   ├── Alert.tsx
│   │   └── index.ts
│   │
│   ├── layout/                 # Global navigation and layout
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   ├── PageHeader.tsx
│   │   ├── SectionHeader.tsx
│   │   └── index.ts
│   │
│   ├── home/                   # Homepage components
│   │   ├── HeroBanner.tsx
│   │   ├── StatsCounter.tsx
│   │   ├── AnnouncementTicker.tsx
│   │   ├── UpcomingEventsPreview.tsx
│   │   ├── FeaturedMembers.tsx
│   │   ├── IndustrialGallery.tsx
│   │   └── index.ts
│   │
│   ├── members/                # Membership and directory UI
│   │   ├── MemberCard.tsx
│   │   ├── MemberFilters.tsx
│   │   ├── MemberSidebar.tsx
│   │   ├── MemberHeader.tsx
│   │   └── index.ts
│   │
│   ├── admin/                  # Administration interface
│   │   ├── AdminSidebar.tsx
│   │   ├── AdminHeader.tsx
│   │   └── index.ts
│   │
│   ├── dashboard/              # Shared dashboard widgets
│   │   ├── StatCard.tsx
│   │   ├── ActivityFeed.tsx
│   │   ├── QuickActions.tsx
│   │   └── index.ts
│   │
│   ├── forms/                  # Interactive forms and workflows
│   │   ├── ContactInquiryForm.tsx
│   │   ├── EventRegistrationForm.tsx
│   │   ├── GrievanceSubmissionForm.tsx
│   │   ├── JobApplicationForm.tsx
│   │   ├── MembershipApplicationForm.tsx
│   │   └── index.ts
│   │
│   └── index.ts                # Main component exports
│
└── styles/
    └── globals.css             # Global styles and theme tokens
```

---

## 🧩 Component Architecture

| Module | Responsibility |
|:---|:---|
| `common` | Reusable buttons, cards, inputs, alerts, and UI primitives |
| `layout` | Navigation, footer, page headers, and shared layouts |
| `home` | Homepage banners, statistics, announcements, and galleries |
| `members` | Member directory components and member portal navigation |
| `admin` | Administrator dashboard navigation and layout |
| `dashboard` | Statistics, activity feeds, and quick actions |
| `forms` | Contact, event, grievance, job, and membership workflows |
| `styles` | Global CSS, theme tokens, and custom styling |

---

## 🎨 HIA Design System

The frontend follows a consistent corporate visual identity inspired by HIA's official branding.

| Design Token | Color | Purpose |
|:---|:---|:---|
| Primary Navy | `#0A192F` | Main brand identity |
| Deep Navy | `#0F2444` | Dark surfaces and sections |
| Royal Blue | `#1D4ED8` | Primary interactive elements |
| Secondary Blue | `#2563EB` | Highlights and accents |
| Accent Lime | `#84CC16` | Brand highlights |
| Light Lime | `#A3E635` | Secondary accents |
| Light Blue | `#F0F7FF` | Soft backgrounds |
| White | `#FFFFFF` | Main content surfaces |

**Branding guideline:** Maintain consistent use of the official Harohalli Industrial Association (HIA) identity across the website.

---

## ⚡ Component Usage

Reusable components can be imported into Next.js pages using the project's path aliases and barrel exports.

```tsx
// Common UI components
import { Button, Badge } from '@/frontend/components/common';

// Layout components
import { PageHeader } from '@/frontend/components/layout';

// Member components
import { MemberCard } from '@/frontend/components/members';
```

---

## ✨ Architecture Principles

- **Modularity** — Components are grouped by functionality and responsibility.
- **Reusability** — Shared UI elements can be used across multiple pages.
- **Consistency** — A unified design system maintains visual coherence.
- **Maintainability** — Organized modules make updates and debugging easier.
- **Scalability** — New components and features can be added without disrupting the overall structure.

---

*Harohalli Industrial Association (HIA) — Connecting Industries, Enabling Growth.*