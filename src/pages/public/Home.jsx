import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, Bot } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { useLanguage } from '../../context/LanguageContext';
import { AuthContext } from '../../context/AuthContext';
import FarmingAIAssistantModal from '../../components/ai/FarmingAIAssistantModal';
import PostFeed from '../../features/product/components/PostFeed';
import { CATEGORIES, formatNumber } from '../../utils/postOptions';

/**
 * Home: search, place, the 5 categories with live counts, and the latest
 * posts (for sale / want to buy). The first screen needs one API call.
 */
const Home = () => {
    const { t, language } = useLanguage();
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [view, setView] = useState('sell');
    const [counts, setCounts] = useState(null);
    const [query, setQuery] = useState('');
    const [isFarmingAIOpen, setIsFarmingAIOpen] = useState(false);

    const place = user?.localDistrict || user?.district;
    const viewParam = view === 'buy' ? '&view=buy' : '';

    const submitSearch = (e) => {
        e.preventDefault();
        const q = query.trim();
        navigate(q ? `/listings?search=${encodeURIComponent(q)}${viewParam}` : `/listings${viewParam ? `?${viewParam.slice(1)}` : ''}`);
    };

    return (
        <div className="bg-surface-1 min-h-screen pb-24">
            <SEO
                title={t.heroTitle}
                description="Buy and sell fish, fish seed, feed, medicine and equipment directly with farmers and traders. No middlemen."
            />

            <div className="max-w-5xl mx-auto px-4 pt-4 space-y-5">
                {/* Search + place */}
                <div className="space-y-2">
                    <form onSubmit={submitSearch} role="search" className="relative">
                        <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={t.homeSearch || 'Search fish, seed, feed…'}
                            aria-label={t.homeSearch || 'Search'}
                            className="w-full h-14 rounded-2xl border border-surface-3 bg-white pl-12 pr-4 text-base outline-none focus-visible:!outline-none focus:border-secondary-dark focus:ring-2 focus:ring-secondary/20"
                        />
                    </form>
                    <Link
                        to={user ? '/profile/settings' : '/login'}
                        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-white border border-surface-2 text-sm font-medium text-text-secondary"
                    >
                        <MapPin size={16} className="text-secondary-dark" />
                        {place ? (t.districts?.[place] || place) : (t.homeAllAreas || 'All areas')}
                    </Link>
                </div>

                {/* Categories */}
                <div className="grid grid-cols-5 gap-2">
                    {CATEGORIES.map(({ id, icon: Icon, label, key }) => (
                        <Link
                            key={id}
                            to={`/listings?category=${id}${viewParam}`}
                            className="bg-white rounded-2xl border border-surface-2 py-3 px-1 flex flex-col items-center gap-1.5 text-center hover:border-secondary transition-colors"
                        >
                            <span className="w-11 h-11 rounded-full bg-secondary-muted text-secondary-dark flex items-center justify-center">
                                <Icon size={22} strokeWidth={1.75} />
                            </span>
                            <span className="text-xs font-semibold text-text-primary leading-tight">{t[key] || label}</span>
                            <span className="text-2xs text-text-tertiary h-3.5">
                                {counts ? formatNumber(counts[id] || 0, language) : ''}
                            </span>
                        </Link>
                    ))}
                </div>

                {/* Latest posts */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                        <h2 className="text-lg font-bold text-text-primary">{t.homeLatest || 'Latest posts'}</h2>
                        <div className="flex p-1 rounded-xl bg-white border border-surface-2" role="tablist">
                            {[['sell', t.homeForSale || 'For sale'], ['buy', t.homeWantToBuy || 'Want to buy']].map(([v, label]) => (
                                <button
                                    key={v}
                                    type="button"
                                    role="tab"
                                    aria-selected={view === v}
                                    onClick={() => { setView(v); setCounts(null); }}
                                    className={`h-9 px-3 rounded-lg text-sm font-semibold transition-colors ${
                                        view === v ? 'bg-secondary-dark text-white' : 'text-text-secondary'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                    <PostFeed
                        filters={{ view }}
                        withCounts
                        onCounts={setCounts}
                        emptyAction={
                            <Link to={view === 'buy' ? '/post/buy' : '/post'}
                                className="h-11 px-6 rounded-xl bg-secondary-dark text-white font-semibold inline-flex items-center">
                                {view === 'buy' ? (t.postBuyTitle || 'I want to buy') : (t.postSellTitle || 'Sell something')}
                            </Link>
                        }
                    />
                </section>
            </div>

            {/* Farming AI assistant (unchanged feature) */}
            <button
                onClick={() => setIsFarmingAIOpen(true)}
                type="button"
                className="fixed bottom-20 right-4 sm:bottom-8 sm:right-8 z-40 w-14 h-14 bg-secondary-dark text-white rounded-full shadow-lg flex items-center justify-center active:scale-95 transition-transform"
                title="Ask Farming AI"
                aria-label="Ask Farming AI"
            >
                <Bot size={26} />
            </button>
            <FarmingAIAssistantModal isOpen={isFarmingAIOpen} onClose={() => setIsFarmingAIOpen(false)} />
        </div>
    );
};

export default Home;
