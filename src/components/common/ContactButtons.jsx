import { useState, useEffect, useRef } from 'react';
import { Phone, Loader2 } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useLanguage } from '../../context/LanguageContext';
import useAuth from '../../features/auth/hooks/useAuth';
import api from '../../utils/api';
import { postPath } from '../../utils/postOptions';

export const WhatsAppIcon = ({ size = 20 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Zm-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.43 9.88-9.88 9.88Zm8.41-18.3A11.81 11.81 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.94L.06 24l6.31-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.49-8.41Z" />
    </svg>
);

const isTouch = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

/**
 * WhatsApp + Call for a post. The phone number is fetched only when tapped
 * (signed-in users; the tap is counted for the admin dashboard). Signed-out
 * users are sent to login and brought back to the post, where the action
 * finishes by itself (see autoAction).
 *
 * @param {'sell'|'buy'} kind
 * @param {string} id      post id
 * @param {string} title   item name, used in the WhatsApp message
 * @param {'call'|'whatsapp'} [autoAction]  run once on mount (after login)
 */
const ContactButtons = ({ kind, id, title, size = 'md', autoAction, onAutoDone }) => {
    const { t } = useLanguage();
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [busy, setBusy] = useState('');
    const autoRan = useRef(false);

    const contact = async (type) => {
        if (!user) {
            navigate('/login', {
                state: { from: { pathname: postPath(kind, id), search: `?contact=${type}` } }
            });
            return;
        }

        // Open the WhatsApp tab now, while we still have the tap (desktop pop-up blockers)
        const waWindow = type === 'whatsapp' && !isTouch() ? window.open('', '_blank') : null;
        setBusy(type);
        try {
            const { data } = await api.post('/contact-clicks/reveal', { kind, id, type });
            if (type === 'call') {
                window.location.href = `tel:+91${data.phone}`;
            } else {
                const link = `${window.location.origin}${postPath(kind, id)}`;
                const text = `${t.waMessage || 'Hi, I saw your post on MatsyaLink:'} ${title}\n${link}`;
                const url = `https://wa.me/${data.whatsapp}?text=${encodeURIComponent(text)}`;
                if (waWindow) waWindow.location.href = url;
                else window.location.href = url;
            }
        } catch (err) {
            if (waWindow) waWindow.close();
            toast.error(err.response?.data?.msg || t.contactFailed || 'Could not get the number. Please try again.');
        } finally {
            setBusy('');
        }
    };

    useEffect(() => {
        if (autoAction && user && !autoRan.current) {
            autoRan.current = true;
            contact(autoAction);
            onAutoDone?.();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [autoAction, user, location.key]);

    const h = size === 'lg' ? 'h-14 text-lg' : 'h-12 text-base';
    const stop = (fn) => (e) => { e.preventDefault(); e.stopPropagation(); fn(); };

    // Compact pair for cards in a grid: icons only on phones (the words don't fit), with names on wider screens
    if (size === 'sm') {
        return (
            <div className="grid grid-cols-2 gap-2 w-full">
                <button
                    type="button"
                    onClick={stop(() => contact('whatsapp'))}
                    disabled={!!busy}
                    aria-label={t.contactWhatsApp || 'WhatsApp'}
                    className="min-w-0 h-11 md:h-10 rounded-lg bg-whatsapp-dark hover:bg-whatsapp text-white text-sm font-semibold flex items-center justify-center gap-1 px-1 transition-colors disabled:opacity-70"
                >
                    {busy === 'whatsapp' ? <Loader2 size={20} className="animate-spin" /> : <WhatsAppIcon size={20} />}
                    <span className="hidden md:inline truncate">{t.contactWhatsApp || 'WhatsApp'}</span>
                </button>
                <button
                    type="button"
                    onClick={stop(() => contact('call'))}
                    disabled={!!busy}
                    aria-label={t.contactCall || 'Call'}
                    className="min-w-0 h-11 md:h-10 rounded-lg border border-primary text-primary bg-white hover:bg-primary-muted text-sm font-semibold flex items-center justify-center gap-1 px-1 transition-colors disabled:opacity-70"
                >
                    {busy === 'call' ? <Loader2 size={20} className="animate-spin" /> : <Phone size={19} />}
                    <span className="hidden md:inline truncate">{t.contactCall || 'Call'}</span>
                </button>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-2 gap-2 w-full">
            <button
                type="button"
                onClick={stop(() => contact('whatsapp'))}
                disabled={!!busy}
                className={`${h} rounded-lg bg-whatsapp hover:bg-whatsapp-dark text-white font-semibold flex items-center justify-center gap-2 px-2 min-w-0 transition-colors disabled:opacity-70`}
            >
                {busy === 'whatsapp' ? <Loader2 size={20} className="animate-spin" /> : <WhatsAppIcon />}
                <span className="truncate">{t.contactWhatsApp || 'WhatsApp'}</span>
            </button>
            <button
                type="button"
                onClick={stop(() => contact('call'))}
                disabled={!!busy}
                className={`${h} rounded-lg border border-primary text-primary bg-white hover:bg-primary-muted font-semibold flex items-center justify-center gap-2 px-2 min-w-0 transition-colors disabled:opacity-70`}
            >
                {busy === 'call' ? <Loader2 size={20} className="animate-spin" /> : <Phone size={20} />}
                <span className="truncate">{t.contactCall || 'Call'}</span>
            </button>
        </div>
    );
};

export default ContactButtons;
