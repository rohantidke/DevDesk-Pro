import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { ProfilePage } from '../pages/ProfilePage.jsx';
import { userService } from '../services/userService.js';

const mockSetUser = vi.fn();
const mockLogout = vi.fn().mockResolvedValue(undefined);
let mockUser;

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: mockUser,
    setUser: mockSetUser,
    logout: mockLogout,
  }),
}));

vi.mock('../services/userService.js', () => ({
  userService: {
    updateProfile: vi.fn(),
    changePassword: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const renderProfile = (initialEntry = '/profile') =>
  render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <ProfilePage />
      </MemoryRouter>
    </ThemeProvider>,
  );

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mockUser = {
      _id: '507f1f77bcf86cd799439005',
      name: 'Alex Taylor',
      email: 'alex.taylor@devdesk.test',
      role: 'engineer',
      department: 'Engineering',
      jobTitle: 'Site Reliability Engineer',
      isActive: true,
      createdAt: '2026-01-15T10:00:00.000Z',
      updatedAt: '2026-02-01T12:00:00.000Z',
      lastLoginAt: '2026-02-10T09:30:00.000Z',
      preferences: {
        theme: 'light',
        notifications: {
          incidentAssigned: true,
          statusChanged: true,
          priorityChanged: true,
          commentAdded: true,
          slaAlerts: true,
        },
      },
    };
  });

  it('renders profile identity hero, avatar initials, and read-only account info', () => {
    renderProfile();

    expect(screen.getByLabelText('User avatar initials')).toHaveTextContent('AT');
    expect(screen.getByRole('heading', { name: 'Alex Taylor' })).toBeInTheDocument();
    expect(screen.getAllByText('alex.taylor@devdesk.test').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Engineer').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('507f1f77bcf86cd799439005')).toBeInTheDocument();
  });

  it('validates, saves, and cancels profile edits', async () => {
    const user = userEvent.setup();
    userService.updateProfile.mockResolvedValue({
      ...mockUser,
      name: 'Alex T. Updated',
    });

    renderProfile();

    const nameInput = screen.getByLabelText(/full name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'A');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByText(/at least 2 characters/i)).toBeInTheDocument();
    expect(userService.updateProfile).not.toHaveBeenCalled();

    // Cancel reverts back to original name
    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(nameInput).toHaveValue('Alex Taylor');

    // Valid edit saves via backend
    await user.clear(nameInput);
    await user.type(nameInput, 'Alex T. Updated');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() =>
      expect(userService.updateProfile).toHaveBeenCalledWith({
        name: 'Alex T. Updated',
        department: 'Engineering',
        jobTitle: 'Site Reliability Engineer',
      }),
    );
    expect(mockSetUser).toHaveBeenCalled();
    expect(await screen.findByText(/saved successfully/i)).toBeInTheDocument();
  });

  it('validates password change and requires confirmation before calling backend', async () => {
    const user = userEvent.setup();
    userService.changePassword.mockResolvedValue({ success: true });

    renderProfile('/profile?tab=security');

    await user.type(screen.getByLabelText(/^current password/i), 'OldPass123');
    await user.type(screen.getByLabelText(/^new password/i), 'NewPass456');
    await user.type(screen.getByLabelText(/^confirm new password/i), 'Mismatch1');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(userService.changePassword).not.toHaveBeenCalled();

    const confirmInput = screen.getByLabelText(/^confirm new password/i);
    await user.clear(confirmInput);
    await user.type(confirmInput, 'NewPass456');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    // Confirm dialog opens before API call
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(userService.changePassword).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /yes, update password/i }));

    await waitFor(() =>
      expect(userService.changePassword).toHaveBeenCalledWith({
        currentPassword: 'OldPass123',
        newPassword: 'NewPass456',
      }),
    );
    expect(screen.getByLabelText(/^current password/i)).toHaveValue('');
    expect(screen.getByLabelText(/^new password/i)).toHaveValue('');
    expect(screen.getByLabelText(/^confirm new password/i)).toHaveValue('');
  });

  it('persists in-app notification preferences via backend API', async () => {
    const user = userEvent.setup();
    userService.updateProfile.mockResolvedValue({
      ...mockUser,
      preferences: {
        ...mockUser.preferences,
        notifications: { ...mockUser.preferences.notifications, statusChanged: false },
      },
    });

    renderProfile('/profile?tab=notifications');

    const statusSwitch = screen.getByRole('switch', { name: /status updates/i });
    expect(statusSwitch).toHaveAttribute('aria-checked', 'true');

    await user.click(statusSwitch);
    expect(statusSwitch).toHaveAttribute('aria-checked', 'false');

    await user.click(screen.getByRole('button', { name: /save preferences/i }));

    await waitFor(() =>
      expect(userService.updateProfile).toHaveBeenCalledWith({
        preferences: {
          notifications: {
            incidentAssigned: true,
            statusChanged: false,
            priorityChanged: true,
            commentAdded: true,
            slaAlerts: true,
          },
        },
      }),
    );
  });

  it('persists compact sidebar preference to localStorage', async () => {
    const user = userEvent.setup();

    renderProfile('/profile?tab=appearance');

    expect(screen.getByText(/pure white enterprise theme/i)).toBeInTheDocument();
    const sidebarSwitch = screen.getByRole('switch', { name: /compact collapsed sidebar/i });
    expect(sidebarSwitch).toHaveAttribute('aria-checked', 'false');

    await user.click(sidebarSwitch);
    await user.click(screen.getByRole('button', { name: /save preferences/i }));

    expect(window.localStorage.getItem('devdesk_sidebar_collapsed')).toBe('true');
    expect(await screen.findByText(/saved for this browser/i)).toBeInTheDocument();
  });

  it('asks for confirmation before signing out from the security tab', async () => {
    const user = userEvent.setup();
    renderProfile('/profile?tab=security');

    await user.click(screen.getByRole('button', { name: /^sign out$/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(mockLogout).not.toHaveBeenCalled();

    const dialogButtons = screen.getAllByRole('button', { name: /^sign out$/i });
    await user.click(dialogButtons[dialogButtons.length - 1]);
    await waitFor(() => expect(mockLogout).toHaveBeenCalledTimes(1));
  });
});
