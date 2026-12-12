import { memo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { hideBottomNav } from './navItems';

/** Minimal footer: one line about us, the main info links, the legal links, and ©. */
const Footer = () => {
    const { t, formatDigit } = useLanguage();
    const { pathname } = useLocation();

    // Full-screen flows and dashboards have their own layout
    if (/^\/(post|product)(\/|$)/.test(pathname) || /^\/(profile|learning|farming-ai|dashboard|admin|privacy-center)/.test(pathname)) return null;

    const main = [
        { label: t.about || 'About', path: '/about' },
        { label: t.contact || 'Contact', path: '/contact' },
        { label: t.privacyPolicy || 'Privacy', path: '/privacy-policy' },
        { label: t.terms || 'Terms', path: '/terms' },
        { label: t.grievanceOfficer || (t.grievance && t.grievance.title) || 'Grievance', path: '/grievance' },
    ];
    const more = [
        { label: (t.cookiePolicy && t.cookiePolicy.title) || t.cookies || 'Cookies', path: '/cookie-policy' },
        { label: t.dataDeletionPolicy || t.dataDeletionTitle || 'Data deletion', path: '/data-deletion-policy' },
        { label: t.refundPolicy || t.refundPolicyTitle || 'Refunds', path: '/refund-policy' },
        { label: t.shippingPolicy || t.shippingPolicyTitle || 'Shipping', path: '/shipping-policy' },
        { label: t.communityGuidelines || t.communityGuidelinesTitle || 'Community guidelines', path: '/community-guidelines' },
        { label: t.securityNotice || t.securityNoticeTitle || 'Security', path: '/security-notice' },
    ];

    return (
        <footer className={`bg-white border-t border-border ${hideBottomNav(pathname) ? '' : 'pb-20 md:pb-0'}`}>
            <div className="max-w-[1100px] mx-auto px-4 py-8 space-y-5">
                <div>
                    <p className="text-base font-bold text-text-primary">MatsyaLink</p>
                    <p className="mt-1 text-sm text-text-secondary">{t.footerTagline || 'Buy and sell fish directly. No middlemen.'}</p>
                </div>
                <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
                    {main.map((l) => (
                        <Link key={l.path} to={l.path} className="text-sm font-medium text-text-secondary hover:text-text-primary py-1">{l.label}</Link>
                    ))}
                </nav>
                <details className="group">
                    <summary className="text-sm text-text-tertiary cursor-pointer list-none py-1 hover:text-text-secondary">
                        {t.footerMoreLegal || 'More policies'}
                    </summary>
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                        {more.map((l) => (
                            <Link key={l.path} to={l.path} className="text-sm text-text-tertiary hover:text-text-secondary py-1">{l.label}</Link>
                        ))}
                    </div>
                </details>
                <p className="text-xs text-text-tertiary">© {formatDigit(new Date().getFullYear())} MatsyaLink</p>
            </div>
        </footer>
    );
};

export default memo(Footer);
