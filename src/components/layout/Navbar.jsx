import { Link, NavLink, useLocation } from 'react-router-dom';
import { useContext, useState, useEffect, useRef } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Languages, Check, Plus } from 'lucide-react';
import logoImg from '../../assets/logo/logo.png';
import { MAIN_NAV } from './navItems';

const LANGS = [
    { code: 'en', label: 'English' },
    { code: 'bn', label: 'বাংলা' },
    { code: 'hi', label: 'हिंदी' },
    { code: 'or', label: 'ଓଡ଼ିଆ' },
];

/** First letter of the user's name, for the small avatar circle. */
const initial = (name = '') => (name.trim()[0] || '').toUpperCase();

/**
 * Top bar. Phones: logo, language, login/avatar.
 * Wider screens: the same main links as the phone's bottom bar, plus Post.
 */
const Navbar = () => {
    const { user } = useContext(AuthContext);
    const { t, language, changeLanguage } = useLanguage();
    const location = useLocation();
    const [langOpen, setLangOpen] = useState(false);
    const langRef = useRef(null);

    useEffect(() => {
        if (!langOpen) return undefined;
        const close = (e) => { if (langRef.current && !langRef.current.contains(e.target)) setLangOpen(false); };
        const esc = (e) => e.key === 'Escape' && setLangOpen(false);
        document.addEventListener('mousedown', close);
        document.addEventListener('keydown', esc);
        return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
    }, [langOpen]);


    const links = MAIN_NAV.filter((item) => !item.prominent);

    return (
        <header className="bg-white border-b border-border sticky top-0 z-50">
            <div className="max-w-[1100px] mx-auto px-4 h-14 md:h-16 flex items-center gap-4">
                <Link to="/" className="flex items-center gap-2 shrink-0" aria-label="MatsyaLink home">
                    <img src={logoImg} alt="" width="32" height="32" className="h-8 w-8 object-contain" fetchpriority="high" />
                    <span className="text-base font-bold text-text-primary">MatsyaLink</span>
                </Link>

                {/* Main links — wider screens only; phones use the bottom bar */}
                <nav className="hidden md:flex items-center gap-1 ml-4" aria-label="Main">
                    {links.map(({ key, fallback, path, match }) => (
                        <NavLink
                            key={path}
                            to={path}
                            className={() => {
                                const active = match(location.pathname);
                                return `h-10 px-3 rounded-lg inline-flex items-center text-sm font-semibold transition-colors duration-150 ${
                                    active ? 'text-primary bg-primary-muted' : 'text-text-secondary hover:text-text-primary hover:bg-surface-1'
                                }`;
                            }}
                        >
                            {t[key] || fallback}
                        </NavLink>
                    ))}
                </nav>

                <div className="ml-auto flex items-center gap-2">
                    <Link to="/post/new" className="hidden md:inline-flex h-10 px-4 rounded-lg bg-primary text-white text-sm font-semibold items-center gap-1.5 hover:bg-primary-dark transition-colors">
                        <Plus size={18} strokeWidth={2} /> {t.navPost || 'Post'}
                    </Link>

                    <div className="relative" ref={langRef}>
                        <button
                            type="button"
                            onClick={() => setLangOpen((v) => !v)}
                            aria-haspopup="listbox"
                            aria-expanded={langOpen}
                            aria-label="Change Language"
                            className="h-10 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-text-secondary hover:bg-surface-1 transition-colors"
                        >
                            <Languages size={20} strokeWidth={1.75} />
                            <span className="text-sm font-semibold">{LANGS.find((l) => l.code === language)?.label}</span>
                        </button>
                        {langOpen && (
                            <ul role="listbox" aria-label="Language"
                                className="absolute right-0 top-full mt-2 w-44 bg-white rounded-xl border border-border shadow-lg py-1.5 z-50">
                                {LANGS.map((lang) => (
                                    <li key={lang.code}>
                                        <button
                                            type="button"
                                            role="option"
                                            aria-selected={language === lang.code}
                                            onClick={() => { changeLanguage(lang.code); setLangOpen(false); }}
                                            className={`w-full h-11 px-4 flex items-center justify-between text-base ${
                                                language === lang.code ? 'text-primary font-semibold' : 'text-text-primary hover:bg-surface-1'
                                            }`}
                                        >
                                            {lang.label}
                                            {language === lang.code && <Check size={18} strokeWidth={2} />}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {user ? (
                        <Link to="/profile/settings" aria-label={t.navProfile || 'Profile'}
                            className="w-10 h-10 rounded-full bg-primary-muted text-primary font-bold flex items-center justify-center">
                            {initial(user.name) || '•'}
                        </Link>
                    ) : (
                        <Link to="/login" className="h-10 px-4 rounded-lg border border-border-strong text-text-primary text-sm font-semibold inline-flex items-center hover:bg-surface-1 transition-colors">
                            {t.login || 'Login'}
                        </Link>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Navbar;
