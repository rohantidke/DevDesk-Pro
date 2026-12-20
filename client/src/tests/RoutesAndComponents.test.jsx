import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PriorityBadge, RoleBadge, SlaBadge, StatusBadge } from '../components/common/Badges.jsx';
import { CreateIncidentPage } from '../pages/CreateIncidentPage.jsx';
import { ProtectedRoute } from '../routes/ProtectedRoute.jsx';
import { RoleRoute } from '../routes/RoleRoute.jsx';
import { incidentService } from '../services/incidentService.js';

const mockAuthState = {
  user: null,
  isAuthenticated: false,
  loading: false,
};

const mockNavigate = vi.fn();

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => mockAuthState,
}));

vi.mock('../services/incidentService.js', () => ({
  incidentService: {
    create: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('Badges', () => {
  it('renders readable labels for status, priority, SLA, and role', () => {
    render(
      <div>
        <StatusBadge status="in_progress" />
        <PriorityBadge priority="critical" />
        <SlaBadge status="at_risk" />
        <RoleBadge role="engineer" />
      </div>,
    );

    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('Critical')).toBeInTheDocument();
    expect(screen.getByText('At Risk')).toBeInTheDocument();
    expect(screen.getByText('Engineer')).toBeInTheDocument();
  });
});

describe('Route guards', () => {
  it('redirects unauthenticated users from ProtectedRoute to /login', () => {
    mockAuthState.isAuthenticated = false;
    mockAuthState.loading = false;
    mockAuthState.user = null;

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Screen</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Secret Dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
    expect(screen.queryByText('Secret Dashboard')).not.toBeInTheDocument();
  });

  it('shows loading spinner while verifying session', () => {
    mockAuthState.loading = true;

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Secret Dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('status')).toHaveTextContent(/verifying session/i);
  });

  it('blocks non-admin users from RoleRoute and allows admins', () => {
    mockAuthState.loading = false;
    mockAuthState.isAuthenticated = true;
    mockAuthState.user = { _id: '1', role: 'employee' };

    const { unmount } = render(
      <MemoryRouter initialEntries={['/users']}>
        <Routes>
          <Route path="/access-denied" element={<div>Access Denied Fallback</div>} />
          <Route element={<RoleRoute allowedRoles={['admin']} />}>
            <Route path="/users" element={<div>Admin Users</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Access Denied Fallback')).toBeInTheDocument();
    unmount();

    mockAuthState.user = { _id: '2', role: 'admin' };
    render(
      <MemoryRouter initialEntries={['/users']}>
        <Routes>
          <Route path="/access-denied" element={<div>Access Denied Fallback</div>} />
          <Route element={<RoleRoute allowedRoles={['admin']} />}>
            <Route path="/users" element={<div>Admin Users</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Admin Users')).toBeInTheDocument();
  });
});

describe('CreateIncidentPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState.isAuthenticated = true;
    mockAuthState.loading = false;
    mockAuthState.user = { _id: '1', role: 'employee', department: 'Finance' };
  });

  it('validates minimum title and description length before submitting', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <CreateIncidentPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/title/i), 'Hi');
    await user.click(screen.getByRole('button', { name: /submit incident/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/at least 3 characters/i);
    expect(incidentService.create).not.toHaveBeenCalled();
  });

  it('submits valid incident and navigates to its details page', async () => {
    const user = userEvent.setup();
    incidentService.create.mockResolvedValue({
      _id: 'inc123',
      incidentId: 'INC-2026-0001',
    });

    render(
      <MemoryRouter>
        <CreateIncidentPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/title/i), 'VPN drops every 5 minutes');
    await user.type(
      screen.getByLabelText(/description/i),
      'My VPN disconnects repeatedly while working on Windows 11.',
    );
    await user.click(screen.getByRole('button', { name: /submit incident/i }));

    await waitFor(() => {
      expect(incidentService.create).toHaveBeenCalledWith({
        title: 'VPN drops every 5 minutes',
        description: 'My VPN disconnects repeatedly while working on Windows 11.',
        category: 'Hardware',
        priority: 'medium',
        department: 'Finance',
      });
      expect(mockNavigate).toHaveBeenCalledWith('/incidents/inc123');
    });
  });
});
