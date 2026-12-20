import { BarChart3, Lock, Ticket, Users } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import { BrandLogo } from '../components/common/BrandLogo.jsx';

const BENEFITS = [
  {
    icon: Ticket,
    title: 'Intelligent Incident Management',
    description: 'Centralize tickets with atomic IDs, priority rules, and validated status workflows.',
  },
  {
    icon: Users,
    title: 'Streamlined Team Collaboration',
    description: 'Coordinate across Admin, Engineer, and Employee roles with internal notes and audit trails.',
  },
  {
    icon: BarChart3,
    title: 'SLA Monitoring and Performance Insights',
    description: 'Track live response and resolution targets alongside real-time analytics and exports.',
  },
];

export const AuthLayout = () => (
  <div className="flex min-h-screen bg-white text-[#0f172a]">
    {/* Left pure-white branded enterprise panel */}
    <div className="relative hidden w-[52%] flex-col justify-between overflow-hidden border-r border-[#e2e8f0] bg-[#f8fafc] p-10 lg:flex xl:p-14">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-[#eff6ff] blur-3xl" />

      <div className="relative z-10 flex items-center justify-between">
        <BrandLogo />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-white px-3 py-1 text-[11px] font-medium text-[#64748b] shadow-2xs">
          <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />
          Enterprise Service Desk
        </span>
      </div>

      <div className="relative z-10 my-auto max-w-lg py-8">
        <h1 className="text-[32px] leading-[1.16] font-bold tracking-tight text-[#0f172a] xl:text-[36px]">
          Manage Incidents. Empower Teams. Deliver Better Service.
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-[#64748b]">
          DevDesk Pro brings incident tracking, role-based support workflows, SLA enforcement, and
          actionable reporting together in one reliable enterprise workspace.
        </p>

        {/* Decorative product interface illustration (structural, no fabricated metrics) */}
        <div
          aria-hidden="true"
          className="mt-7 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_10px_30px_rgb(15,23,42,0.05)]"
        >
          <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              <span className="ml-2 font-mono text-[11px] font-medium text-[#64748b]">
                devdesk / workspace
              </span>
            </div>
            <span className="inline-flex items-center rounded-md border border-blue-200 bg-[#eff6ff] px-2 py-0.5 text-[10px] font-semibold text-[#2563eb]">
              Service Queue
            </span>
          </div>

          <div className="mt-3.5 space-y-2.5">
            {[
              {
                id: 'INC-YYYY-0001',
                label: 'Validated Incident Workflow',
                status: 'In Progress',
                statusStyle: 'border-amber-200 bg-amber-50 text-[#d97706]',
                barColor: 'bg-[#2563eb]',
                barWidth: 'w-3/5',
              },
              {
                id: 'INC-YYYY-0002',
                label: 'SLA Resolution Tracking',
                status: 'On Track',
                statusStyle: 'border-emerald-200 bg-emerald-50 text-[#16a34a]',
                barColor: 'bg-[#16a34a]',
                barWidth: 'w-4/5',
              },
              {
                id: 'INC-YYYY-0003',
                label: 'Team Collaboration Notes',
                status: 'Assigned',
                statusStyle: 'border-indigo-200 bg-indigo-50 text-[#6366f1]',
                barColor: 'bg-[#6366f1]',
                barWidth: 'w-2/5',
              },
            ].map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-semibold text-[#2563eb]">
                      {row.id}
                    </span>
                    <span className="truncate text-xs font-medium text-[#0f172a]">{row.label}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div className={`h-full rounded-full ${row.barColor} ${row.barWidth}`} />
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap ${row.statusStyle}`}
                >
                  {row.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <ul className="mt-7 space-y-3.5">
          {BENEFITS.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-blue-100 bg-[#eff6ff] text-[#2563eb]">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0f172a]">{title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#64748b]">{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-[#e2e8f0] pt-5 text-xs text-[#64748b]">
        <span>© {new Date().getFullYear()} DevDesk Pro</span>
        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-[#2563eb]" />
          Admin · Engineer · Employee
        </span>
      </div>
    </div>

    {/* Right pure-white authentication portal */}
    <div className="flex w-full flex-col justify-between bg-white p-5 sm:p-10 lg:w-[48%]">
      <div className="flex items-center justify-between lg:justify-end">
        <div className="lg:hidden">
          <BrandLogo />
        </div>
        <span className="hidden rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1 text-[11px] font-medium text-[#64748b] sm:inline-flex">
          Enterprise ITSM Portal
        </span>
      </div>

      <main className="mx-auto my-auto w-full max-w-[420px] py-6 sm:py-8">
        <Outlet />
      </main>

      <p className="text-center text-[11px] text-[#64748b]">
        Secured with bcrypt password hashing, JWT authentication &amp; role-based access control.
      </p>
    </div>
  </div>
);
