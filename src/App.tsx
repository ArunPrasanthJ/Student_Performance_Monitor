import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from 'sonner';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Classes from './pages/Classes';
import Attendance from './pages/Attendance';
import Marks from './pages/Marks';
import Reports from './pages/Reports';
import Teachers from './pages/Teachers';
import Login from './pages/Login';

const PrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
};

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Toaster position="top-right" richColors />
      <Sidebar />
      <main className="flex-1 p-8 max-w-7xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
};

function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/" />} />
      
      <Route path="/" element={
        <PrivateRoute>
          <AppLayout><Dashboard /></AppLayout>
        </PrivateRoute>
      } />
      
      <Route path="/students" element={
        <PrivateRoute>
          <AppLayout><Students /></AppLayout>
        </PrivateRoute>
      } />

      <Route path="/classes" element={
        <PrivateRoute>
          <AppLayout><Classes /></AppLayout>
        </PrivateRoute>
      } />

      <Route path="/attendance" element={
        <PrivateRoute>
          <AppLayout><Attendance /></AppLayout>
        </PrivateRoute>
      } />

      <Route path="/marks" element={
        <PrivateRoute>
          <AppLayout><Marks /></AppLayout>
        </PrivateRoute>
      } />

      <Route path="/reports" element={
        <PrivateRoute>
          <AppLayout><Reports /></AppLayout>
        </PrivateRoute>
      } />

      <Route path="/teachers" element={
        <PrivateRoute>
          <AppLayout><Teachers /></AppLayout>
        </PrivateRoute>
      } />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}
