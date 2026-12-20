import {
  BarChart3,
  Bell,
  ChevronRight,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  PlusCircle,
  Search,
  Settings,
  Ticket,
  User,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { RoleBadge } from '../components/common/Badges.jsx';
import { BrandLogo } from '../components/common/BrandLogo.jsx';
import { Tooltip } from '../components/ui/Tooltip.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { notificationService } from '../services/notificationService.js';
import { ROLE_LABELS, formatRelativeTime } from '../utils/formatters.js';

const getNavGroups = (role) => {
  const groups = [
    {
      label: 'Overview',
      items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
    },
    {
      label: 'Workspace',
      items: [
        {
          to: '/incidents',
          label:
            role === 'employee'
              ? 'My Incidents'
              : role === 'engineer'
                ? 'My Assigned Work'
                : 'Incident Management',
          icon: Ticket,
          end: true,
        },
        { to: '/incidents/new', label: 'Create Incident', icon: PlusCircle },
      ],
    },
  ];

  const managementItems = [{ to: '/sla', label: 'SLA Management', icon: Clock }];
  if (role === 'admin') {
    managementItems.unshift({ to: '/users', label: 'User Management', icon: Users });
  }
  groups.push({ label: 'Management', items: managementItems });

  if (role === 'admin') {
    groups.push({
      label: 'Insights',
      items: [{ to: '/analytics', label: 'Reports & Analytics', icon: BarChart3 }],
    });
  }

  groups.push({
    label: 'Personal',
    items: [
      { to: '/notifications', label: 'Notifications', icon: Bell, badge: true },
      { to: '/profile', label: 'Profile & Settings', icon: User },
    ],
  });

  return groups;
};

const ROUTE_LABELS = {
  dashboard: 'Dashboard',
  incidents: 'Incidents',
  new: 'New Incident',
  users: 'User Management',
  sla: 'SLA Management',
  analytics: 'Reports & Analytics',
  notifications: 'Notifications',
  profile: 'Profile & Settings',
  'access-denied': 'Access Denied',
};

export const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('devdesk_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [recentNotifs, setRecentNotifs] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const navGroups = getNavGroups(user?.role);

  const toggleSidebarCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('devdesk_sidebar_collapsed', String(next));
      } catch {
        // Ignore storage errors
      }
      window.dispatchEvent(new CustomEvent('devdesk:sidebar-preference-updated', { detail: next }));
      return next;
    });
  };

  useEffect(() => {
    const handleSidebarPref = (event) => {
      if (typeof event.detail === 'boolean') {
        setCollapsed(event.detail);
      }
    };
    window.addEventListener('devdesk:sidebar-preference-updated', handleSidebarPref);
    return () =>
      window.removeEventListener('devdesk:sidebar-preference-updated', handleSidebarPref);
  }, []);

  useEffect(() => {
    let active = true;
    const fetchCount = async () => {
      try {
        const count = await notificationService.getUnreadCount();
        if (active) setUnreadCount(count);
      } catch {
        // Ignore transient badge errors
      }
    };

    fetchCount();
    const handleUpdated = (event) => {
      if (typeof event.detail === 'number') {
        setUnreadCount(event.detail);
      } else {
        fetchCount();
      }
    };
    window.addEventListener('devdesk:notifications-updated', handleUpdated);
    return () => {
      active = false;
      window.removeEventListener('devdesk:notifications-updated', handleUpdated);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setProfileOpen(false);
        setNotifOpen(false);
        setSidebarOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleToggleNotifPanel = async () => {
    const nextOpen = !notifOpen;
    setNotifOpen(nextOpen);
    setProfileOpen(false);
    if (!nextOpen) return;

    setNotifLoading(true);
    try {
      const res = await notificationService.list({ page: 1, limit: 5 });
      setRecentNotifs(res.notifications || []);
      setUnreadCount(res.unreadCount ?? 0);
    } catch {
      // Keep panel gracefully empty if transient error occurs
    } finally {
      setNotifLoading(false);
    }
  };

  const handleMarkPanelNotifRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setRecentNotifs((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      const nextCount = Math.max(0, unreadCount - 1);
      setUnreadCount(nextCount);
      window.dispatchEvent(
        new CustomEvent('devdesk:notifications-updated', { detail: nextCount }),
      );
    } catch {
      // Ignore transient error
    }
  };

  const handleMarkAllPanelRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setRecentNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      window.dispatchEvent(new CustomEvent('devdesk:notifications-updated', { detail: 0 }));
    } catch {
      // Ignore transient error
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = globalSearch.trim();
    if (!q) {
      navigate('/incidents');
      return;
    }
    navigate(`/incidents?search=${encodeURIComponent(q)}`);
  };

  const segments = location.pathname.split('/').filter(Boolean);
  const crumbs =
    segments.length === 0
      ? ['Dashboard']
      : segments.map((seg) => ROUTE_LABELS[seg] || (seg.length === 24 ? 'Details' : seg));

  return (
    <div className="flex min-h-screen bg-white text-[#0f172a]">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/25 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Pure white collapsible enterprise sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[#e2e8f0] bg-white text-[#0f172a] transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'
        } ${collapsed ? 'w-[72px]' : 'w-64'}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#e2e8f0] px-4">
          <Link to="/dashboard" className="min-w-0">
            <BrandLogo compact={collapsed} />
          </Link>
          <button
            type="button"
            className="rounded-lg p-1.5 text-[#64748b] transition hover:bg-[#eff6ff] hover:text-[#2563eb] lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {navGroups.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-[#64748b] uppercase">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon, end, badge }) => {
                  const linkEl = (
                    <NavLink
                      to={to}
                      end={end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition duration-150 ${
                          isActive
                            ? 'bg-[#eff6ff] font-semibold text-[#2563eb] before:absolute before:top-1.5 before:bottom-1.5 before:-left-3 before:w-1 before:rounded-r before:bg-[#2563eb]'
                            : 'text-[#475569] hover:bg-[#eff6ff] hover:text-[#2563eb]'
                        } ${collapsed ? 'justify-center' : ''}`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="flex-1 truncate">{label}</span>}
                      {!collapsed && badge && unreadCount > 0 && (
                        <span className="rounded-full bg-[#dc2626] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                      {collapsed && badge && unreadCount > 0 && (
                        <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#dc2626]" />
                      )}
                    </NavLink>
                  );

                  return collapsed ? (
                    <Tooltip key={to} label={label} position="right" className="flex w-full">
                      {linkEl}
                    </Tooltip>
                  ) : (
                    <div key={to}>{linkEl}</div>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-[#e2e8f0] p-3">
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            className={`mb-2 hidden w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#64748b] transition hover:bg-[#eff6ff] hover:text-[#2563eb] lg:flex ${
              collapsed ? 'justify-center' : ''
            }`}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>

          {!collapsed && (
            <div className="mb-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5">
              <p className="truncate text-xs font-semibold text-[#0f172a]">{user?.name}</p>
              <p className="truncate text-[11px] text-[#64748b]">
                {ROLE_LABELS[user?.role] || user?.role}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#64748b] transition hover:bg-red-50 hover:text-[#dc2626] ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#e2e8f0] bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-[#64748b] transition hover:bg-[#eff6ff] hover:text-[#2563eb] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-xs text-[#64748b] sm:flex">
              <Link
                to="/dashboard"
                className="font-medium text-[#64748b] transition hover:text-[#2563eb]"
              >
                DevDesk Pro
              </Link>
              {crumbs.map((crumb, idx) => (
                <span key={`${crumb}-${idx}`} className="flex items-center gap-1.5">
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  <span
                    className={
                      idx === crumbs.length - 1 ? 'font-semibold text-[#0f172a]' : 'text-[#64748b]'
                    }
                  >
                    {crumb}
                  </span>
                </span>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <form onSubmit={handleGlobalSearch} className="relative hidden md:block">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search incidents..."
                aria-label="Global search incidents"
                className="dd-input h-9 w-48 pr-3 pl-8 text-xs lg:w-64"
              />
            </form>

            <Link
              to="/incidents/new"
              className="hidden h-9 items-center gap-1.5 rounded-[10px] bg-[#2563eb] px-3.5 text-xs font-semibold text-white transition hover:bg-[#1d4ed8] sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              New
            </Link>

            {/* Notification dropdown panel */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={handleToggleNotifPanel}
                className="relative rounded-lg border border-transparent p-2 text-[#64748b] transition hover:border-[#e2e8f0] hover:bg-[#eff6ff] hover:text-[#2563eb]"
                aria-label="Notifications"
                aria-expanded={notifOpen}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#dc2626] px-1 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-lg sm:w-96">
                  <div className="flex items-center justify-between border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-3">
                    <span className="text-xs font-semibold text-[#0f172a]">
                      Notifications {unreadCount > 0 && `(${unreadCount})`}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllPanelRead}
                        className="text-[11px] font-semibold text-[#2563eb] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {notifLoading ? (
                    <p className="p-6 text-center text-xs text-[#64748b]">Loading...</p>
                  ) : recentNotifs.length === 0 ? (
                    <p className="p-6 text-center text-xs text-[#64748b]">You are all caught up.</p>
                  ) : (
                    <ul className="max-h-80 divide-y divide-[#e2e8f0] overflow-y-auto">
                      {recentNotifs.map((n) => (
                        <li
                          key={n._id}
                          className={`px-4 py-3 ${n.isRead ? 'bg-white' : 'bg-[#eff6ff]/70'}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[#0f172a]">
                                {n.title}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-[11px] text-[#64748b]">
                                {n.message}
                              </p>
                              <div className="mt-1 flex items-center gap-2 text-[10px] text-[#64748b]">
                                <span>{formatRelativeTime(n.createdAt)}</span>
                                {n.incident?._id && (
                                  <Link
                                    to={`/incidents/${n.incident._id}`}
                                    onClick={() => setNotifOpen(false)}
                                    className="font-mono font-semibold text-[#2563eb] hover:underline"
                                  >
                                    {n.incident.incidentId}
                                  </Link>
                                )}
                              </div>
                            </div>
                            {!n.isRead && (
                              <button
                                type="button"
                                onClick={() => handleMarkPanelNotifRead(n._id)}
                                className="shrink-0 text-[10px] font-semibold text-[#2563eb] hover:underline"
                              >
                                Read
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="border-t border-[#e2e8f0] bg-[#f8fafc] p-2 text-center">
                    <Link
                      to="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="block rounded-lg py-1.5 text-xs font-semibold text-[#2563eb] transition hover:bg-[#eff6ff]"
                    >
                      View all notifications
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Profile dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="flex items-center gap-2.5 rounded-xl border border-transparent p-1 pr-2 transition hover:border-[#e2e8f0] hover:bg-[#eff6ff]"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2563eb] text-xs font-semibold text-white">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </span>
                <span className="hidden text-left leading-tight md:block">
                  <span className="block max-w-[120px] truncate text-xs font-semibold text-[#0f172a]">
                    {user?.name}
                  </span>
                  <span className="block text-[10px] font-medium text-[#64748b]">
                    {ROLE_LABELS[user?.role] || user?.role}
                  </span>
                </span>
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-[#e2e8f0] bg-white p-1.5 shadow-lg"
                >
                  <div className="border-b border-[#e2e8f0] px-3 py-2">
                    <p className="truncate text-xs font-semibold text-[#0f172a]">{user?.name}</p>
                    <p className="truncate text-[11px] text-[#64748b]">{user?.email}</p>
                    <div className="mt-1.5">
                      <RoleBadge role={user?.role} />
                    </div>
                  </div>
                  <Link
                    role="menuitem"
                    to="/profile?tab=profile"
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#0f172a] transition hover:bg-[#eff6ff] hover:text-[#2563eb]"
                  >
                    <User className="h-3.5 w-3.5" />
                    My Profile
                  </Link>
                  <Link
                    role="menuitem"
                    to="/profile?tab=appearance"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#0f172a] transition hover:bg-[#eff6ff] hover:text-[#2563eb]"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Settings & Preferences
                  </Link>
                  <button
                    role="menuitem"
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#dc2626] transition hover:bg-red-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 bg-white p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
