import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { MAIN_NAV, hideBottomNav } from './navItems';

/** Phone bottom bar: Home, Search, Post (centre), My posts, Profile. */
const MobileBottomNav = () => {
    const { pathname } = useLocation();
    const { t } = useLanguage();

    if (hideBottomNav(pathname)) return null;

    return (
        <nav aria-label="Main" className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-border pb-safe">
            <div className="flex items-stretch h-16">
                {MAIN_NAV.map(({ key, fallback, path, icon: Icon, match, prominent }) => {
                    const label = t[key] || fallback;
                    const active = match(pathname);
                    if (prominent) {
                        return (
                            <Link key={path} to={path} aria-label={label}
                                className="flex-1 flex flex-col items-center justify-center gap-1">
                                <span className="w-12 h-9 rounded-xl bg-primary text-white flex items-center justify-center">
                                    <Icon size={24} strokeWidth={2} />
                                </span>
                                <span className="text-xs font-semibold text-primary leading-none">{label}</span>
                            </Link>
                        );
                    }
                    return (
                        <Link key={path} to={path} aria-current={active ? 'page' : undefined}
                            className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-1 transition-colors ${
                                active ? 'text-primary' : 'text-text-tertiary'
                            }`}>
                            <Icon size={22} strokeWidth={active ? 2 : 1.75} />
                            <span className={`text-xs leading-none truncate max-w-full px-1 ${active ? 'font-semibold' : 'font-medium'}`}>{label}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
};

export default MobileBottomNav;
