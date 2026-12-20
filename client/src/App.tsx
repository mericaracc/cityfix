import { useLanguage } from './i18n/useLanguage'
import { Route, Routes, useMatch } from 'react-router'
import { useAuth } from './auth/AuthContext'
import RequireAuth from './auth/RequireAuth'
import NavBar from './components/NavBar'
import ReportPage from './pages/ReportPage'
import TrackPage from './pages/TrackPage'
import CommunityPage from './pages/CommunityPage'
import AlertsPage, { CriticalAlerts } from './pages/AlertsPage'
import Awareness from './pages/Awareness'
import StatusPage from './pages/StatusPage'
import HomePage from './pages/HomePage'
import SignInPage from './pages/SignInPage'
import RegisterPage from './pages/RegisterPage'
import AccountPage from './pages/AccountPage'
import AdminSignInPage from './pages/AdminSignInPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
  const { language, t } = useLanguage()
  // Keep the resident's draft mounted while the report lists reload in the new language.
  const reporting = useMatch('/report')
  // Discard private drafts and report data when the session ends.
  const userId = useAuth().user?.id
  return (
    <>
      <a className="visually-hidden" href="#main">{t('Skip to content')}</a>
      <NavBar />
      <main id="main" tabIndex={-1}>
        <Routes key={reporting ? 'report' : language}>
          <Route path="/" element={<><CriticalAlerts /><HomePage key={userId} /></>} />
          <Route path="/report" element={<ReportPage key={userId} />} />
          <Route path="/track" element={<TrackPage />} />
          <Route path="/track/:code" element={<TrackPage key={userId} />} />
          <Route path="/community" element={<CommunityPage key={userId} />} />
          <Route path="/alerts" element={<AlertsPage key={userId} />} />
          <Route path="/awareness" element={<Awareness />} />
          <Route path="/status" element={<StatusPage key={userId} />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/account" element={
            <RequireAuth role="resident"><AccountPage key={userId} /></RequireAuth>
          } />
          <Route path="/admin/signin" element={<AdminSignInPage />} />
          <Route path="/admin" element={
            <RequireAuth role="admin"><AdminDashboardPage /></RequireAuth>
          } />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  )
}
