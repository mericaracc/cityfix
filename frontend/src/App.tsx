import { lazy, Suspense } from 'react'
import { useLanguage } from './i18n/useLanguage'
import { Route, Routes, useMatch } from 'react-router'
import { useAuth } from './auth/AuthContext'
import RequireAuth from './auth/RequireAuth'
import NavBar from './components/NavBar'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'

const ReportPage = lazy(() => import('./pages/ReportPage'))
const TrackPage = lazy(() => import('./pages/TrackPage'))
const CommunityPage = lazy(() => import('./pages/CommunityPage'))
const Awareness = lazy(() => import('./pages/Awareness'))
const StatusPage = lazy(() => import('./pages/StatusPage'))
const SignInPage = lazy(() => import('./pages/SignInPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const AdminSignInPage = lazy(() => import('./pages/AdminSignInPage'))
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'))

export default function App() {
  const { language, t } = useLanguage()
  // These pages refresh translations without discarding filters or an unfinished draft.
  const home = useMatch('/')
  const reporting = useMatch('/report')
  // Discard private drafts and report data when the session ends.
  const userId = useAuth().user?.id
  return (
    <>
      <a className="visually-hidden" href="#main">{t('Skip to content')}</a>
      <NavBar />
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<p role="status">{t('Loading…')}</p>}>
          <Routes key={home || reporting ? 'keep-selection' : language}>
            <Route path="/" element={<HomePage key={userId} />} />
            <Route path="/report" element={<ReportPage key={userId} />} />
            <Route path="/track" element={<TrackPage />} />
            <Route path="/track/:code" element={<TrackPage key={userId} />} />
            <Route path="/community" element={<CommunityPage key={userId} />} />
            <Route path="/awareness" element={<Awareness key={userId} />} />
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
        </Suspense>
      </main>
    </>
  )
}
