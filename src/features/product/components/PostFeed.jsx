import { useState, useEffect, useRef, useCallback, useContext } from 'react';
import { SearchX } from 'lucide-react';
import { AuthContext } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import api from '../../../utils/api';
import PostCard from './PostCard';

const PAGE_SIZE = 20;

export const CardSkeleton = () => (
    <div className="bg-white rounded-2xl border border-surface-2 p-3 flex flex-col gap-3" aria-hidden="true">
        <div className="flex gap-3">
            <div className="w-28 h-28 rounded-xl bg-surface-2 animate-pulse shrink-0" />
            <div className="flex-1 space-y-2 pt-1">
                <div className="h-4 w-2/3 rounded bg-surface-2 animate-pulse" />
                <div className="h-5 w-1/2 rounded bg-surface-2 animate-pulse" />
                <div className="h-3 w-1/3 rounded bg-surface-2 animate-pulse" />
            </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
            <div className="h-11 rounded-xl bg-surface-2 animate-pulse" />
            <div className="h-11 rounded-xl bg-surface-2 animate-pulse" />
        </div>
    </div>
);

/**
 * Infinite list of posts from GET /api/feed.
 * filters: { view: 'sell'|'buy', category, subCategory, search, minPrice, maxPrice, sort }
 * withCounts: also ask for per-category counts (returned through onCounts) on the first page.
 */
const PostFeed = ({ filters, withCounts = false, onCounts, emptyAction }) => {
    const { t } = useLanguage();
    const { user } = useContext(AuthContext);
    const [items, setItems] = useState([]);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const sentinel = useRef(null);
    const requestId = useRef(0);

    const params = JSON.stringify({
        ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '' && v != null)),
        // Nearby posts first for signed-in users with a saved place
        ...(user?.district && !filters.sort ? { state: user.district, area: user.localDistrict || '' } : {})
    });

    const load = useCallback(async (nextPage) => {
        const id = ++requestId.current;
        setLoading(true);
        setError(false);
        try {
            const query = { ...JSON.parse(params), page: nextPage, limit: PAGE_SIZE };
            if (withCounts && nextPage === 1) query.counts = 1;
            const { data } = await api.get('/feed', { params: query });
            if (id !== requestId.current) return; // a newer request replaced this one
            setItems((prev) => (nextPage === 1 ? data.items : [...prev, ...data.items]));
            setHasMore(data.hasMore);
            setPage(nextPage);
            if (data.counts) onCounts?.(data.counts);
        } catch {
            if (id === requestId.current) setError(true);
        } finally {
            if (id === requestId.current) setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params, withCounts]);

    // New filters → start again from page 1
    useEffect(() => { load(1); }, [load]);

    // Load the next page when the bottom comes into view
    useEffect(() => {
        const el = sentinel.current;
        if (!el || !hasMore) return undefined;
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting && !loading) load(page + 1);
        }, { rootMargin: '600px' });
        observer.observe(el);
        return () => observer.disconnect();
    }, [hasMore, loading, page, load]);

    const firstLoad = loading && page === 1 && items.length === 0;

    return (
        <div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {firstLoad
                    ? Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)
                    : items.map((item) => <PostCard key={item._id} item={item} />)}
                {!firstLoad && loading && Array.from({ length: 2 }, (_, i) => <CardSkeleton key={`more-${i}`} />)}
            </div>

            {!loading && !error && items.length === 0 && (
                <div className="py-16 flex flex-col items-center text-center gap-3">
                    <SearchX size={40} className="text-text-disabled" />
                    <p className="text-base text-text-secondary">{t.feedEmpty || 'No posts here yet.'}</p>
                    {emptyAction}
                </div>
            )}

            {error && (
                <div className="py-10 flex flex-col items-center gap-3">
                    <p className="text-text-secondary">{t.feedError || 'Could not load posts.'}</p>
                    <button type="button" onClick={() => load(page === 1 && items.length === 0 ? 1 : page + 1)}
                        className="h-11 px-6 rounded-xl border border-surface-3 font-semibold">
                        {t.tryAgain || 'Try again'}
                    </button>
                </div>
            )}

            <div ref={sentinel} className="h-px" />
        </div>
    );
};

export default PostFeed;
