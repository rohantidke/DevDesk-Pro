import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { DashboardLayout } from '../layouts/DashboardLayout.jsx';

const mockUser = { _id: '1', name: 'Test User', email: 'test@company.com', role: 'employee' };

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: mockUser,
    logout: vi.fn(),
  }),
}));

vi.mock('../services/notificationService.js', () => ({
  notificationService: {
    getUnreadCount: vi.fn().mockResolvedValue(2),
  },
}));

const renderLayout = () =>
  render(
    <ThemeProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<div>Dashboard Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  );

describe('DashboardLayout role-based sidebar navigation', () => {
  it('shows employee navigation and hides admin-only links', async () => {
    mockUser.role = 'employee';
    renderLayout();

    expect(await screen.findByText('Dashboard Content')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /my incidents/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /user management/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /reports & analytics/i })).not.toBeInTheDocument();
  });

  it('shows My Assigned Work for engineers and hides admin-only links', () => {
    mockUser.role = 'engineer';
    renderLayout();

    expect(screen.getByRole('link', { name: /my assigned work/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /user management/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /reports & analytics/i })).not.toBeInTheDocument();
  });

  it('shows full management & insights navigation for admins', () => {
    mockUser.role = 'admin';
    renderLayout();

    expect(screen.getByRole('link', { name: /incident management/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /user management/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /reports & analytics/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sla management/i })).toBeInTheDocument();
  });
});
