import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';

import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { NetworkMonitoringPage } from './pages/NetworkMonitoringPage';
import { DatasetAnalysisPage } from './pages/DatasetAnalysisPage';
import { LiveCapturePage } from './pages/LiveCapturePage';
import { ThreatDetectionPage } from './pages/ThreatDetectionPage';
import { AnomalyDetectionPage } from './pages/AnomalyDetectionPage';
import { RiskAssessmentPage } from './pages/RiskAssessmentPage';
import { EncryptionCenterPage } from './pages/EncryptionCenterPage';
import { InvestigationCenterPage } from './pages/InvestigationCenterPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { ReportsPage } from './pages/ReportsPage';
import { ModelPerformancePage } from './pages/ModelPerformancePage';
import { SettingsPage } from './pages/SettingsPage';
import { UserManagementPage } from './pages/UserManagementPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({ children, adminOnly }) => {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          <Route path="/" element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }>
            <Route index element={<DashboardPage />} />
            <Route path="network" element={<NetworkMonitoringPage />} />
            <Route path="datasets" element={<DatasetAnalysisPage />} />
            <Route path="capture" element={<LiveCapturePage />} />
            <Route path="threats" element={<ThreatDetectionPage />} />
            <Route path="anomalies" element={<AnomalyDetectionPage />} />
            <Route path="risk" element={<RiskAssessmentPage />} />
            <Route path="encryption" element={<EncryptionCenterPage />} />
            <Route path="investigations" element={<InvestigationCenterPage />} />
            <Route path="audit" element={<AuditLogsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="models" element={<ModelPerformancePage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="users" element={
              <ProtectedRoute adminOnly>
                <UserManagementPage />
              </ProtectedRoute>
            } />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
