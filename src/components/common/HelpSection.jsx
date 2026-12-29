import { Link } from 'react-router-dom';
import { Phone, ChevronRight, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { WhatsAppIcon } from './ContactButtons';
import { infoLinks } from '../layout/infoLinks';
import { CALL_LINK, WHATSAPP_LINK } from '../../utils/contact';

/** Call and WhatsApp the MatsyaLink team, one tap each. */
export const HelpButtons = () => {
    const { t } = useLanguage();
    const button = 'flex-1 min-w-0 h-12 px-3 rounded-lg text-base font-semibold inline-flex items-center justify-center gap-2';
    return (
        <div className="flex gap-3">
            <a href={CALL_LINK} className={`${button} border border-primary text-primary hover:bg-primary-muted`}>
                <Phone size={20} strokeWidth={1.75} className="shrink-0" /> <span className="truncate">{t.callUs || 'Call us'}</span>
            </a>
            <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className={`${button} bg-whatsapp text-white hover:opacity-90`}>
                <WhatsAppIcon size={20} /> WhatsApp
            </a>
        </div>
    );
};

/** Help on the profile page: contact buttons, then the same links as the home page footer. */
const HelpSection = () => {
    const { t } = useLanguage();
    const { main, more } = infoLinks(t);
    const row = 'flex items-center justify-between gap-3 min-h-[48px] text-base font-medium text-text-primary';

    return (
        <section id="help" className="card p-5 md:p-8 space-y-4 scroll-mt-20">
            <div>
                <h2 className="text-xl font-bold text-text-primary">{t.helpTitle || 'Contact & help'}</h2>
                <p className="mt-1 text-sm text-text-secondary">{t.helpText || 'Need help? Call or WhatsApp us.'} {t.officeHours}</p>
            </div>
            <HelpButtons />
            <nav aria-label={t.helpTitle || 'Contact & help'} className="divide-y divide-border border-t border-border">
                {main.map((l) => (
                    <Link key={l.path} to={l.path} className={row}>
                        {l.label} <ChevronRight size={20} className="text-text-tertiary shrink-0" />
                    </Link>
                ))}
                <details className="group">
                    <summary className={`${row} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                        {t.footerMoreLegal || 'More policies'} <ChevronDown size={20} className="text-text-tertiary shrink-0 transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="pb-2 pl-3">
                        {more.map((l) => (
                            <Link key={l.path} to={l.path} className="flex items-center min-h-[44px] text-base text-text-secondary">{l.label}</Link>
                        ))}
                    </div>
                </details>
            </nav>
        </section>
    );
};

export default HelpSection;
