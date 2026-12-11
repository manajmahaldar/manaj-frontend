/**
 * Returns the default dashboard path for a given user role.
 */
export const getDashboardPath = (role) => {
    switch (role) {
        case 'admin':
            return '/admin/dashboard';
        case 'farmer':
            return '/dashboard/farmer';
        case 'seller':
            return '/dashboard/seller';
        case 'trader':
            return '/dashboard/trader';
        case 'hatchery':
            return '/dashboard/hatchery';
        case 'user':
            return '/profile';
        default:
            return '/profile';
    }
};

/**
 * Role-based category permissions for listings
 */
export const ROLE_PERMISSIONS = {
    user: {
        allowedCategories: ['Fish', 'Spawn', 'Fingerling', 'Feed', 'Medicine', 'Equipment'],
        canCreatePosts: true,
        dashboardTitle: 'My Posts'
    },
    farmer: {
        allowedCategories: ['Fish', 'Spawn', 'Fingerling', 'Feed', 'Medicine', 'Equipment'],
        canCreatePosts: false,
        dashboardTitle: 'Farmer Dashboard'
    },
    seller: {
        allowedCategories: ['Fish', 'Spawn', 'Fingerling', 'Feed', 'Medicine', 'Equipment'],
        canCreatePosts: false,
        dashboardTitle: 'Seller Dashboard'
    },
    trader: {
        allowedCategories: ['Fish', 'Spawn', 'Fingerling', 'Feed', 'Medicine', 'Equipment'],
        canCreatePosts: true,
        dashboardTitle: 'Trader Dashboard'
    },
    hatchery: {
        allowedCategories: ['Fish', 'Spawn', 'Fingerling', 'Feed', 'Medicine', 'Equipment'],
        canCreatePosts: false,
        dashboardTitle: 'Hatchery Dashboard'
    },
    admin: {
        allowedCategories: ['Fish', 'Spawn', 'Fingerling', 'Feed', 'Medicine', 'Equipment'],
        canCreatePosts: true,
        dashboardTitle: 'Admin Dashboard'
    }
};

/**
 * Has the user finished onboarding (name, state, district)?
 * Uses the server's flag when present, otherwise checks the fields.
 */
export const isProfileComplete = (user) => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    if (typeof user.profileComplete === 'boolean') return user.profileComplete;
    return Boolean(user.name?.trim() && user.district && user.localDistrict);
};
