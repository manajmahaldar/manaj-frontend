import { useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../../../context/AuthContext';
import { isProfileComplete } from '../../../utils/roleUtils';

const ProtectedRoute = ({ children, requireAdmin = false, requireVerification = true }) => {
    const { user, loading } = useContext(AuthContext);
    const location = useLocation();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!user) {
        // Redirect to admin login if trying to access an admin route, otherwise general login
        const isAdminRoute = location.pathname.startsWith('/admin');
        const redirectPath = isAdminRoute ? '/master-control-gate' : '/login';
        return <Navigate to={redirectPath} state={{ from: location }} replace />;
    }

    if (requireAdmin && user.role !== 'admin') {
        // Redirect to home if admin is required but user is not admin
        return <Navigate to="/" replace />;
    }

    // New phone users add their name and location before anything else
    if (!isProfileComplete(user) && location.pathname !== '/onboarding') {
        return <Navigate to="/onboarding" state={{ from: location }} replace />;
    }

    // If user account is pending approval and trying to access a protected dashboard route, redirect to /pending-approval
    if (user.role !== 'admin' && user.accountStatus === 'pending') {
        return <Navigate to="/pending-approval" replace />;
    }

    return children;
};

export default ProtectedRoute;
