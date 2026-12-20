import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccessDeniedPage } from '../pages/AccessDeniedPage.jsx';
import { NotificationsPage } from '../pages/NotificationsPage.jsx';
import { notificationService } from '../services/notificationService.js';

vi.mock('../services/notificationService.js', () => ({
  notificationService: {
    list: vi.fn(),
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
  },
}));

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('NotificationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders notifications and allows marking one or all as read', async () => {
    const user = userEvent.setup();
    notificationService.list.mockResolvedValue({
      notifications: [
        {
          _id: 'n1',
          title: 'Assigned: INC-2026-0001',
          message: 'Admin assigned this ticket to you.',
          isRead: false,
          createdAt: '2026-01-01T10:00:00.000Z',
          incident: { _id: 'inc1', incidentId: 'INC-2026-0001' },
        },
      ],
      unreadCount: 1,
      pagination: { total: 1, page: 1, totalPages: 1, limit: 15 },
    });
    notificationService.markAsRead.mockResolvedValue({ _id: 'n1', isRead: true });
    notificationService.markAllAsRead.mockResolvedValue({ modifiedCount: 1 });

    render(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Assigned: INC-2026-0001')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^read$/i }));
    await waitFor(() => expect(notificationService.markAsRead).toHaveBeenCalledWith('n1'));

    await user.click(screen.getByRole('button', { name: /mark all read/i }));
    await waitFor(() => expect(notificationService.markAllAsRead).toHaveBeenCalledTimes(1));
  });

  it('renders empty state when there are no notifications', async () => {
    notificationService.list.mockResolvedValue({
      notifications: [],
      unreadCount: 0,
      pagination: { total: 0, page: 1, totalPages: 1, limit: 15 },
    });

    render(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/you are all caught up/i)).toBeInTheDocument();
  });
});

describe('AccessDeniedPage', () => {
  it('renders 403 heading and dashboard return link', () => {
    render(
      <MemoryRouter>
        <AccessDeniedPage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/403 forbidden/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to dashboard/i })).toHaveAttribute(
      'href',
      '/dashboard',
    );
  });
});
