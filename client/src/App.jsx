import { Navigate, Route, Routes } from 'react-router-dom';
import { RequireStaff, RequireUser } from './auth/RouteGuards.jsx';
import PublicLayout from './components/PublicLayout.jsx';
import StaffLayout from './components/StaffLayout.jsx';
import HomePage from './pages/HomePage.jsx';
import ReportPage from './pages/ReportPage.jsx';
import IssuesPage from './pages/IssuesPage.jsx';
import IssueDetailPage from './pages/IssueDetailPage.jsx';
import TrackPage from './pages/TrackPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import StatusPage from './pages/StatusPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import MyReportsPage from './pages/MyReportsPage.jsx';
import StaffOverviewPage from './pages/StaffOverviewPage.jsx';
import StaffQueuePage from './pages/StaffQueuePage.jsx';
import StaffDistrictsPage from './pages/StaffDistrictsPage.jsx';
import StaffDataPage from './pages/StaffDataPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

// Two portals (SPEC v7): the public site for residents and /staff for city staff.
export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/issues" element={<IssuesPage />} />
        <Route path="/issues/:id" element={<IssueDetailPage />} />
        <Route path="/track" element={<TrackPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/status" element={<StatusPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/my-reports"
          element={
            <RequireUser>
              <MyReportsPage />
            </RequireUser>
          }
        />
        {/* The old token-based admin page now lives in the staff portal. */}
        <Route path="/admin" element={<Navigate to="/staff" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route
        path="/staff"
        element={
          <RequireStaff>
            <StaffLayout />
          </RequireStaff>
        }
      >
        <Route index element={<StaffOverviewPage />} />
        <Route path="queue" element={<StaffQueuePage />} />
        <Route path="districts" element={<StaffDistrictsPage />} />
        <Route path="data" element={<StaffDataPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
