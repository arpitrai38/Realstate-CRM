import { Suspense, lazy } from 'react'
import { Box, CircularProgress } from '@mui/material'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { useAuth } from './context/useAuth.js'

const AiAssistantPage = lazy(() => import('./pages/AiAssistantPage.jsx'))
const AttendanceHrPage = lazy(() => import('./pages/AttendanceHrPage.jsx'))
const BookingsPage = lazy(() => import('./pages/BookingsPage.jsx'))
const BranchesPage = lazy(() => import('./pages/BranchesPage.jsx'))
const CommissionsPage = lazy(() => import('./pages/CommissionsPage.jsx'))
const CompanyProfilePage = lazy(() => import('./pages/CompanyProfilePage.jsx'))
const CustomerPortalPage = lazy(() => import('./pages/CustomerPortalPage.jsx'))
const CustomersPage = lazy(() => import('./pages/CustomersPage.jsx'))
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const DocumentsPage = lazy(() => import('./pages/DocumentsPage.jsx'))
const EmployeesPage = lazy(() => import('./pages/EmployeesPage.jsx'))
const FinancePage = lazy(() => import('./pages/FinancePage.jsx'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx'))
const HomePage = lazy(() => import('./pages/HomePage.jsx'))
const LeadRoutingPage = lazy(() => import('./pages/LeadRoutingPage.jsx'))
const LeadsPage = lazy(() => import('./pages/LeadsPage.jsx'))
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'))
const MarketingPage = lazy(() => import('./pages/MarketingPage.jsx'))
const OwnersPage = lazy(() => import('./pages/OwnersPage.jsx'))
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'))
const PropertiesPage = lazy(() => import('./pages/PropertiesPage.jsx'))
const RegisterCompanyPage = lazy(() => import('./pages/RegisterCompanyPage.jsx'))
const RegisterCustomerPage = lazy(() => import('./pages/RegisterCustomerPage.jsx'))
const ReportsPage = lazy(() => import('./pages/ReportsPage.jsx'))
const RolesPermissionsPage = lazy(() => import('./pages/RolesPermissionsPage.jsx'))
const SecuritySettingsPage = lazy(() => import('./pages/SecuritySettingsPage.jsx'))
const SiteVisitsPage = lazy(() => import('./pages/SiteVisitsPage.jsx'))
const SubscriptionsPage = lazy(() => import('./pages/SubscriptionsPage.jsx'))
const SuperAdminCompaniesPage = lazy(() => import('./pages/SuperAdminCompaniesPage.jsx'))
const SuperAdminSaaSPage = lazy(() => import('./pages/SuperAdminSaaSPage.jsx'))
const TasksPage = lazy(() => import('./pages/TasksPage.jsx'))

function RouteLoader() {
  return (
    <Box sx={{ minHeight: '60vh', display: 'grid', placeItems: 'center' }}>
      <CircularProgress />
    </Box>
  )
}

function ProtectedPage({ children, allowedRoles }) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  )
}

function RootEntry() {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return <RouteLoader />
  if (!isAuthenticated) return <HomePage />
  return (
    <AppShell>
      <Dashboard />
    </AppShell>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/home" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register-company" element={<RegisterCompanyPage />} />
            <Route path="/register-customer" element={<RegisterCustomerPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            <Route path="/" element={<RootEntry />} />
            <Route path="/leads" element={<ProtectedPage><LeadsPage /></ProtectedPage>} />
            <Route path="/routing" element={<ProtectedPage><LeadRoutingPage /></ProtectedPage>} />
            <Route path="/customers" element={<ProtectedPage><CustomersPage /></ProtectedPage>} />
            <Route path="/tasks" element={<ProtectedPage><TasksPage /></ProtectedPage>} />
            <Route path="/site-visits" element={<ProtectedPage><SiteVisitsPage /></ProtectedPage>} />
            <Route path="/bookings" element={<ProtectedPage><BookingsPage /></ProtectedPage>} />
            <Route path="/finance" element={<ProtectedPage><FinancePage /></ProtectedPage>} />
            <Route path="/commissions" element={<ProtectedPage><CommissionsPage /></ProtectedPage>} />
            <Route path="/properties" element={<ProtectedPage><PropertiesPage /></ProtectedPage>} />
            <Route path="/owners" element={<ProtectedPage><OwnersPage /></ProtectedPage>} />
            <Route path="/documents" element={<ProtectedPage><DocumentsPage /></ProtectedPage>} />
            <Route path="/marketing" element={<ProtectedPage><MarketingPage /></ProtectedPage>} />
            <Route path="/ai-assistant" element={<ProtectedPage><AiAssistantPage /></ProtectedPage>} />
            <Route path="/reports" element={<ProtectedPage><ReportsPage /></ProtectedPage>} />
            <Route path="/portal" element={<ProtectedPage allowedRoles={['customer']}><CustomerPortalPage /></ProtectedPage>} />
            <Route path="/profile" element={<ProtectedPage><ProfilePage /></ProtectedPage>} />
            <Route path="/super-admin/companies" element={<ProtectedPage allowedRoles={['super_admin']}><SuperAdminCompaniesPage /></ProtectedPage>} />
            <Route path="/super-admin/saas" element={<ProtectedPage allowedRoles={['super_admin']}><SuperAdminSaaSPage /></ProtectedPage>} />
            <Route path="/company" element={<ProtectedPage><CompanyProfilePage /></ProtectedPage>} />
            <Route path="/subscriptions" element={<ProtectedPage><SubscriptionsPage /></ProtectedPage>} />
            <Route path="/branches" element={<ProtectedPage><BranchesPage /></ProtectedPage>} />
            <Route path="/employees" element={<ProtectedPage><EmployeesPage /></ProtectedPage>} />
            <Route path="/hr" element={<ProtectedPage><AttendanceHrPage /></ProtectedPage>} />
            <Route path="/settings/security" element={<ProtectedPage><SecuritySettingsPage /></ProtectedPage>} />
            <Route path="/settings/roles" element={<ProtectedPage><RolesPermissionsPage /></ProtectedPage>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
