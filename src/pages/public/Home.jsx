import { useState, useContext, lazy, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, Bot, ChevronRight, Camera } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { useLanguage } from '../../context/LanguageContext';
import { AuthContext } from '../../context/AuthContext';
import { Button } from '../../components/ui';
import PostFeed from '../../features/product/components/PostFeed';
import HeroBanner from '../../components/home/HeroBanner';
import NearbyPrompt from '../../components/common/NearbyPrompt';
import useNearby from '../../hooks/useNearby';
import BuyerRequests from '../../components/home/BuyerRequests';
import { CATEGORIES } from '../../utils/postOptions';

// The AI assistant loads only when opened
const FarmingAIAssistantModal = lazy(() => import('../../components/ai/FarmingAIAssistantModal'));

// One soft colour per category, so the round icons are easy to tell apart
const CAT_TONES = {
    fish:      'bg-[#DDF1EF] text-[#0E6B68]',
    seed:      'bg-[#E4F2DF] text-[#2F7A33]',
    feed:      'bg-[#FBEFD8] text-[#A1620C]',
    medicine:  'bg-[#FBE6EA] text-[#B23A55]',
    equipment: 'bg-[#E3EBF6] text-[#2F5C8A]',
};

/**
 * Home, OLX style: one feed of things to buy. Name and place for signed-in
 * users, a short search, a rotating banner, round categories, what buyers want,
 * then posts, nearest first. Selling starts from "Post for free".
 */
const Home = () => {
    const { t } = useLanguage();
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const { known: nearKnown } = useNearby();
    const [query, setQuery] = useState('');
    const [isFarmingAIOpen, setIsFarmingAIOpen] = useState(false);

    const place = user?.localDistrict || user?.district;
    const firstName = (user?.name || '').trim().split(/\s+/)[0];

    const submitSearch = (e) => {
        e.preventDefault();
        const q = query.trim();
        navigate(q ? `/listings?search=${encodeURIComponent(q)}` : '/listings');
    };

    return (
        <div className="water-top bg-surface-1 min-h-screen pb-24 md:pb-12">
            <SEO
                title={t.heroTitle}
                description="Buy and sell fish, fish seed, feed, medicine and equipment directly with farmers and traders. No middlemen."
            />

            <div className="max-w-[1180px] mx-auto px-4 pt-8 md:pt-6 space-y-5 md:space-y-7">
                {/* Greeting + search */}
                <div className="flex flex-col md:flex-row md:items-center gap-2.5 md:gap-6">
                    <div className="flex items-center gap-3 min-w-0 md:flex-1">
                        {user ? (
                            <>
                                <p className="min-w-0 text-xl font-bold text-text-primary truncate">
                                    {(t.greetHi || 'Hi')}, {firstName || (t.friend || 'friend')}
                                </p>
                                {place && (
                                    <Link to="/profile/settings"
                                        className="ml-auto md:ml-3 shrink-0 inline-flex items-center gap-1.5 h-11 md:h-9 pl-3 pr-3.5 rounded-full bg-white border border-border text-[15px] font-semibold text-text-primary hover:border-border-strong">
                                        <MapPin size={17} strokeWidth={2} className="text-primary" />
                                        <span className="max-w-[110px] truncate">{t.districts?.[place] || place}</span>
                                    </Link>
                                )}
                            </>
                        ) : (
                            <div>
                                <p className="text-xl md:text-2xl font-bold text-text-primary">{t.homeWelcome || 'Buy & sell fish, directly'}</p>
                                <p className="text-sm text-text-secondary">{t.homeWelcomeSub || 'Farmers, hatcheries and traders near you'}</p>
                            </div>
                        )}
                    </div>

                    <div className="flex gap-2 md:w-[420px] shrink-0">
                    <form onSubmit={submitSearch} role="search" className="relative flex-1 min-w-0">
                        <Search size={20} strokeWidth={2} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={t.homeSearch || 'Search fish, seed, feed…'}
                            aria-label={t.homeSearch || 'Search'}
                            className="w-full h-12 rounded-lg md:rounded-full border border-border-strong md:border-border bg-white pl-11 pr-4 text-base placeholder:text-text-secondary shadow-[0_1px_2px_rgba(11,60,73,0.06)] outline-none focus-visible:!outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                        />
                    </form>
                    {/* Farming AI on phones: beside search, so it never covers the posts */}
                    <button type="button" onClick={() => setIsFarmingAIOpen(true)} title="Ask Farming AI" aria-label="Ask Farming AI"
                        className="md:hidden w-12 h-12 shrink-0 rounded-lg bg-ocean text-white flex items-center justify-center active:bg-ocean-light">
                        <Bot size={24} strokeWidth={1.9} />
                    </button>
                    </div>
                </div>

                <HeroBanner />

                {/* Categories */}
                <nav aria-label="Categories" className="-mx-1.5 md:mx-0 grid grid-cols-5 md:flex md:gap-10 md:justify-center">
                    {CATEGORIES.map(({ id, icon: Icon, label, key }) => (
                        <Link key={id} to={`/listings?category=${id}`}
                            className="group flex flex-col items-center gap-1.5 text-center rounded-xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                            <span className={`w-14 h-14 md:w-[72px] md:h-[72px] rounded-full flex items-center justify-center ${CAT_TONES[id]} ring-1 ring-black/[0.04] transition-transform duration-200 group-hover:-translate-y-0.5 group-active:scale-95`}>
                                <Icon size={26} strokeWidth={1.75} className="md:w-8 md:h-8" />
                            </span>
                            <span className="text-[11.5px] min-[350px]:text-sm font-semibold text-text-primary leading-tight">{t[key] || label}</span>
                        </Link>
                    ))}
                </nav>

                <BuyerRequests />

                {/* Fresh posts */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                        <h2 className="text-xl font-bold text-text-primary">{nearKnown ? (t.homeNear || 'Posts near you') : (t.homeFresh || 'Fresh recommendations')}</h2>
                        <Link to="/listings" className="flex items-center text-sm font-semibold text-primary">
                            {t.seeAll || 'See all'} <ChevronRight size={16} />
                        </Link>
                    </div>
                    <NearbyPrompt />
                    <PostFeed
                        filters={{ view: 'sell' }}
                        ownFirst
                        emptyAction={<Button to="/post/new">{t.postForFree || 'Post for free'}</Button>}
                    />
                </section>

                {/* Seller nudge */}
                <section className="relative overflow-hidden rounded-2xl bg-[radial-gradient(120%_140%_at_0%_100%,#13606E_0%,#0B3C49_55%,#072A33_100%)] text-white p-5 md:p-8 flex flex-col md:flex-row md:items-center gap-4">
                    <div className="flex-1">
                        <p className="text-xl md:text-2xl font-bold">{t.sellNudgeTitle || 'Have fish, seed or feed to sell?'}</p>
                        <p className="mt-1 text-sm md:text-base text-white/75">{t.sellNudgeText || 'Take a photo, add a price, done. Buyers call you directly. It’s free.'}</p>
                    </div>
                    <Link to="/post/new" className="self-start md:self-auto inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white text-ocean font-semibold hover:bg-[#F3C969] transition-colors">
                        <Camera size={18} strokeWidth={2} /> {t.postForFree || 'Post for free'}
                    </Link>
                </section>
            </div>

            {/* Farming AI assistant on wider screens (phones have it beside search) */}
            <button
                onClick={() => setIsFarmingAIOpen(true)}
                type="button"
                className="hidden md:flex fixed bottom-8 right-8 z-40 w-14 h-14 bg-ocean text-white rounded-full shadow-lg items-center justify-center hover:bg-ocean-light transition-colors"
                title="Ask Farming AI"
                aria-label="Ask Farming AI"
            >
                <Bot size={24} strokeWidth={1.75} />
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
