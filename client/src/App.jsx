import { useLanguage } from './i18n/LanguageProvider'
import { Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import RequireAuth from './auth/RequireAuth'
import NavBar from './components/NavBar'
import ReportPage from './pages/ReportPage'
import TrackPage from './pages/TrackPage'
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
  // If another tab switches accounts, discard the previous user's draft and report data.
  const userId = useAuth().user?.id
  return (
    <>
      <a className="skip-link" href="#main">{t('Skip to content')}</a>
      <NavBar />
      <main id="main" tabIndex={-1}>
        <Routes key={language}>
          <Route path="/" element={<HomePage key={userId} />} />
          <Route path="/report" element={<ReportPage key={userId} />} />
          <Route path="/track" element={<TrackPage />} />
          <Route path="/track/:code" element={<TrackPage key={userId} />} />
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
