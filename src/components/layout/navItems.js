import { Home, Search, Plus, LayoutList, User } from 'lucide-react';

/** The five main places. Phones show them in the bottom bar, wider screens in the top bar. */
export const MAIN_NAV = [
    { key: 'navHome',    fallback: 'Home',     path: '/',                 icon: Home,       match: (p) => p === '/' },
    { key: 'navSearch',  fallback: 'Search',   path: '/listings',         icon: Search,     match: (p) => p.startsWith('/listings') },
    { key: 'navPost',    fallback: 'Post',     path: '/post/new',         icon: Plus,       match: (p) => p === '/post' || p === '/post/buy' || p === '/post/new', prominent: true },
    { key: 'navMyPosts', fallback: 'My posts', path: '/profile/listings', icon: LayoutList, match: (p) => p.startsWith('/profile/listings') || p.startsWith('/profile/posts') },
    { key: 'navProfile', fallback: 'Profile',  path: '/profile/settings', icon: User,       match: (p) => p.startsWith('/profile') && !/^\/profile\/(listings|posts)/.test(p) },
];

/** Pages inside DashboardLayout have a Menu line below the header, so the wave goes under that line instead. */
export const hasMenuLine = (path) => /^\/(profile|dashboard|learning|farming-ai|privacy-center|admin)(\/|$)/.test(path);

/** Full-screen flows (posting, a post's own contact bar, sign-in) and admin hide the bottom bar. */
export const hideBottomNav = (path) =>
    /^\/(post|product)(\/|$)/.test(path) || /^\/(login|onboarding|forgot-password|reset-password)(\/|$)/.test(path) || path.startsWith('/admin') || path.startsWith('/master-control-gate');
