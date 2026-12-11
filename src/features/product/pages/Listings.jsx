import { useState, useEffect, useContext, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../../../utils/api';
import ListingCard from '../components/ListingCard';
import BuyingPostCard from '../../../components/trader/BuyingPostCard';
import { CardSkeleton, PostSkeleton } from '../../../components/common/Skeletons';
import { Search, ArrowUpRight, ArrowDownRight, Mic } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { CATEGORIES } from '../../../utils/postOptions';
import { AuthContext } from '../../../context/AuthContext';
import SEO from '../../../components/common/SEO';
import toast from 'react-hot-toast';
import AIAssistantButton from '../../../components/ai/AIAssistantButton';
import AIMarketplaceAgentModal from '../../../components/ai/AIMarketplaceAgentModal';
import SpeechInputModal from '../../../components/common/SpeechInputModal';

const Listings = () => {
    const { t, formatDigit, language } = useLanguage();
    const { user } = useContext(AuthContext);
    const [searchParams, setSearchParams] = useSearchParams();
    
    const [listings, setListings] = useState([]);
    const [buyingPosts, setBuyingPosts] = useState([]);
    const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
    const [loading, setLoading] = useState(true);
    
    // Filter States
    const [viewType, setViewType] = useState(searchParams.get('view') || 'selling');
    const [category, setCategory] = useState(searchParams.get('category') || '');
    const [search, setSearch] = useState(searchParams.get('search') || '');
    const [district, setDistrict] = useState(searchParams.get('district') || '');
    const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
    const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
    const [sort, setSort] = useState(searchParams.get('sort') || '');
    const [page, setPage] = useState(parseInt(searchParams.get('page')) || 1);

    const [speechModalOpen, setSpeechModalOpen] = useState(false);

    const startListening = () => {
        setSpeechModalOpen(true);
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchData();
            const params = {};
            if (viewType !== 'selling') params.view = viewType;
            if (category) params.category = category;
            if (search) params.search = search;
            if (district) params.district = district;
            if (minPrice) params.minPrice = minPrice;
            if (maxPrice) params.maxPrice = maxPrice;
            if (sort) params.sort = sort;
            if (page > 1) params.page = page;
            setSearchParams(params);
        }, 300);

        return () => clearTimeout(timer);
    }, [viewType, category, district, search, minPrice, maxPrice, sort, page]);

    // Only send filters that are set
    const filterParams = () => Object.fromEntries(
        Object.entries({ category, district, search, minPrice, maxPrice, sort, page }).filter(([, v]) => v !== '' && v !== null)
    );

    const fetchData = async () => {
        setLoading(true);
        try {
            if (viewType === 'selling') {
                const res = await api.get('/listings', { params: { ...filterParams(), limit: 12 } });
                setListings(res.data.listings);
                setPagination(res.data.pagination);
            } else {
                const res = await api.get('/posts', { params: { ...filterParams(), limit: 12 } });
                setBuyingPosts(res.data.posts);
                setPagination(res.data.pagination);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const clearFilters = useCallback(() => {
        setCategory('');
        setSearch('');
        setDistrict('');
        setMinPrice('');
        setMaxPrice('');
        setSort('');
        setPage(1);
    }, []);

    const navigate = useNavigate();
    const [isAIAgentOpen, setIsAIAgentOpen] = useState(false);

    const handleLaunchFormFromAI = useCallback((data) => {
        if (!user) {
            navigate('/login');
            return;
        }
        navigate(data.actionType === 'buying' ? '/post/buy' : '/post', { state: { initialData: data } });
    }, [user, navigate]);

    const handleViewTypeChange = (newType) => {
        setViewType(newType);
        setPage(1);
    };

    return (
        <div className="pb-16 bg-surface-1 min-h-screen">
            <SEO 
                title={viewType === 'selling' ? t.premiumSales : t.traderDemands}
                description={viewType === 'selling' ? t.browseVerifiedDesc : t.exploreTraderDesc}
            />
            {/* Header Hero Banner */}
            <section className="relative bg-text-primary text-white py-12 md:py-20 px-4 overflow-hidden mb-8">
                <div 
                    className="absolute inset-0 opacity-20"
                    style={{
                        backgroundImage: 'url(/listings-hero.png)',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                    }}
                />
                
                <div className="max-w-7xl mx-auto relative z-10 text-center space-y-3">
                    <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">
                        {viewType === 'selling' ? t.premiumSales : t.traderDemands}{' '}
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-light to-secondary-light">
                            {t.marketplaceHub}
                        </span>
                    </h1>
                    <p className="max-w-xl mx-auto text-sm md:text-base text-white/70 font-medium leading-relaxed">
                        {viewType === 'selling' 
                            ? t.browseVerifiedDesc
                            : t.exploreTraderDesc
                        }
                    </p>
                </div>
            </section>

            <div className="max-w-7xl mx-auto px-4 space-y-6">
                {/* View Tabs & Search Bar */}
                <div className="space-y-4">
                    <div className="flex bg-white p-1.5 rounded-xl border border-border max-w-md mx-auto sm:mx-0">
                        <button 
                            onClick={() => handleViewTypeChange('selling')}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all ${
                                viewType === 'selling' 
                                ? 'bg-primary text-white shadow-xs' 
                                : 'text-text-secondary hover:text-text-primary hover:bg-surface-1'
                            }`}
                        >
                            <ArrowUpRight size={16} />
                            {t.forSaleTab}
                        </button>
                        <button 
                            onClick={() => handleViewTypeChange('buying')}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all ${
                                viewType === 'buying' 
                                ? 'bg-secondary text-white shadow-xs' 
                                : 'text-text-secondary hover:text-text-primary hover:bg-surface-1'
                            }`}
                        >
                            <ArrowDownRight size={16} />
                            {t.buyingDemandsTab}
                        </button>
                    </div>

                    <div className="flex items-center gap-2 max-w-2xl">
                        <div className="relative flex-1">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary" size={18} />
                            <input 
                                type="text" 
                                placeholder={t.findProduct || "Search..."} 
                                className="form-input pl-10 pr-10 py-3"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                            <button 
                                onClick={startListening}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-primary transition-colors p-1"
                                title={t.voiceSearch || "Search by voice"}
                            >
                                <Mic size={18} />
                            </button>
                        </div>
                        <AIAssistantButton onClick={() => setIsAIAgentOpen(true)} variant="inline" />
                    </div>

                    {/* Category chips */}
                    <div className="-mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar">
                        {[{ id: '', label: t.filterAll || 'All' }, ...CATEGORIES.map((c) => ({ id: c.id, icon: c.icon, label: t[c.key] || c.label }))].map(({ id, icon: Icon, label }) => {
                            const active = category === id;
                            return (
                                <button
                                    key={id || 'all'}
                                    type="button"
                                    onClick={() => { setCategory(id); setPage(1); }}
                                    aria-pressed={active}
                                    className={`h-11 shrink-0 px-4 rounded-full border flex items-center gap-2 text-sm font-semibold transition-colors ${
                                        active ? 'bg-secondary-dark border-secondary-dark text-white' : 'bg-white border-border text-text-primary hover:bg-surface-1'
                                    }`}
                                >
                                    {Icon && <Icon size={18} strokeWidth={1.75} />}
                                    {label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Price range and sort */}
                    <div className="grid grid-cols-3 gap-2 max-w-md">
                            <input
                                type="text" inputMode="numeric" value={minPrice}
                                onChange={(e) => { setMinPrice(e.target.value.replace(/\D/g, '')); setPage(1); }}
                                placeholder={t.filterMin || 'Min ₹'} aria-label={t.minPrice || 'Min price'}
                                className="form-input h-11 w-full py-0"
                            />
                            <input
                                type="text" inputMode="numeric" value={maxPrice}
                                onChange={(e) => { setMaxPrice(e.target.value.replace(/\D/g, '')); setPage(1); }}
                                placeholder={t.filterMax || 'Max ₹'} aria-label={t.maxPrice || 'Max price'}
                                className="form-input h-11 w-full py-0"
                            />
                        <select
                            value={sort}
                            onChange={(e) => { setSort(e.target.value); setPage(1); }}
                            aria-label={t.sortBy || 'Sort'}
                            className="form-input h-11 w-full py-0 pr-8"
                        >
                            <option value="">{t.sortNewest || 'Newest'}</option>
                            <option value="price_asc">{t.sortPriceLow || 'Price: low to high'}</option>
                            <option value="price_desc">{t.sortPriceHigh || 'Price: high to low'}</option>
                        </select>
                    </div>
                </div>

                {/* Listings Grid */}
                {loading && (viewType === 'selling' ? listings.length === 0 : buyingPosts.length === 0) ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {[1,2,3,4,5,6,7,8].map(n => (
                            <div key={n}>
                                {viewType === 'selling' ? <CardSkeleton /> : <PostSkeleton />}
                            </div>
                        ))}
                    </div>
                ) : (viewType === 'selling' ? listings.length > 0 : buyingPosts.length > 0) ? (
                    <div>
                        <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 transition-opacity duration-200 ${loading ? 'opacity-70' : 'opacity-100'}`}>
                            {viewType === 'selling' 
                                ? listings.map(l => <ListingCard key={l._id} item={l} userRole={user?.role} />)
                                : buyingPosts.map(p => <BuyingPostCard key={p._id} post={p} />)
                            }
                        </div>
                        
                        {/* Pagination */}
                        {pagination.pages > 1 && (
                            <div className="flex justify-center items-center gap-2 mt-8">
                                <button 
                                    disabled={page === 1}
                                    onClick={() => setPage(p => p - 1)}
                                    className="btn btn-ghost btn-sm border border-border disabled:opacity-40"
                                >
                                    {t.previous}
                                </button>
                                <span className="text-sm font-semibold text-text-secondary px-3">
                                    {formatDigit(page)} / {formatDigit(pagination.pages)}
                                </span>
                                <button 
                                    disabled={page === pagination.pages}
                                    onClick={() => setPage(p => p + 1)}
                                    className="btn btn-ghost btn-sm border border-border disabled:opacity-40"
                                >
                                    {t.next}
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="empty-state py-24">
                        <div className="empty-state-icon">
                            <Search size={32} />
                        </div>
                        <h3 className="text-lg font-bold text-text-primary mb-1">{t.noDataFound}</h3>
                        <p className="text-text-secondary text-sm mb-4">{t.tryDifferentFilters}</p>
                        <button 
                            onClick={clearFilters}
                            className="btn btn-ghost border border-border btn-sm"
                        >
                            {t.clearAllFilters}
                        </button>
                    </div>
                )}
            </div>

            {/* AI Assistant Modal */}
            <AIMarketplaceAgentModal
                isOpen={isAIAgentOpen}
                onClose={() => setIsAIAgentOpen(false)}
                onLaunchForm={handleLaunchFormFromAI}
            />

            <SpeechInputModal 
                isOpen={speechModalOpen}
                onClose={() => setSpeechModalOpen(false)}
                onAccept={(text) => setSearch(text)}
                language={language}
                placeholder="Search products, species, locations..."
            />
        </div>
    );
};

export default Listings;
