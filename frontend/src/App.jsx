import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import AboutPage from './pages/AboutPage';
import HowVerificationWorksPage from './pages/HowVerificationWorksPage';
import ContactSupportPage from './pages/ContactSupportPage';
import InstitutionOnboardingPage from './pages/InstitutionOnboardingPage';

import {
  StudentLoginPage,
  CollegeLoginPage,
  UniversityLoginPage,
  CompanyLoginPage,
  SuperAdminLoginPage,
} from './pages/LoginPages';
import {
  ForceChangePasswordPage,
  ForgotPasswordPage,
  ResetPasswordPage,
} from './pages/PasswordManagementPages';

import StudentDashboardPage from './pages/StudentDashboardPage';
import CollegeDashboardPage from './pages/CollegeDashboardPage';
import StudentRegistrationPage from './pages/StudentRegistrationPage';
import CertificateUploadPage from './pages/CertificateUploadPage';
import UniversityDashboardPage from './pages/UniversityDashboardPage';
import CompanyDashboardPage from './pages/CompanyDashboardPage';
import VerificationResultPage from './pages/VerificationResultPage';
import SuperAdminDashboardPage from './pages/SuperAdminDashboardPage';
import AdminManagementPage from './pages/AdminManagementPage';
import AuditLogsPage from './pages/AuditLogsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-white">
          <Navbar />
          <main className="flex-1">
            <Routes>
              {/* Public Information & Onboarding Pages */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/how-it-works" element={<HowVerificationWorksPage />} />
              <Route path="/contact" element={<ContactSupportPage />} />
              <Route path="/register/institution" element={<InstitutionOnboardingPage />} />

              {/* Role-Specific Login Pages */}
              <Route path="/login/student" element={<StudentLoginPage />} />
              <Route path="/login/college" element={<CollegeLoginPage />} />
              <Route path="/login/university" element={<UniversityLoginPage />} />
              <Route path="/login/company" element={<CompanyLoginPage />} />
              <Route path="/login/super-admin" element={<SuperAdminLoginPage />} />

              {/* Password Recovery & First-Login Forced Change */}
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route
                path="/student/change-password"
                element={
                  <ProtectedRoute allowedRoles={['STUDENT']} allowTempPassword>
                    <ForceChangePasswordPage />
                  </ProtectedRoute>
                }
              />

              {/* Student Dashboard */}
              <Route
                path="/dashboard/student"
                element={
                  <ProtectedRoute allowedRoles={['STUDENT']}>
                    <StudentDashboardPage />
                  </ProtectedRoute>
                }
              />

              {/* College Admin Pages */}
              <Route
                path="/dashboard/college"
                element={
                  <ProtectedRoute allowedRoles={['COLLEGE_ADMIN']}>
                    <CollegeDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/college/register-student"
                element={
                  <ProtectedRoute allowedRoles={['COLLEGE_ADMIN']}>
                    <StudentRegistrationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/college/upload-certificate"
                element={
                  <ProtectedRoute allowedRoles={['COLLEGE_ADMIN']}>
                    <CertificateUploadPage />
                  </ProtectedRoute>
                }
              />

              {/* University Admin Dashboard */}
              <Route
                path="/dashboard/university"
                element={
                  <ProtectedRoute allowedRoles={['UNIVERSITY_ADMIN']}>
                    <UniversityDashboardPage />
                  </ProtectedRoute>
                }
              />

              {/* Company Verification Dashboard & Results Page */}
              <Route
                path="/dashboard/company"
                element={
                  <ProtectedRoute allowedRoles={['COMPANY']}>
                    <CompanyDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/verification/results" element={<VerificationResultPage />} />
              <Route path="/verification/results/:certificateId" element={<VerificationResultPage />} />

              {/* Super Admin Dashboard & Management */}
              <Route
                path="/dashboard/super-admin"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                    <SuperAdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/super-admin/management"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                    <AdminManagementPage />
                  </ProtectedRoute>
                }
              />

              {/* Shared Role-Scoped Audit Logs Page */}
              <Route
                path="/audit-logs"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'UNIVERSITY_ADMIN', 'COLLEGE_ADMIN']}>
                    <AuditLogsPage />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
