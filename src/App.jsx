import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { UserGuide } from './pages/UserGuide';
import { ROLES } from './db/schema';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) return <div>Loading...</div>;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/user-guide" element={<UserGuide />} />

            <Route element={<Layout />}>
              <Route path="/" element={<Navigate to="/login" replace />} />

              {/* Admin Routes */}
              <Route
                path="/admin/*"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                    <AdminRoutes />
                  </ProtectedRoute>
                }
              />

              {/* Employee Routes */}
              <Route
                path="/employee/*"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.EMPLOYEE]}>
                    <EmployeeRoutes />
                  </ProtectedRoute>
                }
              />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

// Placeholder for sub-routes
import { Dashboard } from './pages/admin/Dashboard';
import { Areas } from './pages/admin/Areas';
import { Farms } from './pages/admin/Farms';

import { Employees } from './pages/admin/Employees';
import { TerritoryMap } from './pages/admin/TerritoryMap';

const AdminRoutes = () => {
  return (
    <Routes>
      <Route index element={<Dashboard />} />
      <Route path="areas" element={<Areas />} />
      <Route path="farms" element={<Farms />} />
      <Route path="employees" element={<Employees />} />
      <Route path="territory-map" element={<TerritoryMap />} />
    </Routes>
  );
};

import { EmployeeFlow } from './pages/employee/EmployeeFlow';

const EmployeeRoutes = () => {
  return (
    <Routes>
      <Route index element={<EmployeeFlow />} />
    </Routes>
  );
};

export default App;
