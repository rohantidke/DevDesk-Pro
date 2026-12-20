# DevDesk Pro — Frontend Architecture

```text
client/
├── public/favicon.svg
├── index.html                   # Inter font, SVG favicon, pre-paint theme script
├── vercel.json                  # SPA rewrite rules for React Router
├── vite.config.js               # React + Tailwind v4 + /api proxy + Vitest (jsdom)
└── src/
    ├── index.css                # Tailwind v4 tokens, Light/Dark CSS vars, .dd-card/.dd-input
    ├── main.jsx                 # StrictMode + ErrorBoundary + App
    ├── App.jsx                  # ThemeProvider, AuthProvider, lazy-loaded Recharts routes
    ├── context/
    │   ├── AuthContext.jsx      # Session bootstrap (/auth/me), login/register/logout, 401 listener
    │   └── ThemeContext.jsx     # Persisted Light/Dark mode state
    ├── layouts/
    │   ├── AuthLayout.jsx       # Split-screen enterprise auth shell + theme toggle
    │   └── DashboardLayout.jsx  # Collapsible sidebar, mobile drawer, breadcrumbs, search, bell, profile menu
    ├── routes/
    │   ├── ProtectedRoute.jsx   # Redirects unauthenticated visitors to /login
    │   └── RoleRoute.jsx        # Redirects unauthorized roles to /access-denied
    ├── services/                # Axios client (api.js) + domain API modules
    ├── components/common/       # BrandLogo, Badges, StatCard, PageHeader, States, ErrorBoundary
    ├── pages/                   # Dashboard, Analytics, Incidents, Create, Details, Users, SLA, Notifications, Profile, Auth, 403, 404
    ├── utils/formatters.js      # Labels, transitions, date/duration formatters, error normalization
    └── tests/                   # Vitest + React Testing Library suites
```
