import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';

// Layouts
import PublicLayout from './layouts/PublicLayout';
import JobSeekerLayout from './layouts/JobSeekerLayout';
import RecruiterLayout from './layouts/RecruiterLayout';
import AdminLayout from './layouts/AdminLayout';

// Public pages
import HomePage from './pages/public/HomePage';
import JobsPage from './pages/public/JobsPage';
import JobDetailPage from './pages/public/JobDetailPage';
import CompaniesPage from './pages/public/CompaniesPage';
import CompanyDetailPage from './pages/public/CompanyDetailPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';

// Job Seeker pages
import JSDashboard from './pages/jobseeker/Dashboard';
import JSProfile from './pages/jobseeker/Profile';
import JSApplications from './pages/jobseeker/Applications';
import JSResumes from './pages/jobseeker/Resumes';
import JSSavedJobs from './pages/jobseeker/SavedJobs';
import JSAiTools from './pages/jobseeker/AiTools';

// Recruiter pages
import RecDashboard from './pages/recruiter/Dashboard';
import RecJobs from './pages/recruiter/Jobs';
import RecPostJob from './pages/recruiter/PostJob';
import RecApplications from './pages/recruiter/Applications';
import RecProfile from './pages/recruiter/Profile';

// Admin pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';
import AdminJobs from './pages/admin/Jobs';
import AdminCompanies from './pages/admin/Companies';
import AdminReports from './pages/admin/Reports';
import AdminActivityLogs from './pages/admin/ActivityLogs';

// Guards
const ProtectedRoute = ({ children, role }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role && !(role === 'recruiter' && user.role === 'admin')) {
    return <Navigate to="/" replace />;
  }
  return children;
};

const GuestRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) {
    if (user.role === 'recruiter') return <Navigate to="/recruiter/dashboard" replace />;
    if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
    return <Navigate to="/jobseeker/dashboard" replace />;
  }
  return children;
};

const AppRoutes = () => (
  <Routes>
    {/* Public */}
    <Route element={<PublicLayout />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/jobs" element={<JobsPage />} />
      <Route path="/jobs/:id" element={<JobDetailPage />} />
      <Route path="/companies" element={<CompaniesPage />} />
      <Route path="/companies/:id" element={<CompanyDetailPage />} />
      <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
    </Route>

    {/* Auth */}
    <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
    <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
    <Route path="/forgot-password" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />
    <Route path="/reset-password/:token" element={<GuestRoute><ResetPasswordPage /></GuestRoute>} />

    {/* Job Seeker */}
    <Route path="/jobseeker" element={<ProtectedRoute role="jobseeker"><JobSeekerLayout /></ProtectedRoute>}>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<JSDashboard />} />
      <Route path="profile" element={<JSProfile />} />
      <Route path="applications" element={<JSApplications />} />
      <Route path="resumes" element={<JSResumes />} />
      <Route path="saved-jobs" element={<JSSavedJobs />} />
      <Route path="ai-tools" element={<JSAiTools />} />
    </Route>

    {/* Recruiter */}
    <Route path="/recruiter" element={<ProtectedRoute role="recruiter"><RecruiterLayout /></ProtectedRoute>}>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<RecDashboard />} />
      <Route path="jobs" element={<RecJobs />} />
      <Route path="jobs/post" element={<RecPostJob />} />
      <Route path="jobs/:id/edit" element={<RecPostJob />} />
      <Route path="applications" element={<RecApplications />} />
      <Route path="profile" element={<RecProfile />} />
    </Route>

    {/* Admin */}
    <Route path="/admin" element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<AdminDashboard />} />
      <Route path="users" element={<AdminUsers />} />
      <Route path="jobs" element={<AdminJobs />} />
      <Route path="companies" element={<AdminCompanies />} />
      <Route path="reports" element={<AdminReports />} />
      <Route path="activity-logs" element={<AdminActivityLogs />} />
    </Route>

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: { borderRadius: '10px', background: '#1e293b', color: '#f1f5f9' },
            success: { iconTheme: { primary: '#22c55e', secondary: '#f1f5f9' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#f1f5f9' } },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}
