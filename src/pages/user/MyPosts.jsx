import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Eye, MessageCircle, Package, Heart, WifiOff } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import useFavorites from '../../hooks/useFavorites';
import PostCard from '../../features/product/components/PostCard';
import OwnerPostRow from '../../features/product/components/OwnerPostRow';
import { CardSkeleton, GRID } from '../../features/product/components/PostFeed';
import { toCardItem, formatNumber } from '../../utils/postOptions';
import { EmptyState, Button } from '../../components/ui';

const Stat = ({ icon: Icon, label, value }) => (
    <div className="min-w-0 flex flex-col-reverse items-center md:block md:bg-white md:rounded-2xl md:border md:border-border/80 md:p-4">
        <p className="max-w-full flex items-center gap-1.5 text-sm text-text-secondary"><Icon size={15} strokeWidth={1.75} className="hidden md:block shrink-0" /> <span className="truncate first-letter:uppercase">{label}</span></p>
        <p className="md:mt-1 text-2xl leading-7 md:text-3xl font-bold text-text-primary tabular-nums">{value}</p>
    </div>
);

/**
 * "My posts": what I'm selling or looking for, with how each post is doing
 * (views, favourites and WhatsApp/Call contacts), plus the posts I saved with the heart.
 */
const MyPosts = ({ tab = 'mine' }) => {
    const { t, language } = useLanguage();
    const navigate = useNavigate();
    const { items: saved } = useFavorites();
    const [posts, setPosts] = useState(null);
    const [error, setError] = useState(false);

    const load = useCallback(async () => {
        setError(false);
        try {
            const [l, b] = await Promise.all([api.get('/listings/my-listings'), api.get('/posts/my-posts')]);
            const all = [
                ...(l.data || []).map((x) => toCardItem(x, 'sell')),
                ...(b.data || []).map((x) => toCardItem(x, 'buy')),
            ].sort((a, b2) => new Date(b2.createdAt) - new Date(a.createdAt));
            setPosts(all);
        } catch { setError(true); }
    }, []);

    useEffect(() => { if (tab === 'mine') load(); }, [tab, load]);

    const remove = async (item) => {
        if (!window.confirm(t.confirmDelete || 'Delete this post?')) return;
        try {
            await api.delete(item.kind === 'buy' ? `/posts/${item._id}` : `/listings/${item._id}`);
            setPosts((p) => p.filter((x) => x._id !== item._id));
            toast.success(t.deleted || 'Deleted');
        } catch (e) {
            toast.error(e.response?.data?.msg || t.tryAgain || 'Try again');
        }
    };

    const edit = (item) => navigate(item.kind === 'buy' ? `/post/buy/${item._id}/edit` : `/post/${item._id}/edit`);

    const live = posts?.filter((p) => p.status === 'approved') || [];
    const views = live.reduce((n, p) => n + (p.views || 0), 0);
    const favourites = live.reduce((n, p) => n + (p.favorites || 0), 0);
    const contacts = live.reduce((n, p) => n + (p.contactTaps || 0), 0);
    const fmt = (n) => formatNumber(n, language);

    return (
        <div className="space-y-3.5 md:space-y-5">
            {/* Smaller screens have "+ Post" on the Menu line, and the tab is the title */}
            <div className="sr-only lg:not-sr-only lg:flex items-center justify-between gap-3">
                <h1 className="text-2xl font-bold text-text-primary">{t.navMyPosts || 'My posts'}</h1>
                <Button to="/post/new" size="sm" className="hidden lg:inline-flex"><Plus size={16} strokeWidth={2} /> {t.postForFree || 'Post for free'}</Button>
            </div>

            <div className="max-lg:!mt-0 grid grid-cols-2 p-1 rounded-xl bg-[#DCE8E7] md:bg-white md:border md:border-border md:max-w-sm" role="tablist">
                {[['mine', '/profile/listings', t.myAds || 'My posts'], ['saved', '/profile/saved', `${t.saved || 'Saved'}${saved.length ? ` (${fmt(saved.length)})` : ''}`]].map(([v, to, label]) => (
                    <Link key={v} to={to} role="tab" aria-selected={tab === v}
                        className={`h-11 md:h-10 rounded-lg text-[17px] md:text-sm font-semibold flex items-center justify-center transition-colors ${tab === v ? 'bg-white text-primary md:bg-primary md:text-white' : 'text-text-secondary hover:text-text-primary'}`}>
                        {label}
                    </Link>
                ))}
            </div>

            {tab === 'saved' ? (
                saved.length === 0 ? (
                    <EmptyState icon={Heart} title={t.noSavedListings || 'No saved posts yet'}
                        text={t.saveListingsHint || 'Tap the heart on any post to save it here.'}
                        action={<Button to="/listings" variant="secondary">{t.feedBrowse || 'Browse posts'}</Button>} />
                ) : (
                    <div className={GRID}>{saved.map((item) => <PostCard key={`${item.kind}:${item._id}`} item={item} />)}</div>
                )
            ) : error ? (
                <EmptyState icon={WifiOff} title={t.feedError || 'Could not load posts.'} action={<Button variant="secondary" onClick={load}>{t.tryAgain || 'Try again'}</Button>} />
            ) : (
                <>
                    <div className="grid grid-cols-4 gap-2 md:gap-3">
                        <Stat icon={Package} label={t.livePosts || 'Live posts'} value={posts ? fmt(live.length) : '–'} />
                        <Stat icon={Eye} label={t.views || 'Views'} value={posts ? fmt(views) : '–'} />
                        <Stat icon={Heart} label={t.favourites || 'Favourites'} value={posts ? fmt(favourites) : '–'} />
                        <Stat icon={MessageCircle} label={t.contacts || 'Contacts'} value={posts ? fmt(contacts) : '–'} />
                    </div>
                    {!posts ? (
                        <div className={GRID}>{Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} />)}</div>
                    ) : posts.length === 0 ? (
                        <EmptyState icon={Package} title={t.noSalesPost || 'You have not posted anything yet.'}
                            action={<Button to="/post/new">{t.postForFree || 'Post for free'}</Button>} />
                    ) : (
                        <>
                            <div className="md:hidden space-y-2.5">
                                {posts.map((item) => (
                                    <OwnerPostRow key={`${item.kind}:${item._id}`} item={item} onEdit={() => edit(item)} onDelete={() => remove(item)} />
                                ))}
                            </div>
                            <div className={`max-md:!hidden ${GRID}`}>
                                {posts.map((item) => (
                                    <PostCard key={`${item.kind}:${item._id}`} item={item} isOwner onEdit={() => edit(item)} onDelete={() => remove(item)} />
                                ))}
                            </div>
                        </>
                    )}
                </>
            )}
        </div>
    );
};

export default MyPosts;
