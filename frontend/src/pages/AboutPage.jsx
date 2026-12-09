import { ShieldCheck, Building2, GraduationCap, Briefcase, Landmark } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AboutPage() {
  const roles = [
    {
      icon: <ShieldCheck className="h-6 w-6 text-navy-800" />,
      title: 'Super Administrator',
      desc: 'Governs institutional onboarding, approves or suspends colleges/universities, manages institution-level permissions, and audits security alerts.',
    },
    {
      icon: <Landmark className="h-6 w-6 text-navy-800" />,
      title: 'University Administrator',
      desc: 'Oversees affiliated colleges, verifies pending institutional certificate submissions, monitors corrections, and inspects institution-wise reports.',
    },
    {
      icon: <Building2 className="h-6 w-6 text-navy-800" />,
      title: 'College Administrator',
      desc: 'Registers enrolled students, issues official academic certificates with automated SHA-256 hashing, manages versioned replacements, and revokes invalid records.',
    },
    {
      icon: <GraduationCap className="h-6 w-6 text-navy-800" />,
      title: 'Student',
      desc: 'Accesses verified academic profiles, downloads official certificates and SHA-256 fingerprints in read-only mode, and controls company consent permissions.',
    },
    {
      icon: <Briefcase className="h-6 w-6 text-navy-800" />,
      title: 'Company / Recruiter',
      desc: 'Searches credentials by Registration Number or Certificate ID, verifies byte-level SHA-256 authenticity, and requests student consent for detailed profiles.',
    },
  ];

  return (
    <div className="bg-white py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-6">
          <h1 className="text-3xl font-bold text-navy-900">About the Student Certificate Verification Portal</h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            SCVP is designed to eliminate academic credential forgery and manual verification bottlenecks by creating a
            trusted, role-governed digital bridge between educational institutions, universities, students, and
            employers.
          </p>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {roles.map((r) => (
            <div key={r.title} className="card-formal p-6">
              {r.icon}
              <h2 className="mt-3 text-lg font-semibold text-navy-900">{r.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{r.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-lg border border-slate-200 bg-slate-50 p-6">
          <h2 className="text-lg font-semibold text-navy-900">Privacy &amp; Data Integrity Commitment</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Official certificate files are stored outside public web roots and streamed only to authorized parties.
            Students cannot alter official institutional files, colleges are strictly isolated to their own student
            records, and employers require explicit student consent to view personal contact details.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/how-it-works" className="btn-primary text-xs">
              Explore Cryptographic Verification
            </Link>
            <Link to="/contact" className="btn-secondary text-xs">
              Contact Portal Support
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
