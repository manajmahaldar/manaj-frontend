import { useState, useEffect, useRef, useCallback, useContext } from 'react';
import { SearchX, WifiOff } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import api from '../../../utils/api';
import { AuthContext } from '../../../context/AuthContext';
import useNearby from '../../../hooks/useNearby';
import PostCard from './PostCard';
import { Skeleton, EmptyState, Button } from '../../../components/ui';

// Small pages: on a slow connection the phone starts loading the photos of the whole page at once
const PAGE_SIZE = 12;

export const CardSkeleton = () => (
    <div className="bg-white rounded-2xl border border-border/80 overflow-hidden" aria-hidden="true">
        <Skeleton className="aspect-square w-full rounded-none" />
        <div className="p-3 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-11 md:h-10 w-full rounded-lg" />
        </div>
    </div>
);

/** The card grid used everywhere: 2 columns on phones, up to 4 on desktop. */
export const GRID = 'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-4';

/**
 * Infinite list of posts from GET /api/feed.
 * Nearest first when we know where the visitor is, unless filters.sort says otherwise.
 * filters: { view: 'sell'|'buy', category, subCategory, search, minPrice, maxPrice, sort }
 * ownFirst: the visitor's own posts of the last day come first, only for them.
 * withCounts: also ask for per-category counts (returned through onCounts) on the first page.
 */
const PostFeed = ({ filters, ownFirst = false, withCounts = false, onCounts, emptyAction }) => {
    const { t } = useLanguage();
    const { params: near } = useNearby();
    const { user } = useContext(AuthContext);
    const me = ownFirst ? (user?._id || user?.id) : '';
    const [items, setItems] = useState([]);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const sentinel = useRef(null);
    const requestId = useRef(0);

    const params = JSON.stringify({
        ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '' && v != null)),
        ...near,
        ...(me && { me })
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

    // Have the post page's code ready before the first tap
    const ready = items.length > 0;
    useEffect(() => {
        if (!ready) return undefined;
        const id = setTimeout(() => import('../pages/ProductDetails').catch(() => {}), 1500);
        return () => clearTimeout(id);
    }, [ready]);

    const firstLoad = loading && page === 1 && items.length === 0;

    return (
        <div>
            <div className={GRID}>
                {firstLoad
                    ? Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)
                    : items.map((item) => <PostCard key={item._id} item={item} />)}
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
