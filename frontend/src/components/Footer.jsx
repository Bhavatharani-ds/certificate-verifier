import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-navy-800" />
              <span className="text-base font-bold text-navy-900">
                Student Certificate Verification Portal (SCVP)
              </span>
            </div>
            <p className="mt-2 max-w-md text-sm text-slate-600">
              Centralized academic credential authentication platform utilizing SHA-256 cryptographic hashing,
              role-based institutional controls, and immutable audit trails.
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Portal Links</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/about" className="hover:text-navy-900">
                  About the Portal
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-navy-900">
                  How Verification Works
                </Link>
              </li>
              <li>
                <Link to="/register/institution" className="hover:text-navy-900">
                  Institution Onboarding
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-navy-900">
                  Contact & Support
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Role Access</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/login/student" className="hover:text-navy-900">
                  Student Portal
                </Link>
              </li>
              <li>
                <Link to="/login/college" className="hover:text-navy-900">
                  College Admin Portal
                </Link>
              </li>
              <li>
                <Link to="/login/university" className="hover:text-navy-900">
                  University Admin Portal
                </Link>
              </li>
              <li>
                <Link to="/login/company" className="hover:text-navy-900">
                  Company Verification
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Student Certificate Verification Portal (SCVP). All rights reserved.</p>
          <p className="mt-2 sm:mt-0">Protected by SHA-256 Integrity Anchoring &amp; RBAC Security</p>
        </div>
      </div>
    </footer>
  );
}
