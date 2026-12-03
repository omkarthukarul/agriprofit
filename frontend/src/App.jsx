import { lazy, Suspense } from 'react';
import { useAgpTranslation } from './i18n/AgpI18n.jsx';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AgpAuthProvider } from './context/AgpAuthContext.jsx';
import { useAgpAuth } from './hooks/useAgpAuth.js';
import { agpRoleHomePath } from './utils/agpFormatters.js';

import { AgpAuthPage } from './pages/AgpAuthPage.jsx';
import { AgpFarmerDashboardPage } from './pages/farmer/AgpFarmerDashboardPage.jsx';
import { AgpFarmerListingsPage } from './pages/farmer/AgpFarmerListingsPage.jsx';
import { AgpFarmerOrdersPage } from './pages/farmer/AgpFarmerOrdersPage.jsx';
import { AgpFarmerProfitPage } from './pages/farmer/AgpFarmerProfitPage.jsx';

import { AgpWholesalerDashboardPage } from './pages/buyer/AgpWholesalerDashboardPage.jsx';
import { AgpMarketplacePage } from './pages/buyer/AgpMarketplacePage.jsx';
import { AgpBuyerOrdersPage } from './pages/buyer/AgpBuyerOrdersPage.jsx';

import { AgpDeliveryDashboardPage } from './pages/delivery/AgpDeliveryDashboardPage.jsx';
import { AgpDeliveryJobsPage } from './pages/delivery/AgpDeliveryJobsPage.jsx';
import { AgpDeliveryMyJobsPage } from './pages/delivery/AgpDeliveryMyJobsPage.jsx';
import { AgpDeliveryEarningsPage } from './pages/delivery/AgpDeliveryEarningsPage.jsx';

import { AgpHubDashboardPage } from './pages/hub/AgpHubDashboardPage.jsx';
import { AgpHubIncomingPage } from './pages/hub/AgpHubIncomingPage.jsx';
import { AgpHubInventoryPage } from './pages/hub/AgpHubInventoryPage.jsx';
import { AgpHubDispatchPage } from './pages/hub/AgpHubDispatchPage.jsx';

import { AgpGovernmentDashboardPage } from './pages/government/AgpGovernmentDashboardPage.jsx';
import { AgpGovernmentProcurementPage } from './pages/government/AgpGovernmentProcurementPage.jsx';
import { AgpGovernmentAnalyticsPage } from './pages/government/AgpGovernmentAnalyticsPage.jsx';

import { AgpSamplesPage } from './pages/shared/AgpSamplesPage.jsx';
import { AgpMyProfilePage } from './pages/shared/AgpMyProfilePage.jsx';
import { AgpPublicProfilePage } from './pages/shared/AgpPublicProfilePage.jsx';

const AgpOperationsPage = lazy(() => import('./pages/operations/AgpOperationsPage.jsx'));

function AgpCheckingScreen() {
  const { t } = useAgpTranslation();
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6">
      <div className="bg-surface-card border border-outline rounded-lg px-6 py-5 shadow-card text-center">
        <p className="font-headline text-title-lg text-primary">AgriProfit</p>
        <p className="font-body text-body-md text-on-surface-muted mt-1">
          {t("Verifying session...")}
        </p>
      </div>
    </div>
  );
}

function AgpGuestOnlyRoute({ children }) {
  const { authStatus, user } = useAgpAuth();
  if (authStatus === 'checking') {
    return <AgpCheckingScreen />;
  }
  if (authStatus === 'authenticated' && user) {
    return <Navigate to={agpRoleHomePath(user.role)} replace />;
  }
  return children;
}

function AgpRoleRoute({ allowedRoles, children }) {
  const { authStatus, user } = useAgpAuth();
  if (authStatus === 'checking') {
    return <AgpCheckingScreen />;
  }
  if (authStatus !== 'authenticated' || !user) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={agpRoleHomePath(user.role)} replace />;
  }
  return children;
}

function AgpRoleHomeRedirect() {
  const { authStatus, user } = useAgpAuth();
  if (authStatus === 'checking') {
    return <AgpCheckingScreen />;
  }
  if (authStatus !== 'authenticated' || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={agpRoleHomePath(user.role)} replace />;
}

export function AgpApp() {
  return (
    <AgpAuthProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/" element={<AgpRoleHomeRedirect />} />
          <Route
            path="/login"
            element={
              <AgpGuestOnlyRoute>
                <AgpAuthPage key="login" initialMode="login" />
              </AgpGuestOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <AgpGuestOnlyRoute>
                <AgpAuthPage key="register" initialMode="register" />
              </AgpGuestOnlyRoute>
            }
          />

          <Route path="/demo" element={<AgpGuestOnlyRoute><AgpAuthPage key="demo" initialMode="demo" /></AgpGuestOnlyRoute>} />
          <Route
            path="/app/operations"
            element={
              <AgpRoleRoute allowedRoles={['admin']}>
                <Suspense fallback={<AgpCheckingScreen />}>
                  <AgpOperationsPage />
                </Suspense>
              </AgpRoleRoute>
            }
          />

          <Route path="/app" element={<AgpRoleHomeRedirect />} />

          {/* Profiles */}
          <Route
            path="/app/profile"
            element={
              <AgpRoleRoute>
                <AgpMyProfilePage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/profiles/:id"
            element={
              <AgpRoleRoute>
                <AgpPublicProfilePage />
              </AgpRoleRoute>
            }
          />

          {/* Farmer */}
          <Route
            path="/app/farmer"
            element={
              <AgpRoleRoute allowedRoles={['farmer']}>
                <AgpFarmerDashboardPage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/farmer/listings"
            element={
              <AgpRoleRoute allowedRoles={['farmer']}>
                <AgpFarmerListingsPage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/farmer/orders"
            element={
              <AgpRoleRoute allowedRoles={['farmer']}>
                <AgpFarmerOrdersPage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/farmer/profit"
            element={
              <AgpRoleRoute allowedRoles={['farmer']}>
                <AgpFarmerProfitPage />
              </AgpRoleRoute>
            }
          />

          {/* Buyer Shared (Wholesaler & Government) */}
          <Route
            path="/app/wholesaler"
            element={
              <AgpRoleRoute allowedRoles={['wholesaler']}>
                <AgpWholesalerDashboardPage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/marketplace"
            element={
              <AgpRoleRoute allowedRoles={['wholesaler', 'government']}>
                <AgpMarketplacePage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/orders"
            element={
              <AgpRoleRoute allowedRoles={['wholesaler', 'government']}>
                <AgpBuyerOrdersPage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/samples"
            element={
              <AgpRoleRoute allowedRoles={['farmer', 'wholesaler', 'government']}>
                <AgpSamplesPage />
              </AgpRoleRoute>
            }
          />

          {/* Delivery Partner */}
          <Route
            path="/app/delivery"
            element={
              <AgpRoleRoute allowedRoles={['deliveryPartner']}>
                <AgpDeliveryDashboardPage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/delivery/jobs"
            element={
              <AgpRoleRoute allowedRoles={['deliveryPartner']}>
                <AgpDeliveryJobsPage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/delivery/my-jobs"
            element={
              <AgpRoleRoute allowedRoles={['deliveryPartner']}>
                <AgpDeliveryMyJobsPage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/delivery/earnings"
            element={
              <AgpRoleRoute allowedRoles={['deliveryPartner']}>
                <AgpDeliveryEarningsPage />
              </AgpRoleRoute>
            }
          />

          {/* Hub Manager */}
          <Route
            path="/app/hub"
            element={
              <AgpRoleRoute allowedRoles={['hubManager']}>
                <AgpHubDashboardPage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/hub/incoming"
            element={
              <AgpRoleRoute allowedRoles={['hubManager']}>
                <AgpHubIncomingPage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/hub/inventory"
            element={
              <AgpRoleRoute allowedRoles={['hubManager']}>
                <AgpHubInventoryPage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/hub/dispatch"
            element={
              <AgpRoleRoute allowedRoles={['hubManager']}>
                <AgpHubDispatchPage />
              </AgpRoleRoute>
            }
          />

          {/* Government */}
          <Route
            path="/app/government"
            element={
              <AgpRoleRoute allowedRoles={['government']}>
                <AgpGovernmentDashboardPage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/government/procurement"
            element={
              <AgpRoleRoute allowedRoles={['government']}>
                <AgpGovernmentProcurementPage />
              </AgpRoleRoute>
            }
          />
          <Route
            path="/app/government/analytics"
            element={
              <AgpRoleRoute allowedRoles={['government']}>
                <AgpGovernmentAnalyticsPage />
              </AgpRoleRoute>
            }
          />

          <Route path="*" element={<AgpRoleHomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </AgpAuthProvider>
  );
}

export default AgpApp;
