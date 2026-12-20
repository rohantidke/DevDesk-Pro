import { Suspense, lazy } from 'react';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PageSkeleton } from './components/common/States.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { AuthLayout } from './layouts/AuthLayout.jsx';
import { DashboardLayout } from './layouts/DashboardLayout.jsx';
import { AccessDeniedPage } from './pages/AccessDeniedPage.jsx';
import { CreateIncidentPage } from './pages/CreateIncidentPage.jsx';
import { IncidentDetailsPage } from './pages/IncidentDetailsPage.jsx';
import { IncidentsPage } from './pages/IncidentsPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { NotificationsPage } from './pages/NotificationsPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { SlaPage } from './pages/SlaPage.jsx';
import { UsersPage } from './pages/UsersPage.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import { RoleRoute } from './routes/RoleRoute.jsx';

// Lazy-load heavy chart routes (Recharts) for faster initial page load
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage.jsx').then((m) => ({ default: m.DashboardPage })),
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage.jsx').then((m) => ({ default: m.AnalyticsPage })),
);

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                fontSize: '13px',
                borderRadius: '10px',
                background: '#ffffff',
                color: '#0f172a',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 12px rgb(15 23 42 / 0.08)',
              },
            }}
          />
          <Routes>
            {/* Public authentication routes */}
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Protected application routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route
                  path="/dashboard"
                  element={
                    <Suspense fallback={<PageSkeleton />}>
                      <DashboardPage />
                    </Suspense>
                  }
                />
                <Route path="/incidents" element={<IncidentsPage />} />
                <Route path="/incidents/new" element={<CreateIncidentPage />} />
                <Route path="/incidents/:id" element={<IncidentDetailsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/sla" element={<SlaPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/access-denied" element={<AccessDeniedPage />} />

                {/* Admin-only routes */}
                <Route element={<RoleRoute allowedRoles={['admin']} />}>
                  <Route path="/users" element={<UsersPage />} />
                  <Route
                    path="/analytics"
                    element={
                      <Suspense fallback={<PageSkeleton />}>
                        <AnalyticsPage />
                      </Suspense>
                    }
                  />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
