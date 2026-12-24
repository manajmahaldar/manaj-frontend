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
            <div className="flex items-stretch h-[66px]">
                {MAIN_NAV.map(({ key, fallback, path, icon: Icon, match, prominent }) => {
                    const label = t[key] || fallback;
                    const active = match(pathname);
                    if (prominent) {
                        return (
                            <Link key={path} to={path} aria-label={label}
                                className="flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5">
                                <span className="w-[50px] h-8 rounded-lg bg-primary text-white flex items-center justify-center">
                                    <Icon size={24} strokeWidth={2} />
                                </span>
                                <span className="text-xs font-semibold text-primary">{label}</span>
                            </Link>
                        );
                    }
                    return (
                        <Link key={path} to={path} aria-current={active ? 'page' : undefined}
                            className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 transition-colors ${
                                active ? 'text-primary' : 'text-text-secondary'
                            }`}>
                            <span className="h-8 flex items-center"><Icon size={24} strokeWidth={active ? 2.2 : 1.8} /></span>
                            <span className={`text-xs truncate max-w-full tracking-tight ${active ? 'font-semibold' : 'font-medium'}`}>{label}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
};

export default MobileBottomNav;
