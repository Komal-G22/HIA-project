# Harohalli Industrial Association (HIA) – Frontend Architecture

This directory houses all **reusable React components, UI primitives, page sections, forms, and styles** for the HIA enterprise website.

---

## 📁 Directory Structure & Responsibilities

```
frontend/
├── components/
│   ├── common/              # Fundamental reusable UI primitives
│   │   ├── Badge.tsx        # Status indicators & badges
│   │   ├── Button.tsx       # Primary, secondary, outline & danger buttons
│   │   ├── Card.tsx         # Semantic card containers & headers
│   │   ├── Modal.tsx        # Accessible backdrop dialog windows
│   │   ├── Input.tsx        # Form input fields with error display
│   │   ├── LoadingSpinner.tsx # Accessible loading indicators
│   │   ├── Alert.tsx        # Feedback banners (success, error, warning, info)
│   │   └── index.ts         # Common primitives barrel export
│   │
│   ├── layout/              # Site-wide layout & chrome
│   │   ├── Navbar.tsx       # Main header with dropdown navigation & auth state
│   │   ├── Footer.tsx       # Corporate association footer with coordinates
│   │   ├── PageHeader.tsx   # Standardized hero headers with breadcrumbs
│   │   ├── SectionHeader.tsx# Section title with lime badge accent
│   │   └── index.ts         # Layout barrel export
│   │
│   ├── home/                # Homepage-specific components
│   │   ├── HeroBanner.tsx   # Hero banner with industrial machinery background
│   │   ├── StatsCounter.tsx # Live metrics counter (members, acres, workforce)
│   │   ├── AnnouncementTicker.tsx # Live notices and circulars alert ticker
│   │   ├── UpcomingEventsPreview.tsx # Conclaves & workshops cards preview
│   │   ├── FeaturedMembers.tsx # Prominent Harohalli enterprises showcase
│   │   ├── IndustrialGallery.tsx # KIADB industrial zones photo gallery
│   │   └── index.ts         # Home components barrel export
│   │
│   ├── members/             # Member-facing directory components
│   │   ├── MemberCard.tsx   # Public member enterprise profile card
│   │   ├── MemberFilters.tsx# Search input and industrial sector dropdown filter
│   │   ├── MemberSidebar.tsx# Member portal navigation sidebar
│   │   ├── MemberHeader.tsx # Mobile top header with drawer toggle
│   │   └── index.ts         # Members barrel export
│   │
│   ├── admin/               # Administrator console chrome
│   │   ├── AdminSidebar.tsx # Executive dashboard navigation sidebar
│   │   ├── AdminHeader.tsx  # Mobile top header with drawer toggle
│   │   └── index.ts         # Admin barrel export
│   │
│   ├── dashboard/           # Shared dashboard widgets
│   │   ├── StatCard.tsx     # KPI summary metric card with trend indicators
│   │   ├── ActivityFeed.tsx # Recent association milestones & audit timeline
│   │   ├── QuickActions.tsx # Shortcut navigation buttons grid
│   │   └── index.ts         # Dashboard barrel export
│   │
│   ├── forms/               # Dedicated interactive workflow forms
│   │   ├── ContactInquiryForm.tsx        # Service desk form with department selector
│   │   ├── EventRegistrationForm.tsx     # 2-delegate workshop registration form
│   │   ├── GrievanceSubmissionForm.tsx   # Infrastructure ticket lodging form
│   │   ├── JobApplicationForm.tsx        # Employment application form
│   │   ├── MembershipApplicationForm.tsx # Statutory membership onboarding form
│   │   └── index.ts                      # Forms barrel export
│   │
│   └── index.ts             # Unified frontend components barrel export
│
└── styles/
    └── globals.css          # Tailwind CSS directives, HIA theme tokens & custom scrollbars
```

---

## 🎨 Design System Tokens

The frontend adheres strictly to the official HIA corporate brand identity:
- **Primary Navy:** `#0A192F` / `#0F2444`
- **Secondary Royal Blue:** `#1D4ED8` / `#2563EB`
- **Accent Lime Green:** `#84CC16` / `#A3E635`
- **Backgrounds:** Crisp White (`#FFFFFF`) and Light Blue (`#F0F7FF`)
- **Branding Rule:** Exclusively **Harohalli Industrial Association (HIA)**.

---

## 🚀 Usage in Next.js Pages

Components can be imported using clean path aliases:

```typescript
import { Button, Badge } from '@/frontend/components/common';
import { PageHeader } from '@/frontend/components/layout';
import { MemberCard } from '@/frontend/components/members';
```
