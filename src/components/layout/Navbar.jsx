import { Link, NavLink, useLocation } from 'react-router-dom';
import { useContext, useState, useEffect, useRef } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Languages, Check, Plus } from 'lucide-react';
import logoImg from '../../assets/logo/logo-mark.webp';
import wordImg from '../../assets/logo/logo-word.webp';
import { cdnImage } from '../../utils/postOptions';
import WaterWave from './WaterWave';
import { MAIN_NAV, hasMenuLine } from './navItems';

const LANGS = [
    { code: 'en', label: 'English', short: 'EN' },
    { code: 'bn', label: 'বাংলা', short: 'বাং' },
    { code: 'hi', label: 'हिंदी', short: 'हिं' },
    { code: 'or', label: 'ଓଡ଼ିଆ', short: 'ଓଡ଼ି' },
];

/** First letter of the user's name, for the small avatar circle. */
const initial = (name = '') => (name.trim()[0] || '').toUpperCase();

/** The user's photo when they added one, otherwise the first letter of their name. */
const Avatar = ({ user }) => {
    const [failedSrc, setFailedSrc] = useState('');
    const src = user.profilePicture;
    if (src && src !== failedSrc) {
        return <img src={cdnImage(src, 96)} alt="" width="40" height="40" onError={() => setFailedSrc(src)} className="w-10 h-10 rounded-full object-cover bg-surface-2" />;
    }
    return (
        <span className="w-10 h-10 rounded-full bg-primary text-white text-lg font-bold flex items-center justify-center">
            {initial(user.name) || '•'}
        </span>
    );
};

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


    const activeLang = LANGS.find((l) => l.code === language);
    const menuLine = hasMenuLine(location.pathname) && user;
    const links = MAIN_NAV.filter((item) => !item.prominent);

    return (
        <header className={`sticky top-0 z-50 md:border-b md:border-border ${menuLine ? 'border-b border-border' : ''}`}>
            <div className="bg-white">
            <div className="max-w-[1100px] mx-auto px-4 h-[60px] md:h-16 flex items-center gap-1 lg:gap-4">
                <Link to="/" className="flex items-center gap-1.5 shrink-0" aria-label="MatsyaLink home">
                    <img src={logoImg} alt="" width="55" height="44" className="h-10 min-[380px]:h-11 w-auto" fetchpriority="high" />
                    <img src={wordImg} alt="" width="128" height="26" className="h-6 min-[380px]:h-[26px] w-auto" fetchpriority="high" />
                </Link>

                {/* Main links — wider screens only; phones use the bottom bar */}
                <nav className="hidden md:flex items-center gap-1 ml-2 lg:ml-4" aria-label="Main">
                    {links.map(({ key, fallback, path, match }) => (
                        <NavLink
                            key={path}
                            to={path}
                            className={() => {
                                const active = match(location.pathname);
                                return `h-10 px-2.5 lg:px-3 rounded-lg inline-flex items-center whitespace-nowrap text-sm font-semibold transition-colors duration-150 ${
                                    active ? 'text-primary bg-primary-muted' : 'text-text-secondary hover:text-text-primary hover:bg-surface-1'
                                }`;
                            }}
                        >
                            {t[key] || fallback}
                        </NavLink>
                    ))}
                </nav>

                <div className="ml-auto flex items-center gap-1 md:gap-2">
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
                            className="h-11 px-2 md:px-2.5 rounded-lg inline-flex items-center gap-1.5 text-text-secondary hover:bg-surface-1 transition-colors"
                        >
                            <Languages size={20} strokeWidth={1.75} className="max-[349px]:hidden" />
                            <span className="md:hidden text-base font-semibold">{activeLang?.short}</span>
                            <span className="hidden md:inline text-sm font-semibold">{activeLang?.label}</span>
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
                            className="w-11 h-11 -mr-0.5 rounded-full flex items-center justify-center">
                            <Avatar user={user} />
                        </Link>
                    ) : (
                        <Link to="/login" className="h-10 px-4 rounded-lg bg-primary text-white text-base md:text-sm font-semibold inline-flex items-center hover:bg-primary-dark transition-colors">
                            {t.login || 'Login'}
                        </Link>
                    )}
                </div>
            </div>
            </div>
            {!menuLine && <WaterWave />}
        </header>
    );
};

export default Navbar;
