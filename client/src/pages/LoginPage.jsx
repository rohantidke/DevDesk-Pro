import {
  AlertCircle,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getLoginErrorMessage = (error) => {
  if (!error?.response) {
    if (error?.code === 'ECONNABORTED') {
      return 'The request timed out. Please check your connection and try again.';
    }
    return 'Unable to reach the server. Please check your network connection and try again.';
  }

  const status = error.response.status;
  if (status === 401) {
    return 'Invalid email or password. Please verify your credentials and try again.';
  }
  if (status === 403) {
    return 'Your account is currently deactivated. Please contact an administrator.';
  }
  if (status === 429) {
    return 'Too many sign-in attempts. Please wait a few minutes before trying again.';
  }
  if (status >= 500) {
    return 'The authentication service is temporarily unavailable. Please try again shortly.';
  }
  return 'Invalid email or password. Please verify your credentials and try again.';
};

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({ email: '', password: '' });
  const [formError, setFormError] = useState('');
  const [sessionExpired, setSessionExpired] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem('devdesk_session_expired') === '1') {
        setSessionExpired(true);
        window.sessionStorage.removeItem('devdesk_session_expired');
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const validate = () => {
    const trimmedEmail = form.email.trim();
    const nextErrors = { email: '', password: '' };

    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your work email address.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!form.password) {
      nextErrors.password = 'Please enter your password.';
    }

    setFieldErrors(nextErrors);
    return !nextErrors.email && !nextErrors.password;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setFormError('');
    setSessionExpired(false);

    if (!validate()) return;

    setSubmitting(true);
    try {
      // Trim only email whitespace; never modify the user's password
      await login({ email: form.email.trim(), password: form.password });
      toast.success('Welcome back!');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setFormError(getLoginErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_8px_30px_rgb(15,23,42,0.05)] transition-opacity duration-200 sm:p-9">
      <div className="mb-7">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-[#eff6ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#2563eb]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Workspace Sign In
        </span>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#0f172a]">Welcome back</h2>
        <p className="mt-1.5 text-sm text-[#64748b]">
          Sign in to access your IT service desk, incidents, and SLA dashboards.
        </p>
      </div>

      {sessionExpired && !formError && (
        <div
          className="mb-5 flex items-start gap-2.5 rounded-[10px] border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-[#d97706]"
          role="status"
        >
          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Your session has expired. Please sign in again to continue.</span>
        </div>
      )}

      {formError && (
        <div
          className="mb-5 flex items-start gap-2.5 rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#dc2626]"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-[#0f172a]">
            Work email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={form.email}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, email: e.target.value }));
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
                if (formError) setFormError('');
              }}
              placeholder="name@company.com"
              className={`dd-input h-11 w-full pr-3.5 pl-10 text-sm ${
                fieldErrors.email ? 'border-[#dc2626] focus:border-[#dc2626]' : ''
              }`}
              required
            />
          </div>
          {fieldErrors.email && (
            <p
              id="login-email-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-[#dc2626]"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-xs font-semibold text-[#0f172a]"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={form.password}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, password: e.target.value }));
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                if (formError) setFormError('');
              }}
              placeholder="Enter your password"
              className={`dd-input h-11 w-full pr-10 pl-10 text-sm ${
                fieldErrors.password ? 'border-[#dc2626] focus:border-[#dc2626]' : ''
              }`}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#64748b] transition hover:text-[#0f172a]"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p
              id="login-password-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-[#dc2626]"
            >
              {fieldErrors.password}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="group mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#2563eb] px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1d4ed8] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing you in...
            </>
          ) : (
            <>
              Sign In to DevDesk Pro
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#e2e8f0]" />
        <span className="text-[11px] font-medium tracking-wide text-[#64748b] uppercase">
          New to DevDesk Pro?
        </span>
        <div className="h-px flex-1 bg-[#e2e8f0]" />
      </div>

      <Link
        to="/register"
        className="flex h-10 w-full items-center justify-center rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] px-4 text-xs font-semibold text-[#0f172a] transition hover:border-blue-200 hover:bg-[#eff6ff] hover:text-[#2563eb]"
      >
        Create an employee account
      </Link>
    </div>
  );
};
