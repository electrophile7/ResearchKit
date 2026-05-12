import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Triage from './pages/Triage';
import Records from './pages/Records';
import EmergencyMonitor from './pages/EmergencyMonitor';
import Telemedicine from './pages/Telemedicine';
import VideoCall from './pages/VideoCall';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500">Loading...</p>
      </div>
    </div>
  );
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
    </div>
  );

  return (
    <Routes>
      {/* Public home page */}
      <Route path="/" element={user ? <Navigate to="/app" replace /> : <Home />} />

      {/* Auth */}
      <Route path="/login" element={user ? <Navigate to="/app" replace /> : <Login />} />

      {/* App (authenticated) */}
      <Route path="/app" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="triage" element={<Triage />} />
        <Route path="records" element={<Records />} />
        <Route path="records/:patientId" element={<Records />} />
        <Route path="emergency" element={<EmergencyMonitor />} />
        <Route path="telemedicine" element={<Telemedicine />} />
        <Route path="telemedicine/call/:roomId" element={<VideoCall />} />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
