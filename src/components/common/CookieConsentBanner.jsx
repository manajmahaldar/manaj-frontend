import React, { useState, useEffect } from 'react';
import { Cookie, X, Check } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';

const CookieConsentBanner = () => {
    const [isVisible, setIsVisible] = useState(false);
    // Post pages have a sticky contact bar instead of the bottom nav: sit above it
    const aboveContactBar = /^\/product\//.test(useLocation().pathname);

    const { t } = useLanguage();

    useEffect(() => {
        const consent = localStorage.getItem('matsyalink_cookie_consent');
        if (!consent) {
            setIsVisible(true);
        }
    }, []);

    const handleAcceptAll = () => {
        localStorage.setItem('matsyalink_cookie_consent', 'accepted');
        localStorage.setItem('matsyalink_cookie_preferences', JSON.stringify({
            essential: true, analytics: true, functional: true, marketing: false
        }));
        setIsVisible(false);
    };

    const handleRejectNonEssential = () => {
        localStorage.setItem('matsyalink_cookie_consent', 'rejected_optional');
        localStorage.setItem('matsyalink_cookie_preferences', JSON.stringify({
            essential: true, analytics: false, functional: false, marketing: false
        }));
        setIsVisible(false);
    };

    if (!isVisible) return null;

    return (
        <div
            role="dialog"
            aria-label={t.cookiePolicy?.bannerTitle || 'Cookies'}
            className={`fixed z-50 left-3 right-3 ${aboveContactBar ? 'bottom-[100px]' : 'bottom-[76px]'} md:left-auto md:right-6 md:bottom-6 md:w-[400px]`}
        >
            <div className="relative bg-white rounded-xl border border-border shadow-lg p-4 space-y-3">
                <button
                    onClick={() => setIsVisible(false)}
                    className="absolute top-2 right-2 w-10 h-10 rounded-full flex items-center justify-center text-text-tertiary hover:bg-surface-1"
                    aria-label="Close"
                >
                    <X size={18} strokeWidth={1.75} />
                </button>
                <div className="flex items-start gap-3 pr-8">
                    <Cookie size={22} strokeWidth={1.75} className="text-primary shrink-0 mt-0.5" />
                    <p className="text-sm text-text-secondary">
                        {t.cookiePolicy?.bannerDescStart || 'We use essential cookies to maintain secure sessions.'}{' '}
                        <Link to="/cookie-policy" className="text-primary underline font-semibold">{t.cookiePolicy?.title || 'Cookie Policy'}</Link>
                    </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={handleRejectNonEssential}
                        className="h-11 px-3 rounded-lg border border-border-strong text-text-primary font-semibold text-sm hover:bg-surface-1 truncate"
                    >
                        {t.cookiePolicy?.essentialOnly || 'Essential Only'}
                    </button>
                    <button
                        onClick={handleAcceptAll}
                        className="h-11 px-3 rounded-lg bg-primary text-white font-semibold text-sm hover:bg-primary-dark truncate"
                    >
                        {t.cookiePolicy?.acceptAll || 'Accept All'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CookieConsentBanner;
