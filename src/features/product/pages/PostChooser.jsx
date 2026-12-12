import { Link, useNavigate } from 'react-router-dom';
import { X, PackageCheck, SearchCheck, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';

/**
 * First step of posting: sell stock, or ask for something you need.
 * Both are equally important in bulk trade (farmer to farmer).
 */
const PostChooser = () => {
    const { t } = useLanguage();
    const navigate = useNavigate();

    const options = [
        {
            to: '/post',
            icon: PackageCheck,
            tone: 'bg-primary-muted text-primary',
            title: t.chooseSellTitle || 'Sell stock',
            text: t.chooseSellText || 'I have fish, seed, feed or equipment to sell. Example: 2,000 kg Rohu.',
        },
        {
            to: '/post/buy',
            icon: SearchCheck,
            tone: 'bg-accent-muted text-accent',
            title: t.chooseBuyTitle || 'Post a buy request',
            text: t.chooseBuyText || 'I need something. Example: 10,000 small Rohu fingerlings.',
        },
    ];

    return (
        <div className="min-h-screen bg-surface-1">
            <div className="max-w-lg mx-auto px-5">
                <div className="flex items-center gap-2 h-16">
                    <button type="button" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
                        aria-label={t.close || 'Close'}
                        className="-ml-2 w-12 h-12 flex items-center justify-center rounded-full text-text-secondary hover:bg-white">
                        <X size={24} />
                    </button>
                </div>
                <h1 className="text-2xl font-bold text-text-primary">{t.chooseTitle || 'What do you want to post?'}</h1>
                <p className="mt-1 text-text-secondary">{t.chooseSub || 'It’s free. People call or WhatsApp you directly.'}</p>

                <div className="mt-6 space-y-3">
                    {options.map(({ to, icon: Icon, tone, title, text }) => (
                        <Link key={to} to={to} replace
                            className="flex items-center gap-4 bg-white rounded-2xl border border-border/80 p-4 hover:border-primary/40 hover:shadow-[0_6px_24px_-10px_rgba(11,60,73,0.25)] transition-all">
                            <span className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${tone}`}>
                                <Icon size={28} strokeWidth={1.75} />
                            </span>
                            <span className="flex-1 min-w-0">
                                <span className="block text-lg font-bold text-text-primary">{title}</span>
                                <span className="block text-sm text-text-secondary leading-snug">{text}</span>
                            </span>
                            <ChevronRight size={22} className="text-text-tertiary shrink-0" />
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default PostChooser;
