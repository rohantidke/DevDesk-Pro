import {
  AlertCircle,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Palette,
  PanelLeft,
  Shield,
  Sun,
  User,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { RoleBadge } from '../components/common/Badges.jsx';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { ConfirmDialog } from '../components/common/States.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardBody, CardFooter, CardHeader } from '../components/ui/Card.jsx';
import { Input } from '../components/ui/FormFields.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { userService } from '../services/userService.js';
import {
  ROLE_LABELS,
  STRENGTH_COLORS,
  STRENGTH_LABELS,
  formatDate,
  formatDateTime,
  getErrorMessage,
  getPasswordStrength,
} from '../utils/formatters.js';

const SIDEBAR_STORAGE_KEY = 'devdesk_sidebar_collapsed';
const VALID_TABS = ['profile', 'security', 'notifications', 'appearance'];

const DEFAULT_NOTIFICATION_PREFS = {
  incidentAssigned: true,
  statusChanged: true,
  priorityChanged: true,
  commentAdded: true,
  slaAlerts: true,
};

const NOTIFICATION_ITEMS = [
  {
    key: 'incidentAssigned',
    title: 'Incident assignments',
    description: 'Get notified when an incident is assigned to you or reassigned.',
  },
  {
    key: 'statusChanged',
    title: 'Status updates',
    description: 'Alerts when an incident you follow moves to a new workflow status.',
  },
  {
    key: 'priorityChanged',
    title: 'Priority changes',
    description: 'Alerts when incident severity or priority level is escalated or lowered.',
  },
  {
    key: 'commentAdded',
    title: 'Comments & replies',
    description: 'Receive notifications when someone posts a comment on your incidents.',
  },
  {
    key: 'slaAlerts',
    title: 'SLA warnings & breaches',
    description: 'Alerts related to response and resolution SLA thresholds.',
  },
];

const TAB_ITEMS = [
  { id: 'profile', label: 'Profile', icon: User, description: 'Identity & account details' },
  { id: 'security', label: 'Security', icon: Shield, description: 'Password & session' },
  { id: 'notifications', label: 'Notifications', icon: Bell, description: 'In-app alert settings' },
  { id: 'appearance', label: 'Preferences', icon: Palette, description: 'Workspace layout' },
];

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getNormalizedNotifPrefs = (user) => ({
  ...DEFAULT_NOTIFICATION_PREFS,
  ...(user?.preferences?.notifications || {}),
});

const getSavedSidebarCollapsed = () => {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

const InlineAlert = ({ tone = 'success', message }) => {
  if (!message) return null;
  const isError = tone === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-[10px] border px-3.5 py-2.5 text-xs font-medium ${
        isError
          ? 'border-red-200 bg-red-50 text-[#dc2626]'
          : 'border-emerald-200 bg-emerald-50 text-[#16a34a]'
      }`}
    >
      {isError ? (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      )}
      <span>{message}</span>
    </div>
  );
};

const SwitchRow = ({ id, title, description, checked, onChange, disabled = false }) => (
  <div className="flex items-start justify-between gap-4 py-3.5">
    <div className="min-w-0">
      <label htmlFor={id} className="block cursor-pointer text-sm font-medium text-[#0f172a]">
        {title}
      </label>
      <p className="mt-0.5 text-xs text-[#64748b]">{description}</p>
    </div>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={title}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb] disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? 'border-[#2563eb] bg-[#2563eb]' : 'border-[#cbd5e1] bg-slate-200'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-150 ${
          checked ? 'translate-x-5.5' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

export const ProfilePage = () => {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabFromUrl = searchParams.get('tab');
  const activeTab = VALID_TABS.includes(tabFromUrl) ? tabFromUrl : 'profile';

  const setActiveTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  // Profile form state
  const initialProfile = useMemo(
    () => ({
      name: user?.name || '',
      department: user?.department || '',
      jobTitle: user?.jobTitle || '',
    }),
    [user?.department, user?.jobTitle, user?.name],
  );
  const [profile, setProfile] = useState(initialProfile);
  const [profileErrors, setProfileErrors] = useState({});
  const [profileFeedback, setProfileFeedback] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Password form state
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [savingPassword, setSavingPassword] = useState(false);
  const [confirmPasswordOpen, setConfirmPasswordOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Notification preferences state (backend persisted)
  const initialNotifPrefs = useMemo(() => getNormalizedNotifPrefs(user), [user]);
  const [notifPrefs, setNotifPrefs] = useState(initialNotifPrefs);
  const [notifFeedback, setNotifFeedback] = useState(null);
  const [savingNotifs, setSavingNotifs] = useState(false);

  // Workspace layout preferences state (browser persisted)
  const [sidebarCollapsedPref, setSidebarCollapsedPref] = useState(getSavedSidebarCollapsed);
  const [savedSidebarState, setSavedSidebarState] = useState(getSavedSidebarCollapsed);
  const [appearanceFeedback, setAppearanceFeedback] = useState(null);

  useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  useEffect(() => {
    setNotifPrefs(initialNotifPrefs);
  }, [initialNotifPrefs]);

  useEffect(() => {
    const handleSidebarPref = (event) => {
      if (typeof event.detail === 'boolean') {
        setSidebarCollapsedPref(event.detail);
        setSavedSidebarState(event.detail);
      }
    };
    window.addEventListener('devdesk:sidebar-preference-updated', handleSidebarPref);
    return () =>
      window.removeEventListener('devdesk:sidebar-preference-updated', handleSidebarPref);
  }, []);

  const profileDirty =
    profile.name !== initialProfile.name ||
    profile.department !== initialProfile.department ||
    profile.jobTitle !== initialProfile.jobTitle;

  const notifsDirty = NOTIFICATION_ITEMS.some(
    ({ key }) => Boolean(notifPrefs[key]) !== Boolean(initialNotifPrefs[key]),
  );

  const layoutDirty = sidebarCollapsedPref !== savedSidebarState;

  const passwordStrength = getPasswordStrength(passwords.newPassword);
  const hasPasswordInput = Boolean(
    passwords.currentPassword || passwords.newPassword || passwords.confirmPassword,
  );

  const handleCopyEmail = async () => {
    if (!user?.email) return;
    try {
      await navigator.clipboard.writeText(user.email);
      setCopiedEmail(true);
      toast.success('Email copied to clipboard.');
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      toast.error('Unable to copy email address.');
    }
  };

  const validateProfile = () => {
    const nextErrors = {};
    const name = profile.name.trim();
    const department = profile.department.trim();
    const jobTitle = profile.jobTitle.trim();

    if (name.length < 2) nextErrors.name = 'Full name must be at least 2 characters.';
    else if (name.length > 100) nextErrors.name = 'Full name must not exceed 100 characters.';

    if (department.length < 1) nextErrors.department = 'Department is required.';
    else if (department.length > 80) nextErrors.department = 'Department must not exceed 80 characters.';

    if (jobTitle.length > 100) nextErrors.jobTitle = 'Job title must not exceed 100 characters.';

    setProfileErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileFeedback(null);
    if (!validateProfile()) return;

    setSavingProfile(true);
    try {
      const updated = await userService.updateProfile({
        name: profile.name.trim(),
        department: profile.department.trim(),
        jobTitle: profile.jobTitle.trim(),
      });
      setUser(updated);
      setProfileFeedback({ tone: 'success', message: 'Profile information saved successfully.' });
      toast.success('Profile updated.');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to update profile.');
      setProfileFeedback({ tone: 'error', message });
      toast.error(message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelProfile = () => {
    setProfile(initialProfile);
    setProfileErrors({});
    setProfileFeedback(null);
  };

  const validatePasswords = () => {
    const nextErrors = {};
    if (!passwords.currentPassword) {
      nextErrors.currentPassword = 'Current password is required.';
    }
    if (!passwords.newPassword) {
      nextErrors.newPassword = 'New password is required.';
    } else if (passwords.newPassword.length < 8) {
      nextErrors.newPassword = 'New password must be at least 8 characters.';
    } else if (!/[A-Za-z]/.test(passwords.newPassword) || !/\d/.test(passwords.newPassword)) {
      nextErrors.newPassword = 'New password must include at least one letter and one number.';
    } else if (passwords.currentPassword && passwords.newPassword === passwords.currentPassword) {
      nextErrors.newPassword = 'New password must be different from your current password.';
    }
    if (!passwords.confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your new password.';
    } else if (passwords.newPassword !== passwords.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setPasswordErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    setPasswordFeedback(null);
    if (!validatePasswords()) return;
    setConfirmPasswordOpen(true);
  };

  const handleConfirmPasswordChange = async () => {
    setSavingPassword(true);
    setPasswordFeedback(null);
    try {
      await userService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordErrors({});
      setShowPasswords({ current: false, next: false, confirm: false });
      setConfirmPasswordOpen(false);
      setPasswordFeedback({
        tone: 'success',
        message: 'Your password has been updated. Use your new password next time you sign in.',
      });
      toast.success('Password changed successfully.');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to change password.');
      setConfirmPasswordOpen(false);
      setPasswordFeedback({ tone: 'error', message });
      toast.error(message);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleCancelPassword = () => {
    setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setPasswordErrors({});
    setPasswordFeedback(null);
    setShowPasswords({ current: false, next: false, confirm: false });
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const handleSaveNotifications = async (e) => {
    e.preventDefault();
    setSavingNotifs(true);
    setNotifFeedback(null);
    try {
      const updated = await userService.updateProfile({
        preferences: { notifications: notifPrefs },
      });
      setUser(updated);
      setNotifFeedback({
        tone: 'success',
        message: 'In-app notification preferences saved to your account.',
      });
      toast.success('Notification preferences updated.');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to save notification preferences.');
      setNotifFeedback({ tone: 'error', message });
      toast.error(message);
    } finally {
      setSavingNotifs(false);
    }
  };

  const handleCancelNotifications = () => {
    setNotifPrefs(initialNotifPrefs);
    setNotifFeedback(null);
  };

  const handleSaveLayout = (e) => {
    e.preventDefault();
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarCollapsedPref));
    } catch {
      setAppearanceFeedback({ tone: 'error', message: 'Unable to save layout preference in browser storage.' });
      return;
    }
    setSavedSidebarState(sidebarCollapsedPref);
    window.dispatchEvent(
      new CustomEvent('devdesk:sidebar-preference-updated', { detail: sidebarCollapsedPref }),
    );
    setAppearanceFeedback({
      tone: 'success',
      message: 'Workspace layout preference saved for this browser.',
    });
    toast.success('Preferences saved.');
  };

  const handleCancelLayout = () => {
    setSidebarCollapsedPref(savedSidebarState);
    setAppearanceFeedback(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Settings"
        description="Manage your personal details, password security, in-app notification preferences, and workspace layout."
      />

      {/* Profile Hero Banner (Crisp White Enterprise) */}
      <div className="dd-card overflow-hidden">
        <div className="h-14 border-b border-[#e2e8f0] bg-[#f8fafc]" />
        <div className="px-5 pb-5 sm:px-6">
          <div className="-mt-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
              <div
                aria-label="User avatar initials"
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-[#2563eb] text-lg font-bold tracking-tight text-white shadow-sm"
              >
                {getInitials(user?.name)}
              </div>
              <div className="space-y-1 pt-1 sm:pt-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-[#0f172a]">{user?.name || '—'}</h2>
                  <RoleBadge role={user?.role} />
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                      user?.isActive !== false
                        ? 'border-emerald-200 bg-emerald-50 text-[#16a34a]'
                        : 'border-red-200 bg-red-50 text-[#dc2626]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        user?.isActive !== false ? 'bg-[#16a34a]' : 'bg-[#dc2626]'
                      }`}
                    />
                    {user?.isActive !== false ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748b]">
                  <span className="inline-flex items-center gap-1">
                    {user?.email || '—'}
                    {user?.email && (
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        aria-label="Copy email address"
                        className="rounded p-0.5 text-[#64748b] transition hover:bg-[#eff6ff] hover:text-[#2563eb]"
                      >
                        {copiedEmail ? (
                          <Check className="h-3.5 w-3.5 text-[#16a34a]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </span>
                  {user?.department && <span>• {user.department}</span>}
                  {user?.jobTitle && <span>• {user.jobTitle}</span>}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 border-t border-[#e2e8f0] pt-3 text-xs sm:border-t-0 sm:pt-0">
              <div className="flex items-center gap-2 text-[#64748b]">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Joined{' '}
                  <strong className="font-semibold text-[#0f172a]">
                    {formatDate(user?.createdAt)}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2 text-[#64748b]">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Last sign-in{' '}
                  <strong className="font-semibold text-[#0f172a]">
                    {user?.lastLoginAt ? formatDateTime(user.lastLoginAt) : 'Current session'}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Settings sections" className="dd-card h-fit p-2">
          <div role="tablist" className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
            {TAB_ITEMS.map(({ id, label, icon: Icon, description }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(id)}
                  className={`flex min-w-fit items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition duration-150 lg:w-full ${
                    isActive
                      ? 'bg-[#eff6ff] text-[#2563eb]'
                      : 'text-[#64748b] hover:bg-[#eff6ff]/60 hover:text-[#0f172a]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#2563eb]' : 'text-[#64748b]'}`}
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold">{label}</span>
                    <span className="hidden truncate text-[11px] font-normal text-[#64748b] lg:block">
                      {description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="min-w-0 space-y-6">
          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <>
              <form onSubmit={handleProfileSubmit} noValidate>
                <Card>
                  <CardHeader
                    title="Personal Information"
                    description="Update your display name, department, and job title across DevDesk Pro."
                  />
                  <CardBody className="space-y-4">
                    <InlineAlert tone={profileFeedback?.tone} message={profileFeedback?.message} />
                    <Input
                      id="profile-name"
                      label="Full name"
                      required
                      value={profile.name}
                      error={profileErrors.name}
                      onChange={(e) => {
                        setProfile((prev) => ({ ...prev, name: e.target.value }));
                        if (profileErrors.name) setProfileErrors((p) => ({ ...p, name: '' }));
                      }}
                      placeholder="Enter your full name"
                    />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Input
                        id="profile-department"
                        label="Department"
                        required
                        value={profile.department}
                        error={profileErrors.department}
                        onChange={(e) => {
                          setProfile((prev) => ({ ...prev, department: e.target.value }));
                          if (profileErrors.department) {
                            setProfileErrors((p) => ({ ...p, department: '' }));
                          }
                        }}
                        placeholder="e.g., Engineering"
                      />
                      <Input
                        id="profile-job-title"
                        label="Job title"
                        value={profile.jobTitle}
                        error={profileErrors.jobTitle}
                        onChange={(e) => {
                          setProfile((prev) => ({ ...prev, jobTitle: e.target.value }));
                          if (profileErrors.jobTitle) {
                            setProfileErrors((p) => ({ ...p, jobTitle: '' }));
                          }
                        }}
                        placeholder="e.g., Support Engineer"
                      />
                    </div>
                  </CardBody>
                  <CardFooter className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[#64748b]">
                      {profileDirty ? 'You have unsaved changes.' : 'All profile changes are saved.'}
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!profileDirty || savingProfile}
                        onClick={handleCancelProfile}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        loading={savingProfile}
                        disabled={!profileDirty}
                      >
                        Save Changes
                      </Button>
                    </div>
                  </CardFooter>
                </Card>
              </form>

              <Card>
                <CardHeader
                  title="Account Information"
                  description="Read-only identity and role details managed by your organization."
                />
                <CardBody>
                  <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
                      <dt className="text-[11px] font-medium tracking-wide text-[#64748b] uppercase">
                        Email Address
                      </dt>
                      <dd className="mt-1 flex items-center justify-between gap-2 text-sm font-medium text-[#0f172a]">
                        <span className="truncate">{user?.email || '—'}</span>
                        {user?.email && (
                          <button
                            type="button"
                            onClick={handleCopyEmail}
                            className="shrink-0 text-[11px] font-semibold text-[#2563eb] hover:underline"
                          >
                            {copiedEmail ? 'Copied' : 'Copy'}
                          </button>
                        )}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
                      <dt className="text-[11px] font-medium tracking-wide text-[#64748b] uppercase">
                        Assigned Role
                      </dt>
                      <dd className="mt-1 flex items-center gap-2">
                        <RoleBadge role={user?.role} />
                        <span className="text-xs text-[#64748b]">
                          {ROLE_LABELS[user?.role] || user?.role}
                        </span>
                      </dd>
                    </div>
                    <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
                      <dt className="text-[11px] font-medium tracking-wide text-[#64748b] uppercase">
                        Account ID
                      </dt>
                      <dd className="mt-1 truncate font-mono text-xs text-[#0f172a]">
                        {user?._id || '—'}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
                      <dt className="text-[11px] font-medium tracking-wide text-[#64748b] uppercase">
                        Last Updated
                      </dt>
                      <dd className="mt-1 text-sm text-[#0f172a]">
                        {formatDateTime(user?.updatedAt)}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-4 text-xs text-[#64748b]">
                    Need to update your email address or role permissions? Contact a DevDesk Pro
                    administrator.
                  </p>
                </CardBody>
              </Card>
            </>
          )}

          {/* SECURITY TAB */}
          {activeTab === 'security' && (
            <>
              <form onSubmit={handlePasswordSubmit} noValidate>
                <Card>
                  <CardHeader
                    title="Change Password"
                    description="Choose a strong password with at least 8 characters including letters and numbers."
                  />
                  <CardBody className="space-y-4">
                    <InlineAlert tone={passwordFeedback?.tone} message={passwordFeedback?.message} />

                    <div className="relative">
                      <Input
                        id="current-password"
                        label="Current password"
                        required
                        type={showPasswords.current ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={passwords.currentPassword}
                        error={passwordErrors.currentPassword}
                        onChange={(e) => {
                          setPasswords((prev) => ({ ...prev, currentPassword: e.target.value }));
                          if (passwordErrors.currentPassword) {
                            setPasswordErrors((p) => ({ ...p, currentPassword: '' }));
                          }
                        }}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords((p) => ({ ...p, current: !p.current }))}
                        aria-label={
                          showPasswords.current ? 'Hide current password' : 'Show current password'
                        }
                        className="absolute top-[30px] right-2.5 rounded p-1 text-[#64748b] hover:text-[#0f172a]"
                      >
                        {showPasswords.current ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <div className="space-y-2">
                      <div className="relative">
                        <Input
                          id="new-password"
                          label="New password"
                          required
                          type={showPasswords.next ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={passwords.newPassword}
                          error={passwordErrors.newPassword}
                          onChange={(e) => {
                            setPasswords((prev) => ({ ...prev, newPassword: e.target.value }));
                            if (passwordErrors.newPassword) {
                              setPasswordErrors((p) => ({ ...p, newPassword: '' }));
                            }
                          }}
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords((p) => ({ ...p, next: !p.next }))}
                          aria-label={showPasswords.next ? 'Hide new password' : 'Show new password'}
                          className="absolute top-[30px] right-2.5 rounded p-1 text-[#64748b] hover:text-[#0f172a]"
                        >
                          {showPasswords.next ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      {passwords.newPassword && (
                        <div className="space-y-1.5">
                          <div className="flex gap-1">
                            {[1, 2, 3, 4].map((level) => (
                              <div
                                key={level}
                                className={`h-1.5 flex-1 rounded-full transition ${
                                  passwordStrength >= level
                                    ? STRENGTH_COLORS[passwordStrength]
                                    : 'bg-slate-200'
                                }`}
                              />
                            ))}
                          </div>
                          <p className="text-[11px] font-medium text-[#64748b]">
                            Strength: {STRENGTH_LABELS[passwordStrength]}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="relative">
                      <Input
                        id="confirm-password"
                        label="Confirm new password"
                        required
                        type={showPasswords.confirm ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={passwords.confirmPassword}
                        error={passwordErrors.confirmPassword}
                        onChange={(e) => {
                          setPasswords((prev) => ({ ...prev, confirmPassword: e.target.value }));
                          if (passwordErrors.confirmPassword) {
                            setPasswordErrors((p) => ({ ...p, confirmPassword: '' }));
                          }
                        }}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords((p) => ({ ...p, confirm: !p.confirm }))}
                        aria-label={
                          showPasswords.confirm ? 'Hide confirm password' : 'Show confirm password'
                        }
                        className="absolute top-[30px] right-2.5 rounded p-1 text-[#64748b] hover:text-[#0f172a]"
                      >
                        {showPasswords.confirm ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </CardBody>
                  <CardFooter className="flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#64748b]">
                      <KeyRound className="h-3.5 w-3.5" />
                      Passwords are hashed using bcrypt and never displayed.
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!hasPasswordInput || savingPassword}
                        onClick={handleCancelPassword}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" size="sm" loading={savingPassword}>
                        Update Password
                      </Button>
                    </div>
                  </CardFooter>
                </Card>
              </form>

              <Card>
                <CardHeader
                  title="Current Session"
                  description="Manage your active authentication token on this browser."
                />
                <CardBody className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#0f172a]">
                      Signed in as {user?.email || 'current user'}
                    </p>
                    <p className="text-xs text-[#64748b]">
                      DevDesk Pro uses stateless JWT authentication. Signing out removes your session
                      token from this browser.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => setConfirmLogoutOpen(true)}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </Button>
                </CardBody>
              </Card>
            </>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === 'notifications' && (
            <form onSubmit={handleSaveNotifications}>
              <Card>
                <CardHeader
                  title="In-App Notification Preferences"
                  description="Choose which incident events create notifications in your DevDesk Pro inbox."
                />
                <CardBody className="space-y-2">
                  <InlineAlert tone={notifFeedback?.tone} message={notifFeedback?.message} />
                  <div className="divide-y divide-[#e2e8f0]">
                    {NOTIFICATION_ITEMS.map(({ key, title, description }) => (
                      <SwitchRow
                        key={key}
                        id={`notif-${key}`}
                        title={title}
                        description={description}
                        checked={Boolean(notifPrefs[key])}
                        disabled={savingNotifs}
                        onChange={(nextVal) => {
                          setNotifPrefs((prev) => ({ ...prev, [key]: nextVal }));
                          setNotifFeedback(null);
                        }}
                      />
                    ))}
                  </div>
                  <div className="mt-2 rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5 text-xs text-[#64748b]">
                    These controls apply to <strong className="text-[#0f172a]">in-app notifications</strong>{' '}
                    persisted in MongoDB. External email or SMS notifications are not configured.
                  </div>
                </CardBody>
                <CardFooter className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#64748b]">
                    {notifsDirty
                      ? 'You have unsaved notification changes.'
                      : 'Preferences match your saved account settings.'}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!notifsDirty || savingNotifs}
                      onClick={handleCancelNotifications}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      loading={savingNotifs}
                      disabled={!notifsDirty}
                    >
                      Save Preferences
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            </form>
          )}

          {/* WORKSPACE PREFERENCES TAB */}
          {activeTab === 'appearance' && (
            <form onSubmit={handleSaveLayout}>
              <Card>
                <CardHeader
                  title="Workspace Preferences"
                  description="Manage navigation layout preferences for this browser."
                />
                <CardBody className="space-y-6">
                  <InlineAlert
                    tone={appearanceFeedback?.tone}
                    message={appearanceFeedback?.message}
                  />

                  <div className="flex items-start justify-between gap-4 rounded-xl border border-blue-200 bg-[#eff6ff] p-4">
                    <div className="flex items-start gap-3">
                      <div className="rounded-[10px] bg-white p-2 text-[#2563eb] shadow-xs ring-1 ring-blue-100">
                        <Sun className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#0f172a]">
                          Pure White Enterprise Theme
                        </p>
                        <p className="mt-0.5 text-xs text-[#64748b]">
                          DevDesk Pro uses a unified, high-contrast light design system across every
                          page and module.
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-blue-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#2563eb]">
                      Active
                    </span>
                  </div>

                  <div className="border-t border-[#e2e8f0] pt-5">
                    <div className="mb-2 flex items-center gap-2">
                      <PanelLeft className="h-4 w-4 text-[#2563eb]" />
                      <h3 className="text-xs font-semibold tracking-wide text-[#0f172a] uppercase">
                        Navigation Layout
                      </h3>
                    </div>
                    <SwitchRow
                      id="pref-sidebar-collapsed"
                      title="Compact collapsed sidebar"
                      description="Keep the desktop navigation rail collapsed to icons by default. Saved in this browser."
                      checked={sidebarCollapsedPref}
                      onChange={(nextVal) => {
                        setSidebarCollapsedPref(nextVal);
                        setAppearanceFeedback(null);
                      }}
                    />
                  </div>
                </CardBody>
                <CardFooter className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#64748b]">
                    {layoutDirty
                      ? 'You have unsaved layout changes.'
                      : 'Workspace preferences are up to date.'}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!layoutDirty}
                      onClick={handleCancelLayout}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" disabled={!layoutDirty}>
                      Save Preferences
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            </form>
          )}
        </div>
      </div>

      {/* Confirm Password Change Modal */}
      <ConfirmDialog
        open={confirmPasswordOpen}
        title="Confirm password change"
        message="Are you sure you want to update your account password? You will need to use the new password on your next sign-in."
        confirmLabel="Yes, update password"
        cancelLabel="Cancel"
        variant="primary"
        loading={savingPassword}
        onConfirm={handleConfirmPasswordChange}
        onCancel={() => setConfirmPasswordOpen(false)}
      />

      {/* Confirm Sign Out Modal */}
      <ConfirmDialog
        open={confirmLogoutOpen}
        title="Sign out of DevDesk Pro"
        message="This will clear your authentication token from this browser and return you to the sign-in page."
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        variant="danger"
        loading={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setConfirmLogoutOpen(false)}
      />
    </div>
  );
};
