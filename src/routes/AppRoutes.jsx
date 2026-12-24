import { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, RoleRoute } from '../features/auth/components';

import lazy from '../utils/lazyPage';
import CookieConsentBanner from '../components/common/CookieConsentBanner';
import RouteSEO from '../components/common/RouteSEO';
import { PageLoaderSkeleton as PageLoader } from '../components/common/Skeletons';

// Lazy-load all pages
const Home             = lazy(() => import('../pages/public/Home'));
const Login            = lazy(() => import('../features/auth/pages/Login'));
const Onboarding       = lazy(() => import('../features/auth/pages/Onboarding'));
const PasswordLogin    = lazy(() => import('../features/auth/pages/PasswordLogin'));
const PostForm         = lazy(() => import('../features/product/pages/PostForm'));
const PostChooser      = lazy(() => import('../features/product/pages/PostChooser'));
const ForgotPassword   = lazy(() => import('../features/auth/pages/ForgotPassword'));
const ResetPassword    = lazy(() => import('../features/auth/pages/ResetPassword'));
const PendingApproval  = lazy(() => import('../pages/user/PendingApproval'));
const Listings         = lazy(() => import('../features/product/pages/Listings'));
const ProductDetails   = lazy(() => import('../features/product/pages/ProductDetails'));

const About            = lazy(() => import('../pages/public/About'));
const Contact          = lazy(() => import('../pages/public/Contact'));
const PrivacyPolicy    = lazy(() => import('../pages/public/PrivacyPolicy'));
const UserProfile      = lazy(() => import('../pages/public/UserProfile'));
const Terms            = lazy(() => import('../pages/public/Terms'));
const Profile          = lazy(() => import('../pages/user/Profile'));
const Verification     = lazy(() => import('../pages/user/Verification'));
const AdminLogin       = lazy(() => import('../pages/admin/AdminLogin'));
const AdminDashboard   = lazy(() => import('../pages/admin/Dashboard'));
const DashboardLayout  = lazy(() => import('../components/layout/DashboardLayout'));
const RoleDashboard    = lazy(() => import('../pages/dashboards/RoleDashboard'));
const CookiePolicy        = lazy(() => import('../pages/legal/CookiePolicy'));
const GrievanceRedressal  = lazy(() => import('../pages/legal/GrievanceRedressal'));
const PrivacyCenter       = lazy(() => import('../pages/user/PrivacyCenter'));
const LearningHub         = lazy(() => import('../features/learning/pages/LearningHub'));
const FarmingAIAssistant   = lazy(() => import('../features/farmingAI/pages/FarmingAIAssistant'));
const NotFound            = lazy(() => import('../pages/public/NotFound'));
const legal = (name) => lazy(() => import('../pages/legal/OtherLegalPages').then((m) => ({ default: m[name] })));
const DataDeletionPolicy  = legal('DataDeletionPolicy');
const RefundPolicy        = legal('RefundPolicy');
const ShippingPolicy      = legal('ShippingPolicy');
const CommunityGuidelines = legal('CommunityGuidelines');
const SecurityNotice      = legal('SecurityNotice');

const AppRoutes = () => {
  return (
    <>
      <RouteSEO />
      <CookieConsentBanner />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/"                    element={<Home />} />
          <Route path="/login"               element={<Login />} />
          <Route path="/login/password"      element={<PasswordLogin />} />
          <Route path="/register"            element={<Navigate to="/login" replace />} />
          <Route path="/onboarding"          element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
          <Route path="/post/new"            element={<ProtectedRoute><PostChooser /></ProtectedRoute>} />
          <Route path="/post"                element={<ProtectedRoute><PostForm key="sell" kind="sell" /></ProtectedRoute>} />
          <Route path="/post/buy"            element={<ProtectedRoute><PostForm key="buy" kind="buy" /></ProtectedRoute>} />
          <Route path="/post/:id/edit"       element={<ProtectedRoute><PostForm key="sell-edit" kind="sell" /></ProtectedRoute>} />
          <Route path="/post/buy/:id/edit"   element={<ProtectedRoute><PostForm key="buy-edit" kind="buy" /></ProtectedRoute>} />
          <Route path="/pending-approval"    element={<PendingApproval />} />
          <Route path="/forgot-password"     element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/listings"            element={<Listings />} />
          <Route path="/posts"               element={<Navigate to="/listings?view=buy" replace />} />
          <Route path="/product/:type/:id"   element={<ProductDetails />} />

          <Route path="/user/:id"            element={<UserProfile />} />

          <Route path="/about"               element={<About />} />
          <Route path="/contact"             element={<Contact />} />
          <Route path="/privacy-policy"      element={<PrivacyPolicy />} />
          <Route path="/terms"               element={<Terms />} />
          <Route path="/cookie-policy"       element={<CookiePolicy />} />
          <Route path="/grievance"           element={<GrievanceRedressal />} />
          <Route path="/data-deletion-policy" element={<DataDeletionPolicy />} />
          <Route path="/refund-policy"        element={<RefundPolicy />} />
          <Route path="/shipping-policy"     element={<ShippingPolicy />} />
          <Route path="/community-guidelines" element={<CommunityGuidelines />} />
          <Route path="/security-notice"     element={<SecurityNotice />} />

          <Route path="/privacy-center" element={
            <ProtectedRoute>
              <DashboardLayout><PrivacyCenter /></DashboardLayout>
            </ProtectedRoute>
          } />

        {/* General Profile (Dashboard Overview) */}
        <Route path="/profile/*" element={
          <ProtectedRoute>
            <DashboardLayout><Profile /></DashboardLayout>
          </ProtectedRoute>
        } />

        <Route path="/learning/*" element={
          <ProtectedRoute>
            <DashboardLayout><LearningHub /></DashboardLayout>
          </ProtectedRoute>
        } />

        <Route path="/farming-ai/*" element={
          <ProtectedRoute>
            <DashboardLayout><FarmingAIAssistant /></DashboardLayout>
          </ProtectedRoute>
        } />

        {/* Role-specific Dashboards */}
        <Route path="/dashboard/farmer" element={
          <RoleRoute allowedRoles={['farmer']}>
            <DashboardLayout><RoleDashboard allowedRole="farmer" /></DashboardLayout>
          </RoleRoute>
        } />
        <Route path="/dashboard/seller" element={
          <RoleRoute allowedRoles={['seller']}>
            <DashboardLayout><RoleDashboard allowedRole="seller" /></DashboardLayout>
          </RoleRoute>
        } />
        <Route path="/dashboard/trader" element={
          <RoleRoute allowedRoles={['trader']}>
            <DashboardLayout><RoleDashboard allowedRole="trader" /></DashboardLayout>
          </RoleRoute>
        } />
        <Route path="/dashboard/hatchery" element={
          <RoleRoute allowedRoles={['hatchery']}>
            <DashboardLayout><RoleDashboard allowedRole="hatchery" /></DashboardLayout>
          </RoleRoute>
        } />

        <Route path="/verification" element={
          <ProtectedRoute requireVerification={false}><Verification /></ProtectedRoute>
        } />

        <Route path="/master-control-gate" element={<AdminLogin />} />

        {/* Convenience redirects for /admin */}
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/login" element={<Navigate to="/master-control-gate" replace />} />

        <Route path="/admin/dashboard/*" element={
          <ProtectedRoute requireAdmin={true}>
            <DashboardLayout><AdminDashboard /></DashboardLayout>
          </ProtectedRoute>
        } />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
    </>
  );
};

export default AppRoutes;
