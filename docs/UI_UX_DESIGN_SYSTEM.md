# DevDesk Pro — UI/UX Design System

## Brand Identity
- **Product:** DevDesk Pro — Enterprise Service Desk Management Platform
- **Direction:** Modern, minimal, clean enterprise SaaS inspired by Linear, Stripe, and Jira Service Management.
- **Logo Mark:** Minimal geometric SVG (`client/public/favicon.svg`, `BrandLogo.jsx`).
- **Typography:** `Inter` webfont (`400`, `500`, `600`, `700`) loaded via Google Fonts with system fallbacks.

## Design Tokens (`client/src/index.css`)

### Colours
| Token | Value | Purpose |
|---|---|---|
| `--color-brand-navy` | `#101828` | Primary dark navy (sidebar, secondary buttons) |
| `--color-brand-navy-secondary` | `#172554` | Secondary brand navy |
| `--color-brand-blue` | `#2563EB` | Primary blue accent & charts |
| `--color-brand-indigo` | `#6366F1` | Accent indigo (primary actions, focus rings) |
| `--color-brand-success` | `#16A34A` | Resolved / SLA met / Active |
| `--color-brand-warning` | `#F59E0B` | In Progress / At Risk / High |
| `--color-brand-danger` | `#DC2626` | Critical / Breached / Destructive |
| `--color-brand-info` | `#0EA5E9` | Informational / Workload |

**Light Theme:** `--bg-app: #F8FAFC`, `--bg-surface: #FFFFFF`, `--bg-surface-2: #F1F5F9`, `--border-default: #E2E8F0`, `--text-primary: #0F172A`, `--text-secondary: #64748B`.  
**Dark Theme:** `--bg-app: #0B1220`, `--bg-surface: #111827`, `--bg-surface-2: #1E293B`, `--border-default: #334155`, `--text-primary: #F8FAFC`, `--text-secondary: #94A3B8`.

### Layout, Radius, Shadows & Motion
- **Radii:** `--radius-control: 0.5rem`, `--radius-card: 0.75rem`, `--radius-modal: 0.875rem`.
- **Shadows:** `--shadow-subtle` (cards), `--shadow-elevated` (modals/drawers/dropdowns).
- **Control Heights:** `sm` (`2rem` / `h-8`), `md` (`2.5rem` / `h-10`), `lg` (`2.75rem` / `h-11`).
- **Spacing:** `--space-card: 1.25rem`, `--space-section: 1.5rem`.
- **Transitions:** `--transition-fast: 150ms`, `--transition-base: 200ms` (respects `prefers-reduced-motion`).
- **Breakpoints:** Tailwind standard (`sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`, `2xl: 1536px`).

## Reusable Component Library (`client/src/components/ui/index.js`)

| Component | File | Highlights |
|---|---|---|
| `Button` | `ui/Button.jsx` | Variants (`primary`, `secondary`, `outline`, `ghost`, `danger`), sizes (`sm`/`md`/`lg`), `loading` spinner |
| `Input`, `SearchInput`, `Select`, `Textarea` | `ui/FormFields.jsx` | Accessible labels, required asterisk, helper text, error alert |
| `Card`, `CardHeader`, `CardBody`, `CardFooter` | `ui/Card.jsx` | Consistent borders, headers, spacing |
| `DataTable` | `ui/DataTable.jsx` | Responsive `overflow-x-auto` table with empty/footer slots |
| `Modal` | `common/Modal.jsx` | Escape key close, backdrop click, `role="dialog"`, `max-h-[90vh]` |
| `Drawer` | `ui/Drawer.jsx` | Slide-over panel (left/right), Escape close, backdrop click |
| `Tabs` | `ui/Tabs.jsx` | `role="tablist"` / `role="tab"`, optional counts |
| `Tooltip` | `ui/Tooltip.jsx` | Hover + focus tooltip (`top`/`bottom`/`right`) |
| `StatusBadge`, `PriorityBadge`, `SlaBadge`, `RoleBadge` | `common/Badges.jsx` | Semantic light/dark badges |
| `StatCard` | `common/StatCard.jsx` | KPI card with optional clickable `to` route link |
| `PageHeader` | `common/PageHeader.jsx` | Title, subtitle, contextual actions slot |
| `LoadingSpinner`, `PageSkeleton`, `EmptyState`, `ErrorState`, `ConfirmDialog`, `Pagination` | `common/States.jsx` | Standard UX states |
| `ErrorBoundary` | `common/ErrorBoundary.jsx` | Graceful runtime crash fallback |
| `BrandLogo`, `BrandMark` | `common/BrandLogo.jsx` | Geometric SVG identity |
| Toast Notifications | `react-hot-toast` (`App.jsx`) | Global `<Toaster />` |
