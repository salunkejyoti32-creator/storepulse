import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute, getHomePathForRole } from './routes/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { OwnerDashboardPage } from './pages/OwnerDashboardPage';
import { UpdatePasswordPage } from './pages/UpdatePasswordPage';

function RootRedirect() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getHomePathForRole(user.role)} replace />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Admin Protected Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardPage view="overview" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardPage view="users" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/stores"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardPage view="stores" />
                </ProtectedRoute>
              }
            />

            {/* Normal User Protected Routes */}
            <Route
              path="/user"
              element={
                <ProtectedRoute allowedRoles={['user']}>
                  <UserDashboardPage />
                </ProtectedRoute>
              }
            />

            {/* Store Owner Protected Routes */}
            <Route
              path="/owner"
              element={
                <ProtectedRoute allowedRoles={['store_owner']}>
                  <OwnerDashboardPage />
                </ProtectedRoute>
              }
            />

            {/* Shared Authenticated Account Route */}
            <Route
              path="/account/password"
              element={
                <ProtectedRoute allowedRoles={['admin', 'user', 'store_owner']}>
                  <UpdatePasswordPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
