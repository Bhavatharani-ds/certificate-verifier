import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({ title, subtitle, navItems = [], children }) {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-[calc(100vh-140px)] bg-slate-50 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-navy-900">{title}</h1>
              {user?.isDemoAccount && (
                <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  DEMO ACCOUNT
                </span>
              )}
            </div>
            {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
          </div>
          <div className="text-left sm:text-right">
            <p className="text-sm font-semibold text-navy-900">{user?.fullName}</p>
            <p className="text-xs text-slate-500">
              {user?.role?.replace('_', ' ')}
              {user?.institutionName ? ` • ${user.institutionName}` : ''}
              {user?.companyName ? ` • ${user.companyName}` : ''}
            </p>
          </div>
        </div>

        {navItems.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            {navItems.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-navy-800 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
