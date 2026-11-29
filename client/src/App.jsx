import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Public pages
import PublicLayout from './components/public/PublicLayout';
import HomePage from './pages/public/HomePage';
const ProductPage = lazy(() => import('./pages/public/ProductPage'));
const AboutPage = lazy(() => import('./pages/public/AboutPage'));
const ContactPage = lazy(() => import('./pages/public/ContactPage'));

// Admin pages
import AdminLayout from './components/admin/AdminLayout';
import LoginPage from './pages/admin/LoginPage';
const DashboardHome = lazy(() => import('./pages/admin/DashboardHome'));
const CustomersPage = lazy(() => import('./pages/admin/CustomersPage'));
const CustomerDetailPage = lazy(() => import('./pages/admin/CustomerDetailPage'));
const RenewalsPage = lazy(() => import('./pages/admin/RenewalsPage'));
const CrossSellPage = lazy(() => import('./pages/admin/CrossSellPage'));
const ClaimsPage = lazy(() => import('./pages/admin/ClaimsPage'));
const CollectionsPage = lazy(() => import('./pages/admin/CollectionsPage'));
const StaffPage = lazy(() => import('./pages/admin/StaffPage'));
const ContactsAdminPage = lazy(() => import('./pages/admin/ContactsAdminPage'));
const GroupsPage = lazy(() => import('./pages/admin/GroupsPage'));
const DepartmentsPage = lazy(() => import('./pages/admin/DepartmentsPage'));
const DocsPage = lazy(() => import('./pages/admin/DocsPage'));
const CommissionPage = lazy(() => import('./pages/admin/CommissionPage'));
const RenewalDeskPage = lazy(() => import('./pages/admin/RenewalDeskPage'));
const LeadsPage = lazy(() => import('./pages/admin/LeadsPage'));
const ImportPage = lazy(() => import('./pages/admin/ImportPage'));
const DuplicatesPage = lazy(() => import('./pages/admin/DuplicatesPage'));
const InsurersPage = lazy(() => import('./pages/admin/InsurersPage'));
const AuditPage = lazy(() => import('./pages/admin/AuditPage'));

const Spinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="text-center">
      <div className="w-12 h-12 border-4 border-brand-700 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
      <p className="text-gray-500 font-medium">Loading...</p>
    </div>
  </div>
);

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/admin/renewal-desk" replace />;
  return children;
};

// Landing page redirects based on role
const RoleHome = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role === 'renewal_employee') return <Navigate to="/admin/renewal-desk" replace />;
  if (!['owner', 'manager'].includes(user.role)) return <Navigate to="/admin/renewals" replace />;
  return <DashboardHome />;
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: { fontFamily: 'Inter, sans-serif', borderRadius: '10px' },
            success: { iconTheme: { primary: '#003580', secondary: '#fff' } },
          }}
        />
        <Suspense fallback={<Spinner />}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<PublicLayout />}>
              <Route index element={<HomePage />} />
              <Route path="products/:type" element={<ProductPage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="contact" element={<ContactPage />} />
            </Route>

            {/* Admin Routes */}
            <Route path="/admin/login" element={<LoginPage />} />
            <Route path="/admin" element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }>
              <Route index element={<RoleHome />} />
              <Route path="renewal-desk" element={
                <ProtectedRoute roles={['owner', 'manager', 'renewal_employee']}>
                  <RenewalDeskPage />
                </ProtectedRoute>
              } />
              <Route path="groups" element={<GroupsPage />} />
              <Route path="departments" element={<DepartmentsPage />} />
              <Route path="docs" element={<DocsPage />} />
              <Route path="customers" element={<CustomersPage />} />
              <Route path="customers/:id" element={<CustomerDetailPage />} />
              <Route path="renewals"    element={<RenewalsPage />} />
              <Route path="commission"  element={<CommissionPage />} />
              <Route path="cross-sell" element={
                <ProtectedRoute roles={['owner', 'manager']}>
                  <CrossSellPage />
                </ProtectedRoute>
              } />
              <Route path="claims" element={<ClaimsPage />} />
              <Route path="collections" element={<CollectionsPage />} />
              <Route path="staff" element={
                <ProtectedRoute roles={['owner']}>
                  <StaffPage />
                </ProtectedRoute>
              } />
              <Route path="leads" element={
                <ProtectedRoute roles={['owner', 'manager', 'renewal_employee']}>
                  <LeadsPage />
                </ProtectedRoute>
              } />
              <Route path="duplicates" element={
                <ProtectedRoute roles={['owner', 'manager', 'renewal_employee']}>
                  <DuplicatesPage />
                </ProtectedRoute>
              } />
              {[['import', ImportPage], ['insurers', InsurersPage], ['audit', AuditPage]].map(([path, Page]) => (
                <Route key={path} path={path} element={
                  <ProtectedRoute roles={['owner', 'manager']}>
                    <Page />
                  </ProtectedRoute>
                } />
              ))}
              <Route path="contacts" element={
                <ProtectedRoute roles={['owner', 'manager']}>
                  <ContactsAdminPage />
                </ProtectedRoute>
              } />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
