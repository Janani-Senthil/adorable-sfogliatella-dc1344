import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './i18n'
import i18nInstance from './i18n'
import { AuthProvider, ProtectedRoute } from './context/authcontext'
import { ThemeProvider } from './context/themecontext'
import { AppShell } from './components/layout'
import { NotFoundPage, PublicLanding, RoleLoginPage, TrackPage } from './pages/publicpages'
import {
  ComplaintDetailPage,
  ComplaintsListPage,
  FeedbackPage,
  HomePage,
  NewComplaintPage,
  NotificationsPage,
  ProfilePage,
} from './pages/citizenpages'
import {
  AdminCategoriesPage,
  AdminDepartmentsPage,
  AdminUsersPage,
  DashboardPage,
  EscalationsPage,
  HotspotMapPage,
  ReportsPage,
} from './pages/staffpages'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<PublicLanding />} />
      <Route path="/landing" element={<PublicLanding />} />
      <Route path="/citizen/login" element={<RoleLoginPage mode="citizen" />} />
      <Route path="/login" element={<Navigate to="/citizen/login" replace />} />
      <Route path="/register" element={<Navigate to="/citizen/login" replace />} />
      <Route path="/admin/login" element={<RoleLoginPage mode="admin" />} />
      <Route path="/track" element={<TrackPage />} />
      <Route path="/track/:code" element={<TrackPage />} />

      <Route
        path="/home"
        element={
          <ProtectedRoute>
            <HomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/complaints"
        element={
          <ProtectedRoute allowStaff>
            <ComplaintsListPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/complaints/new"
        element={
          <ProtectedRoute>
            <NewComplaintPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/complaints/:id"
        element={
          <ProtectedRoute allowStaff>
            <ComplaintDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/feedback"
        element={
          <ProtectedRoute>
            <FeedbackPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <ProtectedRoute allowStaff>
            <NotificationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute allowStaff>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute admin>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/escalations"
        element={
          <ProtectedRoute roles={['ADMIN', 'HIGHER_AUTHORITY']}>
            <EscalationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/map"
        element={
          <ProtectedRoute roles={['ADMIN', 'HIGHER_AUTHORITY']}>
            <HotspotMapPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedRoute roles={['ADMIN', 'HIGHER_AUTHORITY']}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute roles={['ADMIN']}>
            <AdminUsersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/departments"
        element={
          <ProtectedRoute roles={['ADMIN']}>
            <AdminDepartmentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/categories"
        element={
          <ProtectedRoute roles={['ADMIN']}>
            <AdminCategoriesPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default function App() {
  useEffect(() => {
    const setLang = (lng: string) => {
      document.documentElement.lang = lng
    }
    setLang(i18nInstance.language || 'en')
    const handler = (lng: string) => setLang(lng)
    i18nInstance.on('languageChanged', handler)
    return () => i18nInstance.off('languageChanged', handler)
  }, [])

  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppShell>
            <AppRoutes />
          </AppShell>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
