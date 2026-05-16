import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth }  from './context/AuthContext';
import { ToastProvider }          from './context/ToastContext';
import Navbar         from './components/common/Navbar';
import GuestBanner    from './components/common/GuestBanner';
import LoadingSpinner from './components/common/LoadingSpinner';

import LoginPage              from './pages/LoginPage';
import OAuth2RedirectPage     from './pages/OAuth2RedirectPage';
import DashboardPage          from './pages/DashboardPage';
import BooksPage              from './pages/BooksPage';
import BookDetailPage         from './pages/BookDetailPage';
import MyIssuesPage           from './pages/MyIssuesPage';
import ProfilePage            from './pages/ProfilePage';
import SearchPage             from './pages/SearchPage';
import PaymentPage            from './pages/PaymentPage';
import PaymentHistoryPage     from './pages/PaymentHistoryPage';
import MyReservationsPage     from './pages/MyReservationsPage';
import AdminDashboardPage     from './pages/AdminDashboardPage';
import AdminBooksPage         from './pages/AdminBooksPage';
import AdminUsersPage         from './pages/AdminUsersPage';
import AdminTransactionsPage  from './pages/AdminTransactionsPage';
import AdminPaymentsPage      from './pages/AdminPaymentsPage';
import NotFoundPage           from './pages/NotFoundPage';

import './styles/global.css';

/** Any authenticated user incl. guests */
const ProtectedRoute = ({ children, requireAdmin = false, requireMember = false }) => {
  const { user, loading, isAdmin, isGuest } = useAuth();
  if (loading) return <LoadingSpinner fullPage />;
  if (!user)   return <Navigate to="/login" replace />;
  if (requireAdmin  && !isAdmin())        return <Navigate to="/dashboard" replace />;
  if (requireMember && isGuest())         return <Navigate to="/login"    replace />;
  return children;
};

const AppRoutes = () => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullPage />;

  return (
    <BrowserRouter>
      <Navbar />
      <GuestBanner />
      <main className="main-content">
        <Routes>
          {/* Public */}
          <Route path="/login"           element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
          <Route path="/oauth2/redirect" element={<OAuth2RedirectPage />} />

          {/* Authenticated (guests allowed to browse) */}
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/books"     element={<ProtectedRoute><BooksPage /></ProtectedRoute>} />
          <Route path="/books/:id" element={<ProtectedRoute><BookDetailPage /></ProtectedRoute>} />
          <Route path="/search"    element={<ProtectedRoute><SearchPage /></ProtectedRoute>} />

          {/* Members only (no guests) */}
          <Route path="/my-issues"         element={<ProtectedRoute requireMember><MyIssuesPage /></ProtectedRoute>} />
          <Route path="/profile"           element={<ProtectedRoute requireMember><ProfilePage /></ProtectedRoute>} />
          <Route path="/pay"               element={<ProtectedRoute requireMember><PaymentPage /></ProtectedRoute>} />
          <Route path="/payments/history"  element={<ProtectedRoute requireMember><PaymentHistoryPage /></ProtectedRoute>} />
          <Route path="/reservations"        element={<ProtectedRoute requireMember><MyReservationsPage /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin"               element={<ProtectedRoute requireAdmin><AdminDashboardPage /></ProtectedRoute>} />
          <Route path="/admin/books"         element={<ProtectedRoute requireAdmin><AdminBooksPage /></ProtectedRoute>} />
          <Route path="/admin/users"         element={<ProtectedRoute requireAdmin><AdminUsersPage /></ProtectedRoute>} />
          <Route path="/admin/transactions"  element={<ProtectedRoute requireAdmin><AdminTransactionsPage /></ProtectedRoute>} />
          <Route path="/admin/payments"      element={<ProtectedRoute requireAdmin><AdminPaymentsPage /></ProtectedRoute>} />

          <Route path="/"  element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
          <Route path="*"  element={<NotFoundPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </AuthProvider>
  );
}
