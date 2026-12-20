import { Link } from 'react-router-dom';

export const NotFoundPage = () => (
  <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
    <p className="text-xs font-semibold tracking-wider text-[#2563eb] uppercase">404 Error</p>
    <h1 className="mt-2 text-2xl font-semibold text-[#0f172a]">Page not found</h1>
    <p className="mt-2 max-w-md text-sm text-[#64748b]">
      The page you are looking for does not exist or has been moved.
    </p>
    <Link
      to="/dashboard"
      className="mt-6 rounded-[10px] bg-[#2563eb] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1d4ed8]"
    >
      Back to Dashboard
    </Link>
  </div>
);
