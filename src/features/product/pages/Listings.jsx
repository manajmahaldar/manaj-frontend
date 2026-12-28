import { useState, useEffect, useContext, useCallback, lazy, Suspense } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, Mic, SlidersHorizontal, X } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { AuthContext } from '../../../context/AuthContext';
import SEO from '../../../components/common/SEO';
import AIAssistantButton from '../../../components/ai/AIAssistantButton';
import { Chip, Select, fieldClass } from '../../../components/ui';

// Loaded only when opened
const AIMarketplaceAgentModal = lazy(() => import('../../../components/ai/AIMarketplaceAgentModal'));
const SpeechInputModal = lazy(() => import('../../../components/common/SpeechInputModal'));
import PostFeed from '../components/PostFeed';
import useNearby from '../../../hooks/useNearby';
import NearbyPrompt from '../../../components/common/NearbyPrompt';
import { CATEGORIES, QUICK_PICKS, quickPickLabel } from '../../../utils/postOptions';

const read = (sp) => ({
    view: ['buy', 'buying'].includes(sp.get('view')) ? 'buy' : 'sell',
    category: sp.get('category') || '',
    subCategory: sp.get('subCategory') || '',
    search: sp.get('search') || '',
    minPrice: sp.get('minPrice') || '',
    maxPrice: sp.get('maxPrice') || '',
    sort: sp.get('sort') || ''
});

/** Browse all posts: category chips, type chips, search, price range, sort. Filters live in the URL. */
const Listings = () => {
    const { t, language } = useLanguage();
    const { user } = useContext(AuthContext);
    const { known: nearKnown } = useNearby();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const filters = read(searchParams);
    const [searchText, setSearchText] = useState(filters.search);
    const [showMore, setShowMore] = useState(Boolean(filters.minPrice || filters.maxPrice || filters.sort));
    const [isAIAgentOpen, setIsAIAgentOpen] = useState(false);
    const [speechModalOpen, setSpeechModalOpen] = useState(false);

    const update = useCallback((changes) => {
        const next = { ...read(searchParams), ...changes };
        const params = {};
        Object.entries(next).forEach(([k, v]) => {
            if (v && !(k === 'view' && v === 'sell')) params[k] = v;
        });
        setSearchParams(params, { replace: true });
    }, [searchParams, setSearchParams]);

    // Search as you type, with a short pause
    useEffect(() => {
        if (searchText === filters.search) return undefined;
        const timer = setTimeout(() => update({ search: searchText.trim() }), 400);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchText]);

    const handleLaunchFormFromAI = useCallback((data) => {
        if (!user) { navigate('/login'); return; }
        navigate(data.actionType === 'buying' ? '/post/buy' : '/post', { state: { initialData: data } });
    }, [user, navigate]);

    const picks = QUICK_PICKS[filters.category] || [];
    const field = fieldClass;

    return (
        <div className="bg-surface-1 min-h-screen pb-24 md:pb-12">
            <SEO title={filters.view === 'buy' ? (t.homeBuyerRequests || 'Buyer requests') : (t.tabForSale || 'For sale')} />

            <div className="max-w-[1100px] mx-auto px-4 pt-4 md:pt-8 space-y-3">
                {/* For sale / want to buy */}
                <div className="grid grid-cols-2 p-1 rounded-lg bg-white border border-border max-w-sm" role="tablist">
                    {[['sell', t.tabForSale || 'For sale'], ['buy', t.homeBuyerRequests || 'Buyer requests']].map(([v, label]) => (
                        <button key={v} type="button" role="tab" aria-selected={filters.view === v}
                            onClick={() => update({ view: v })}
                            className={`h-10 rounded-md text-sm font-semibold transition-colors ${filters.view === v ? 'bg-primary text-white' : 'text-text-secondary hover:text-text-primary'}`}>
                            {label}
                        </button>
                    ))}
                </div>

                {/* Search */}
                <div className="flex gap-2 md:max-w-2xl">
                    <div className="relative flex-1">
                        <Search size={20} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
                        <input
                            type="search"
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            placeholder={t.homeSearch || 'Search fish, seed, feed…'}
                            aria-label={t.homeSearch || 'Search'}
                            className={`${fieldClass} pl-11 pr-11`}
                        />
                        <button type="button" onClick={() => setSpeechModalOpen(true)} aria-label={t.voiceSearch || 'Search by voice'}
                            className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-text-tertiary">
                            <Mic size={20} strokeWidth={1.75} />
                        </button>
                    </div>
                    <button type="button" onClick={() => setShowMore((s) => !s)} aria-expanded={showMore}
                        aria-label={t.moreFilters || 'More filters'}
                        className={`w-12 h-12 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${showMore ? 'border-primary text-primary bg-primary-muted' : 'border-border-strong bg-white text-text-secondary hover:bg-surface-1'}`}>
                        <SlidersHorizontal size={20} strokeWidth={1.75} />
                    </button>
                    <AIAssistantButton onClick={() => setIsAIAgentOpen(true)} variant="inline" />
                </div>

                {showMore && (
                    <div className="grid grid-cols-3 gap-2 md:max-w-2xl">
                        <input type="text" inputMode="numeric" value={filters.minPrice}
                            onChange={(e) => update({ minPrice: e.target.value.replace(/\D/g, '') })}
                            placeholder={t.filterMin || 'Min ₹'} aria-label={t.filterMin || 'Min price'} className={field} />
                        <input type="text" inputMode="numeric" value={filters.maxPrice}
                            onChange={(e) => update({ maxPrice: e.target.value.replace(/\D/g, '') })}
                            placeholder={t.filterMax || 'Max ₹'} aria-label={t.filterMax || 'Max price'} className={field} />
                        <Select value={filters.sort} onChange={(e) => update({ sort: e.target.value })} aria-label={t.sortBy || 'Sort'}>
                            {nearKnown && <option value="">{t.sortNearest || 'Nearest'}</option>}
                            <option value={nearKnown ? 'newest' : ''}>{t.sortNewest || 'Newest'}</option>
                            <option value="price_asc">{t.sortPriceLow || 'Price: low to high'}</option>
                            <option value="price_desc">{t.sortPriceHigh || 'Price: high to low'}</option>
                        </Select>
                    </div>
                )}

                {/* Categories */}
                <div className="-mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar md:flex-wrap md:overflow-visible">
                    <Chip selected={!filters.category} onClick={() => update({ category: '', subCategory: '' })}>
                        {t.filterAll || 'All'}
                    </Chip>
                    {CATEGORIES.map(({ id, icon: Icon, label, key }) => (
                        <Chip key={id} selected={filters.category === id} onClick={() => update({ category: id, subCategory: '' })}>
                            <Icon size={18} strokeWidth={1.75} /> {t[key] || label}
                        </Chip>
                    ))}
                </div>

                {/* Types inside the chosen category */}
                {picks.length > 0 && (
                    <div className="-mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar">
                        {picks.map(([slug, english]) => {
                            const active = filters.subCategory === slug;
                            return (
                                <button key={slug} type="button" aria-pressed={active}
                                    onClick={() => update({ subCategory: active ? '' : slug })}
                                    className={`h-10 shrink-0 px-3.5 rounded-full border text-sm font-medium flex items-center gap-1 transition-colors ${
                                        active ? 'border-primary bg-primary-muted text-primary' : 'border-border bg-white text-text-secondary hover:border-border-strong'
                                    }`}>
                                    {quickPickLabel(t, slug, english)}
                                    {active && <X size={14} strokeWidth={2} />}
                                </button>
                            );
                        })}
                    </div>
                )}

                <div className="pt-2 space-y-3"><NearbyPrompt /><PostFeed filters={filters} /></div>
            </div>

            <Suspense fallback={null}>
            {isAIAgentOpen && <AIMarketplaceAgentModal isOpen={isAIAgentOpen} onClose={() => setIsAIAgentOpen(false)} onLaunchForm={handleLaunchFormFromAI} />}
            {speechModalOpen && <SpeechInputModal
                isOpen={speechModalOpen}
                onClose={() => setSpeechModalOpen(false)}
                onAccept={(text) => setSearchText(text)}
                language={language}
                placeholder="Search products, species, locations..."
            />}
            </Suspense>
        </div>
    );
};

export default Listings;
