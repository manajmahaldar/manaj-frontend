import { Mail, Phone, MapPin } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import InfoPage from '../../components/layout/InfoPage';
import SEO from '../../components/common/SEO';

const PHONE = '7432879256';
const PHONE_2 = '9593013549';
const EMAIL = 'support@machbazar.com';

const WhatsAppIcon = () => (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
        <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.6.13-.13.3-.35.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.8h-.01a9.8 9.8 0 0 1-5-1.37l-.36-.21-3.72.98 1-3.63-.24-.37a9.82 9.82 0 0 1 15.25-12.1 9.75 9.75 0 0 1 2.87 6.94c0 5.42-4.41 9.83-9.83 9.83M20.4 3.6A11.8 11.8 0 0 0 12.05.13C5.5.13.17 5.46.17 12.01c0 2.1.55 4.14 1.59 5.94L.07 24.1l6.3-1.65a11.87 11.87 0 0 0 5.68 1.45h.01c6.55 0 11.88-5.33 11.88-11.88 0-3.17-1.24-6.16-3.48-8.4" />
    </svg>
);

/** Ways to reach the team: each row is one tap. */
const Contact = () => {
    const { t, formatDigit } = useLanguage();

    const rows = [
        { href: `tel:+91${PHONE}`, icon: <Phone size={22} strokeWidth={1.75} />, label: t.callUs || 'Call us', value: formatDigit(`+91 ${PHONE}`), note: t.officeHours, tone: 'text-primary' },
        { href: `tel:+91${PHONE_2}`, icon: <Phone size={22} strokeWidth={1.75} />, label: t.callUs || 'Call us', value: formatDigit(`+91 ${PHONE_2}`), tone: 'text-primary' },
        { href: `https://wa.me/91${PHONE}`, icon: <WhatsAppIcon />, label: 'WhatsApp', value: formatDigit(`+91 ${PHONE}`), tone: 'text-whatsapp', external: true },
        { href: `mailto:${EMAIL}`, icon: <Mail size={22} strokeWidth={1.75} />, label: t.emailUs || 'Email us', value: EMAIL, tone: 'text-primary' },
    ];

    return (
        <InfoPage title={t.contactUs || 'Contact us'} intro={t.contactDescMain}>
            <SEO title={t.contactUs || 'Contact'} />
            <ul className="divide-y divide-border border border-border rounded-xl overflow-hidden">
                {rows.map((r) => (
                    <li key={r.href}>
                        <a href={r.href} {...(r.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                            className="flex items-center gap-4 p-4 min-h-[72px] hover:bg-surface-1 transition-colors">
                            <span className={`w-11 h-11 rounded-full bg-surface-1 flex items-center justify-center shrink-0 ${r.tone}`}>{r.icon}</span>
                            <span className="min-w-0">
                                <span className="block text-sm text-text-tertiary">{r.label}</span>
                                <span className="block text-lg font-semibold text-text-primary truncate">{r.value}</span>
                                {r.note && <span className="block text-sm text-text-secondary">{r.note}</span>}
                            </span>
                        </a>
                    </li>
                ))}
            </ul>

            {t.kolkataAddress && (
                <div className="flex items-start gap-4 px-4">
                    <MapPin size={22} strokeWidth={1.75} className="text-text-tertiary shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm text-text-tertiary">{t.officeAddress || 'Office'}</p>
                        <p className="text-base text-text-primary">{t.kolkataAddress}</p>
                    </div>
                </div>
            )}
        </InfoPage>
    );
};

export default Contact;
