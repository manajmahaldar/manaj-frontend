import { useState, useEffect, useRef, useCallback, useContext } from 'react';
import { SearchX, WifiOff } from 'lucide-react';
import { AuthContext } from '../../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import api from '../../../utils/api';
import { getFeedCache, setFeedCache } from '../../../utils/feedCache';
import PostCard from './PostCard';
import { Skeleton, EmptyState, Button } from '../../../components/ui';

const PAGE_SIZE = 20;

export const CardSkeleton = () => (
    <div className="bg-white rounded-2xl border border-border/80 overflow-hidden" aria-hidden="true">
        <Skeleton className="aspect-square md:aspect-[4/3] w-full rounded-none" />
        <div className="p-3 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-9 w-full rounded-lg" />
        </div>
    </div>
);

/** The card grid used everywhere: 2 columns on phones, up to 4 on desktop. */
export const GRID = 'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-4';

/**
 * Infinite list of posts from GET /api/feed.
 * filters: { view: 'sell'|'buy', category, subCategory, search, minPrice, maxPrice, sort }
 * withCounts: also ask for per-category counts (returned through onCounts) on the first page.
 */
const PostFeed = ({ filters, withCounts = false, onCounts, emptyAction }) => {
    const { t } = useLanguage();
    const { user } = useContext(AuthContext);
    const params = JSON.stringify({
        ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '' && v != null)),
        // Nearby posts first for signed-in users with a saved place
        ...(user?.district && !filters.sort ? { state: user.district, area: user.localDistrict || '' } : {})
    });
    const cacheKey = `${params}|counts:${withCounts ? 1 : 0}`;
    const initialHit = getFeedCache(cacheKey);

    const [items, setItems] = useState(() => initialHit?.items || []);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(() => initialHit?.hasMore || false);
    const [loading, setLoading] = useState(() => !initialHit);
    const [error, setError] = useState(false);
    const sentinel = useRef(null);
    const requestId = useRef(0);

    const load = useCallback(async (nextPage, { silent = false } = {}) => {
        const id = ++requestId.current;
        if (!silent) setLoading(true);
        setError(false);
        try {
            const query = { ...JSON.parse(params), page: nextPage, limit: PAGE_SIZE };
            if (withCounts && nextPage === 1) query.counts = 1;
            const { data } = await api.get('/feed', { params: query });
            if (id !== requestId.current) return; // a newer request replaced this one
            setItems((prev) => (nextPage === 1 ? data.items : [...prev, ...data.items]));
            setHasMore(data.hasMore);
            setPage(nextPage);
            if (nextPage === 1) {
                setFeedCache(cacheKey, { items: data.items, hasMore: data.hasMore, counts: data.counts || null });
            }
            if (data.counts) onCounts?.(data.counts);
        } catch {
            if (id === requestId.current && !silent) setError(true);
        } finally {
            if (id === requestId.current) setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params, cacheKey, withCounts]);

    // New filters → use cache immediately if present, otherwise show skeleton; always revalidate page 1
    useEffect(() => {
        const hit = getFeedCache(cacheKey);
        if (hit) {
            setItems(hit.items);
            setHasMore(hit.hasMore);
            setPage(1);
            setLoading(false);
            if (hit.counts) onCounts?.(hit.counts);
            if (hit.isStale) load(1, { silent: true });
        } else {
            setItems([]);
            load(1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cacheKey, load]);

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
            <div className={GRID}>
                {firstLoad
                    ? Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)
                    : items.map((item, idx) => <PostCard key={item._id} item={item} priority={idx < 4} />)}
                {!firstLoad && loading && Array.from({ length: 2 }, (_, i) => <CardSkeleton key={`more-${i}`} />)}
            </div>

            {!loading && !error && items.length === 0 && (
                <EmptyState icon={SearchX} title={t.feedEmpty || 'No posts here yet.'} action={emptyAction} />
            )}

            {error && (
                <EmptyState
                    icon={WifiOff}
                    title={t.feedError || 'Could not load posts.'}
                    action={<Button variant="secondary" onClick={() => load(page === 1 && items.length === 0 ? 1 : page + 1)}>{t.tryAgain || 'Try again'}</Button>}
                />
            )}

            <div ref={sentinel} className="h-px" />
        </div>
    );
};

export default PostFeed;
