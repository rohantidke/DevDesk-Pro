import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from '../pages/LoginPage.jsx';
import { RegisterPage } from '../pages/RegisterPage.jsx';

const mockLogin = vi.fn();
const mockRegister = vi.fn();
const mockNavigate = vi.fn();

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    login: mockLogin,
    register: mockRegister,
    user: null,
    isAuthenticated: false,
    loading: false,
  }),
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

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
  });

  it('shows inline validation errors when submitting empty fields', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /sign in to devdesk pro/i }));

    expect(screen.getByText(/please enter your work email address/i)).toBeInTheDocument();
    expect(screen.getByText(/please enter your password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/work email/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/^password$/i)).toHaveAttribute('aria-invalid', 'true');
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('rejects invalid email format before calling the API', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/work email/i), 'not-an-email');
    await user.type(screen.getByLabelText(/^password$/i), 'TestPass123');
    await user.click(screen.getByRole('button', { name: /sign in to devdesk pro/i }));

    expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('trims email only, preserves password verbatim, and navigates to dashboard', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValue({ _id: '1', role: 'employee' });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/work email/i), '  jane@company.com  ');
    await user.type(screen.getByLabelText(/^password$/i), ' PassWithSpace1 ');
    await user.click(screen.getByRole('button', { name: /sign in to devdesk pro/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'jane@company.com',
        password: ' PassWithSpace1 ',
      });
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true });
    });
  });

  it('toggles password visibility accessibly', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleButton = screen.getByRole('button', { name: /show password/i });
    await user.click(toggleButton);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: /hide password/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('prevents duplicate submissions while login request is pending', async () => {
    const user = userEvent.setup();
    let resolveLogin;
    mockLogin.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        }),
    );

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/work email/i), 'jane@company.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123');
    const submitBtn = screen.getByRole('button', { name: /sign in to devdesk pro/i });
    await user.click(submitBtn);

    const loadingBtn = await screen.findByRole('button', { name: /signing you in/i });
    expect(loadingBtn).toBeDisabled();
    expect(mockLogin).toHaveBeenCalledTimes(1);

    resolveLogin({ _id: '1', role: 'employee' });
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true }));
  });

  it('displays generic error for 401 invalid credentials', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValue({
      response: { status: 401, data: { message: 'User not found' } },
    });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/work email/i), 'jane@company.com');
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass1');
    await user.click(screen.getByRole('button', { name: /sign in to devdesk pro/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);
  });

  it('displays friendly message on network failure and 5xx server error', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValueOnce(new Error('Network Error'));

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/work email/i), 'jane@company.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /sign in to devdesk pro/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to reach the server/i);

    mockLogin.mockRejectedValueOnce({ response: { status: 503 } });
    await user.click(screen.getByRole('button', { name: /sign in to devdesk pro/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/temporarily unavailable/i);
  });

  it('displays session expired notice when redirected after 401', () => {
    window.sessionStorage.setItem('devdesk_session_expired', '1');

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('status')).toHaveTextContent(/session has expired/i);
    expect(window.sessionStorage.getItem('devdesk_session_expired')).toBeNull();
  });
});

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows validation error for weak password and displays strength feedback', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/full name/i), 'Jane Doe');
    await user.type(screen.getByLabelText(/work email/i), 'jane@company.com');
    await user.type(screen.getByLabelText(/^password$/i), 'weak');

    expect(screen.getByText(/strength:/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/at least 8 characters/i);
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('submits valid registration details', async () => {
    const user = userEvent.setup();
    mockRegister.mockResolvedValue({ _id: '1', role: 'employee' });

    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/full name/i), 'Jane Doe');
    await user.type(screen.getByLabelText(/work email/i), 'jane@company.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        name: 'Jane Doe',
        email: 'jane@company.com',
        department: 'General',
        password: 'StrongPass123!',
      });
    });
  });

  it('shows error when passwords do not match', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/full name/i), 'Jane Doe');
    await user.type(screen.getByLabelText(/work email/i), 'jane@company.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Different123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/do not match/i);
    expect(mockRegister).not.toHaveBeenCalled();
  });
});
