import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { CommandLayout } from './layouts/CommandLayout';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { CommandCenterPage } from './dashboards/CommandCenterPage';
import { EmergencyMapPage } from './pages/EmergencyMapPage';
import { DisastersPage } from './pages/DisastersPage';
import { AIAgentsPage } from './pages/AIAgentsPage';
import { ReliefOrdersPage } from './pages/ReliefOrdersPage';
import { LiveTrackingPage } from './pages/LiveTrackingPage';
import { OptimizationAndRoutesPage } from './pages/OptimizationAndRoutesPage';
import { SuppliersAndInventoryPage } from './pages/SuppliersAndInventoryPage';
import { FleetPage } from './pages/FleetPage';
import { WeatherAndPredictivePage } from './pages/WeatherAndPredictivePage';
import { SimulationAndTwinPage } from './pages/SimulationAndTwinPage';
import {
  NotificationsPage,
  ReportsPage,
  AuditLogsPage,
  SystemSettingsPage,
} from './pages/OperationsAdminPages';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />

          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <CommandLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/app/command-center" replace />} />
            <Route path="command-center" element={<CommandCenterPage />} />
            <Route
              path="emergency-intelligence"
              element={
                <ProtectedRoute allowedRoles={['super_admin', 'coordinator']}>
                  <DisastersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="disasters"
              element={
                <ProtectedRoute allowedRoles={['super_admin', 'coordinator']}>
                  <DisastersPage />
                </ProtectedRoute>
              }
            />
            <Route path="map" element={<EmergencyMapPage />} />
            <Route path="weather" element={<WeatherAndPredictivePage mode="weather" />} />
            <Route
              path="agents"
              element={
                <ProtectedRoute allowedRoles={['super_admin', 'coordinator']}>
                  <AIAgentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="predictive"
              element={
                <ProtectedRoute allowedRoles={['super_admin', 'coordinator']}>
                  <WeatherAndPredictivePage mode="predictive" />
                </ProtectedRoute>
              }
            />
            <Route
              path="optimization"
              element={
                <ProtectedRoute allowedRoles={['super_admin', 'coordinator']}>
                  <OptimizationAndRoutesPage mode="optimization" />
                </ProtectedRoute>
              }
            />
            <Route
              path="suppliers"
              element={
                <ProtectedRoute allowedRoles={['super_admin', 'coordinator', 'supplier']}>
                  <SuppliersAndInventoryPage mode="suppliers" />
                </ProtectedRoute>
              }
            />
            <Route
              path="inventory"
              element={
                <ProtectedRoute allowedRoles={['super_admin', 'coordinator', 'supplier']}>
                  <SuppliersAndInventoryPage mode="inventory" />
                </ProtectedRoute>
              }
            />
            <Route
              path="fleet"
              element={
                <ProtectedRoute allowedRoles={['super_admin', 'coordinator', 'driver']}>
                  <FleetPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="routes"
              element={
                <ProtectedRoute allowedRoles={['super_admin', 'coordinator', 'driver']}>
                  <OptimizationAndRoutesPage mode="routes" />
                </ProtectedRoute>
              }
            />
            <Route path="orders" element={<ReliefOrdersPage />} />
            <Route path="tracking" element={<LiveTrackingPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route
              path="simulation"
              element={
                <ProtectedRoute allowedRoles={['super_admin', 'coordinator']}>
                  <SimulationAndTwinPage mode="simulation" />
                </ProtectedRoute>
              }
            />
            <Route
              path="digital-twin"
              element={
                <ProtectedRoute allowedRoles={['super_admin', 'coordinator']}>
                  <SimulationAndTwinPage mode="twin" />
                </ProtectedRoute>
              }
            />
            <Route
              path="reports"
              element={
                <ProtectedRoute allowedRoles={['super_admin', 'coordinator']}>
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="audit-logs"
              element={
                <ProtectedRoute allowedRoles={['super_admin', 'coordinator']}>
                  <AuditLogsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="settings"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <SystemSettingsPage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
