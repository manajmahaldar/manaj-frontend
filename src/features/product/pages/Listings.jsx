import { useState, useEffect, useContext, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, Mic, SlidersHorizontal, X } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { AuthContext } from '../../../context/AuthContext';
import SEO from '../../../components/common/SEO';
import AIAssistantButton from '../../../components/ai/AIAssistantButton';
import AIMarketplaceAgentModal from '../../../components/ai/AIMarketplaceAgentModal';
import SpeechInputModal from '../../../components/common/SpeechInputModal';
import PostFeed from '../components/PostFeed';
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
    const chip = (active) => `h-10 shrink-0 px-4 rounded-full border text-sm font-semibold flex items-center gap-1.5 transition-colors ${
        active ? 'bg-secondary-dark border-secondary-dark text-white' : 'bg-white border-surface-3 text-text-primary'
    }`;
    const field = 'h-11 w-full rounded-xl border border-surface-3 bg-white px-3 text-base outline-none focus-visible:!outline-none focus:border-secondary-dark';

    return (
        <div className="bg-surface-1 min-h-screen pb-24">
            <SEO title={filters.view === 'buy' ? (t.homeWantToBuy || 'Want to buy') : (t.homeForSale || 'For sale')} />

            <div className="max-w-5xl mx-auto px-4 pt-4 space-y-3">
                {/* For sale / want to buy */}
                <div className="grid grid-cols-2 p-1 rounded-xl bg-white border border-surface-2 max-w-sm" role="tablist">
                    {[['sell', t.homeForSale || 'For sale'], ['buy', t.homeWantToBuy || 'Want to buy']].map(([v, label]) => (
                        <button key={v} type="button" role="tab" aria-selected={filters.view === v}
                            onClick={() => update({ view: v })}
                            className={`h-10 rounded-lg text-sm font-semibold ${filters.view === v ? 'bg-secondary-dark text-white' : 'text-text-secondary'}`}>
                            {label}
                        </button>
                    ))}
                </div>

                {/* Search */}
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <Search size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
                        <input
                            type="search"
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            placeholder={t.homeSearch || 'Search fish, seed, feed…'}
                            aria-label={t.homeSearch || 'Search'}
                            className="w-full h-12 rounded-xl border border-surface-3 bg-white pl-11 pr-11 text-base outline-none focus-visible:!outline-none focus:border-secondary-dark"
                        />
                        <button type="button" onClick={() => setSpeechModalOpen(true)} aria-label={t.voiceSearch || 'Search by voice'}
                            className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-text-tertiary">
                            <Mic size={20} />
                        </button>
                    </div>
                    <button type="button" onClick={() => setShowMore((s) => !s)} aria-expanded={showMore}
                        aria-label={t.moreFilters || 'More filters'}
                        className={`w-12 h-12 shrink-0 rounded-xl border flex items-center justify-center ${showMore ? 'border-secondary-dark text-secondary-dark bg-secondary-muted' : 'border-surface-3 bg-white text-text-secondary'}`}>
                        <SlidersHorizontal size={20} />
                    </button>
                    <AIAssistantButton onClick={() => setIsAIAgentOpen(true)} variant="inline" />
                </div>

                {showMore && (
                    <div className="grid grid-cols-3 gap-2">
                        <input type="text" inputMode="numeric" value={filters.minPrice}
                            onChange={(e) => update({ minPrice: e.target.value.replace(/\D/g, '') })}
                            placeholder={t.filterMin || 'Min ₹'} aria-label={t.filterMin || 'Min price'} className={field} />
                        <input type="text" inputMode="numeric" value={filters.maxPrice}
                            onChange={(e) => update({ maxPrice: e.target.value.replace(/\D/g, '') })}
                            placeholder={t.filterMax || 'Max ₹'} aria-label={t.filterMax || 'Max price'} className={field} />
                        <select value={filters.sort} onChange={(e) => update({ sort: e.target.value })}
                            aria-label={t.sortBy || 'Sort'} className={field}>
                            <option value="">{t.sortNewest || 'Newest'}</option>
                            <option value="price_asc">{t.sortPriceLow || 'Price: low to high'}</option>
                            <option value="price_desc">{t.sortPriceHigh || 'Price: high to low'}</option>
                        </select>
                    </div>
                )}

                {/* Categories */}
                <div className="-mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar">
                    <button type="button" onClick={() => update({ category: '', subCategory: '' })} className={chip(!filters.category)}>
                        {t.filterAll || 'All'}
                    </button>
                    {CATEGORIES.map(({ id, icon: Icon, label, key }) => (
                        <button key={id} type="button" aria-pressed={filters.category === id}
                            onClick={() => update({ category: id, subCategory: '' })} className={chip(filters.category === id)}>
                            <Icon size={18} strokeWidth={1.75} /> {t[key] || label}
                        </button>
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
                                    className={`h-9 shrink-0 px-3.5 rounded-full border text-sm font-medium flex items-center gap-1 ${
                                        active ? 'border-secondary-dark bg-secondary-muted text-secondary-dark' : 'border-surface-3 bg-white text-text-secondary'
                                    }`}>
                                    {quickPickLabel(t, slug, english)}
                                    {active && <X size={14} />}
                                </button>
                            );
                        })}
                    </div>
                )}

                <PostFeed filters={filters} />
            </div>

            <AIMarketplaceAgentModal isOpen={isAIAgentOpen} onClose={() => setIsAIAgentOpen(false)} onLaunchForm={handleLaunchFormFromAI} />
            <SpeechInputModal
                isOpen={speechModalOpen}
                onClose={() => setSpeechModalOpen(false)}
                onAccept={(text) => setSearchText(text)}
                language={language}
                placeholder="Search products, species, locations..."
            />
        </div>
    );
};

export default Listings;
