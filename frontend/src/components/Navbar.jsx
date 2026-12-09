import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, Menu, X, ChevronDown, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth, ROLE_DASHBOARD_PATHS } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = (path) =>
    `text-sm font-medium transition-colors ${
      location.pathname === path ? 'text-navy-900 underline underline-offset-4' : 'text-slate-600 hover:text-navy-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-navy-800 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-navy-900">SCVP</span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              Student Certificate Verification Portal
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 md:flex">
          <Link to="/" className={navLinkClass('/')}>
            Home
          </Link>
          <Link to="/about" className={navLinkClass('/about')}>
            About
          </Link>
          <Link to="/how-it-works" className={navLinkClass('/how-it-works')}>
            Verification
          </Link>
          <Link to="/contact" className={navLinkClass('/contact')}>
            Contact
          </Link>

          {user ? (
            <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
              <Link
                to={
                  user.mustChangePassword && user.role === 'STUDENT'
                    ? '/student/change-password'
                    : ROLE_DASHBOARD_PATHS[user.role] || '/'
                }
                className="btn-primary py-2 text-xs"
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <button onClick={handleLogout} className="btn-secondary py-2 text-xs" type="button">
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setLoginMenuOpen((v) => !v)}
                className="btn-primary py-2"
              >
                Login
                <ChevronDown className="h-4 w-4" />
              </button>
              {loginMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-md border border-slate-200 bg-white py-1.5 shadow-lg"
                  onMouseLeave={() => setLoginMenuOpen(false)}
                >
                  <Link
                    to="/login/student"
                    onClick={() => setLoginMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-navy-900"
                  >
                    Student Login
                  </Link>
                  <Link
                    to="/login/college"
                    onClick={() => setLoginMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-navy-900"
                  >
                    College Administrator
                  </Link>
                  <Link
                    to="/login/university"
                    onClick={() => setLoginMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-navy-900"
                  >
                    University Administrator
                  </Link>
                  <Link
                    to="/login/company"
                    onClick={() => setLoginMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-navy-900"
                  >
                    Company / Recruiter
                  </Link>
                  <div className="my-1 border-t border-slate-100" />
                  <Link
                    to="/login/super-admin"
                    onClick={() => setLoginMenuOpen(false)}
                    className="block px-4 py-2 text-sm font-medium text-navy-800 hover:bg-slate-50"
                  >
                    Super Admin Portal
                  </Link>
                </div>
              )}
            </div>
          )}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link to="/" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-slate-700">
              Home
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-slate-700">
              About
            </Link>
            <Link
              to="/how-it-works"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-slate-700"
            >
              Verification
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="text-sm font-medium text-slate-700">
              Contact
            </Link>
            <div className="my-1 border-t border-slate-200" />
            {user ? (
              <>
                <Link
                  to={ROLE_DASHBOARD_PATHS[user.role] || '/'}
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary text-center"
                >
                  Open Dashboard
                </Link>
                <button onClick={handleLogout} className="btn-secondary" type="button">
                  Sign Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                <Link to="/login/student" onClick={() => setMobileOpen(false)} className="btn-secondary justify-start">
                  Student Login
                </Link>
                <Link to="/login/college" onClick={() => setMobileOpen(false)} className="btn-secondary justify-start">
                  College Admin Login
                </Link>
                <Link
                  to="/login/university"
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary justify-start"
                >
                  University Admin Login
                </Link>
                <Link to="/login/company" onClick={() => setMobileOpen(false)} className="btn-secondary justify-start">
                  Company / Recruiter Login
                </Link>
                <Link
                  to="/login/super-admin"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary justify-start"
                >
                  Super Admin Login
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
