import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import Layout from './components/Layout';
import { Loading } from './components/ui';
import Login from './pages/Login';
import Leads from './pages/Leads';
import Audit from './pages/Audit';
import Customers from './pages/Customers';
import CustomerDetail from './pages/CustomerDetail';
import Insurers from './pages/Insurers';
import Users from './pages/Users';
import NotFound from './pages/NotFound';

// Charts are the heaviest code: load them only when the dashboard opens
const Dashboard = lazy(() => import('./pages/Dashboard'));
import Renewals from './pages/Renewals';
import Policies from './pages/Policies';
import Import from './pages/Import';
import Duplicates from './pages/Duplicates';

function RequireAuth({ children, admin = false }) {
  const { user, checking, isAdmin } = useAuth();
  const location = useLocation();
  if (checking) return <Loading label="Checking your session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (admin && !isAdmin) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<Suspense fallback={<Loading />}><Dashboard /></Suspense>} />
        <Route path="leads" element={<Leads />} />
        <Route path="audit" element={<RequireAuth admin><Audit /></RequireAuth>} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetail />} />
        <Route path="insurers" element={<Insurers />} />
        <Route path="renewals" element={<Renewals />} />
        <Route path="policies" element={<Policies />} />
        <Route path="duplicates" element={<Duplicates />} />
        <Route path="import" element={<RequireAuth admin><Import /></RequireAuth>} />
        <Route path="users" element={<RequireAuth admin><Users /></RequireAuth>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
