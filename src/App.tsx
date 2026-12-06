import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Movements from './pages/Movements';
import OtherIncome from './pages/OtherIncome';
import Settings from './pages/Settings';
import Users from './pages/Users';
import Rates from './pages/Rates';
import MembershipPlans from './pages/MembershipPlans';
import Memberships from './pages/Memberships';
import MembershipDetail from './pages/MembershipDetail';
import { canViewMemberships } from './lib/memberships';
import { useCurrentUser } from './lib/session';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

// Hides the page from non-admins; the API enforces the role on every request anyway.
// Sessions started before roles existed have no stored role: wait for GET /me.
const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const user = useCurrentUser();
  if (!user?.rol) {
    return null;
  }
  if (user.rol !== 'admin') {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

// Memberships are read by admin and supervisor (the API also refuses operadors).
const StaffRoute = ({ children }: { children: React.ReactNode }) => {
  const user = useCurrentUser();
  if (!user?.rol) {
    return null;
  }
  if (!canViewMemberships(user.rol)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={
            <ProtectedRoute>
              <DashboardLayout>
                <Dashboard />
              </DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/movements" element={
            <ProtectedRoute>
              <DashboardLayout>
                <Movements />
              </DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/other-income" element={
            <ProtectedRoute>
              <DashboardLayout>
                <OtherIncome />
              </DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/settings" element={
            <ProtectedRoute>
              <DashboardLayout>
                <Settings />
              </DashboardLayout>
            </ProtectedRoute>
          } />
          <Route path="/users" element={
            <ProtectedRoute>
              <AdminRoute>
                <DashboardLayout>
                  <Users />
                </DashboardLayout>
              </AdminRoute>
            </ProtectedRoute>
          } />
          <Route path="/rates" element={
            <ProtectedRoute>
              <AdminRoute>
                <DashboardLayout>
                  <Rates />
                </DashboardLayout>
              </AdminRoute>
            </ProtectedRoute>
          } />
          <Route path="/memberships" element={
            <ProtectedRoute>
              <StaffRoute>
                <DashboardLayout>
                  <Memberships />
                </DashboardLayout>
              </StaffRoute>
            </ProtectedRoute>
          } />
          <Route path="/memberships/:id" element={
            <ProtectedRoute>
              <StaffRoute>
                <DashboardLayout>
                  <MembershipDetail />
                </DashboardLayout>
              </StaffRoute>
            </ProtectedRoute>
          } />
          <Route path="/membership-plans" element={
            <ProtectedRoute>
              <StaffRoute>
                <DashboardLayout>
                  <MembershipPlans />
                </DashboardLayout>
              </StaffRoute>
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </QueryClientProvider>
  );
}

export default App;
