import { useState, useContext, lazy, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, Bot } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { useLanguage } from '../../context/LanguageContext';
import { AuthContext } from '../../context/AuthContext';
import { Button } from '../../components/ui';

// The AI assistant loads only when opened
const FarmingAIAssistantModal = lazy(() => import('../../components/ai/FarmingAIAssistantModal'));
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
        <div className="bg-surface-1 min-h-screen pb-24 md:pb-12">
            <SEO
                title={t.heroTitle}
                description="Buy and sell fish, fish seed, feed, medicine and equipment directly with farmers and traders. No middlemen."
            />

            <div className="max-w-[1100px] mx-auto px-4 pt-4 md:pt-8 space-y-6">
                {/* Search + place */}
                <div className="space-y-2 md:max-w-2xl">
                    <form onSubmit={submitSearch} role="search" className="relative">
                        <Search size={20} strokeWidth={1.75} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={t.homeSearch || 'Search fish, seed, feed…'}
                            aria-label={t.homeSearch || 'Search'}
                            className="w-full h-14 rounded-xl border border-border-strong bg-white pl-12 pr-4 text-base outline-none focus-visible:!outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                        />
                    </form>
                    <Link
                        to={user ? '/profile/settings' : '/login'}
                        className="inline-flex items-center gap-1.5 h-10 px-3 rounded-full bg-white border border-border text-sm font-medium text-text-secondary hover:border-border-strong"
                    >
                        <MapPin size={16} strokeWidth={1.75} className="text-primary" />
                        {place ? (t.districts?.[place] || place) : (t.homeAllAreas || 'All areas')}
                    </Link>
                </div>

                {/* Categories */}
                <nav aria-label="Categories" className="grid grid-cols-5 gap-2 md:gap-3">
                    {CATEGORIES.map(({ id, icon: Icon, label, key }) => (
                        <Link
                            key={id}
                            to={`/listings?category=${id}${viewParam}`}
                            className="bg-white rounded-xl border border-border py-3 md:py-5 px-1 flex flex-col items-center gap-1.5 text-center hover:border-border-strong transition-colors"
                        >
                            <span className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-primary-muted text-primary flex items-center justify-center">
                                <Icon size={22} strokeWidth={1.75} />
                            </span>
                            <span className="text-xs md:text-sm font-semibold text-text-primary leading-tight">{t[key] || label}</span>
                            <span className="text-xs text-text-tertiary h-4">
                                {counts ? formatNumber(counts[id] || 0, language) : ''}
                            </span>
                        </Link>
                    ))}
                </nav>

                {/* Latest posts */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                        <h2 className="text-xl font-bold text-text-primary">{t.homeLatest || 'Latest posts'}</h2>
                        <div className="flex p-1 rounded-lg bg-white border border-border" role="tablist">
                            {[['sell', t.homeForSale || 'For sale'], ['buy', t.homeWantToBuy || 'Want to buy']].map(([v, label]) => (
                                <button
                                    key={v}
                                    type="button"
                                    role="tab"
                                    aria-selected={view === v}
                                    onClick={() => { setView(v); setCounts(null); }}
                                    className={`h-10 px-3 rounded-md text-sm font-semibold transition-colors ${
                                        view === v ? 'bg-primary text-white' : 'text-text-secondary hover:text-text-primary'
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
                            <Button to={view === 'buy' ? '/post/buy' : '/post'}>
                                {view === 'buy' ? (t.postBuyTitle || 'I want to buy') : (t.postSellTitle || 'Sell something')}
                            </Button>
                        }
                    />
                </section>
            </div>

            {/* Farming AI assistant (unchanged feature) */}
            <button
                onClick={() => setIsFarmingAIOpen(true)}
                type="button"
                className="fixed bottom-20 right-4 md:bottom-8 md:right-8 z-40 w-14 h-14 bg-primary text-white rounded-full shadow-lg flex items-center justify-center hover:bg-primary-dark transition-colors"
                title="Ask Farming AI"
                aria-label="Ask Farming AI"
            >
                <Bot size={26} strokeWidth={1.75} />
            </button>
            {isFarmingAIOpen && (
                <Suspense fallback={null}>
                    <FarmingAIAssistantModal isOpen={isFarmingAIOpen} onClose={() => setIsFarmingAIOpen(false)} />
                </Suspense>
            )}
        </div>
    );
};

export default Home;
