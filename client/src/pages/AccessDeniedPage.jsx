import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AccessDeniedPage = () => (
  <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
    <div className="mb-4 rounded-full bg-red-50 p-3 text-[#dc2626]">
      <ShieldAlert className="h-8 w-8" />
    </div>
    <p className="text-xs font-semibold tracking-wider text-[#dc2626] uppercase">403 Forbidden</p>
    <h1 className="mt-2 text-2xl font-semibold text-[#0f172a]">Access denied</h1>
    <p className="mt-2 max-w-md text-sm text-[#64748b]">
      You do not have permission to view this page. Contact an administrator if you believe this is
      an error.
    </p>
    <Link
      to="/dashboard"
      className="mt-6 rounded-[10px] bg-[#2563eb] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1d4ed8]"
    >
      Back to Dashboard
    </Link>
  </div>
);
