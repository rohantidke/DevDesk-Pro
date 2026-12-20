import {
  AlertTriangle,
  ArrowUpDown,
  Bell,
  Check,
  CheckCheck,
  Clock,
  MessageSquare,
  UserCheck,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { EmptyState, ErrorState, PageSkeleton, Pagination } from '../components/common/States.jsx';
import { notificationService } from '../services/notificationService.js';
import { formatDateTime, formatRelativeTime, getErrorMessage } from '../utils/formatters.js';

const TYPE_ICONS = {
  incident_assigned: UserCheck,
  priority_changed: AlertTriangle,
  status_changed: ArrowUpDown,
  comment_added: MessageSquare,
  sla_warning: Clock,
  sla_breached: AlertTriangle,
};

export const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState(null);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await notificationService.list({
        unreadOnly: unreadOnly ? 'true' : 'false',
        page,
        limit: 15,
      });
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
      setPagination(result.pagination);
      window.dispatchEvent(
        new CustomEvent('devdesk:notifications-updated', { detail: result.unreadCount }),
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load notifications.'));
    } finally {
      setLoading(false);
    }
  }, [unreadOnly, page]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      await loadNotifications();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to mark notification as read.'));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      toast.success('All notifications marked as read.');
      await loadNotifications();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to mark all as read.'));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Notifications"
        description="In-app updates for assignments, priority/status changes, and comments."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setUnreadOnly((prev) => !prev);
                setPage(1);
              }}
              className={`rounded-[10px] border px-3 py-2 text-xs font-semibold transition ${
                unreadOnly
                  ? 'border-blue-200 bg-[#eff6ff] text-[#2563eb]'
                  : 'border-[#e2e8f0] bg-white text-[#0f172a] hover:bg-[#eff6ff] hover:text-[#2563eb]'
              }`}
            >
              {unreadOnly ? 'Showing Unread' : `Unread (${unreadCount})`}
            </button>
            <button
              type="button"
              disabled={unreadCount === 0}
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#2563eb] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          </>
        }
      />

      {loading ? (
        <PageSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={loadNotifications} />
      ) : notifications.length === 0 ? (
        <EmptyState
          title="You are all caught up"
          description={
            unreadOnly ? 'No unread notifications right now.' : 'Notifications will appear here.'
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-xs">
          <ul className="divide-y divide-[#e2e8f0]">
            {notifications.map((n) => {
              const Icon = TYPE_ICONS[n.type] || Bell;
              return (
                <li
                  key={n._id}
                  className={`flex items-start justify-between gap-4 px-5 py-4 ${
                    n.isRead ? 'bg-white' : 'bg-[#eff6ff]/60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 rounded-[10px] p-2 ${
                        n.isRead
                          ? 'bg-[#f8fafc] text-[#64748b] ring-1 ring-[#e2e8f0]'
                          : 'bg-[#eff6ff] text-[#2563eb]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#0f172a]">{n.title}</p>
                      <p className="mt-0.5 text-sm text-[#64748b]">{n.message}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                        <span title={formatDateTime(n.createdAt)}>
                          {formatRelativeTime(n.createdAt)}
                        </span>
                        {n.incident?._id && (
                          <Link
                            to={`/incidents/${n.incident._id}`}
                            className="font-mono font-semibold text-[#2563eb] hover:underline"
                          >
                            View {n.incident.incidentId}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n._id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1 text-xs font-medium text-[#0f172a] transition hover:border-blue-200 hover:bg-[#eff6ff] hover:text-[#2563eb]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Read
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
};
