import { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, PackageOpen, WifiOff, Flag, Eye, Heart, PhoneCall, ChevronRight } from 'lucide-react';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { CATEGORIES, categoryLabel, cdnImage, placeholderFor, unitLabel, unitFor } from '../../utils/postOptions';
import { Button, Chip, Card, Skeleton, EmptyState, fieldClass } from '../../components/ui';
import { Pill, POST_STATUS, StatusPill, adminPostPath, nf } from './adminUi';

const date = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** Every post, newest first, with filters. A row opens the post's own admin page. */
const AdminPosts = () => {
    const { t } = useLanguage();
    // Filters live in the address, so Back from a post returns to the same list
    const [params, setParams] = useSearchParams();
    const kind = params.get('kind') === 'buy' ? 'buy' : 'sell';
    const category = params.get('category') || '';
    const status = params.get('status') || '';
    const flagged = params.get('flagged') === '1';
    const query = params.get('q') || '';
    const setFilter = useCallback((key, value) => setParams((prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value); else next.delete(key);
        return next;
    }, { replace: true }), [setParams]);
    const [search, setSearch] = useState(query);
    const [items, setItems] = useState([]);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const reqId = useRef(0);

    useEffect(() => {
        if (search.trim() === query) return undefined;
        const tm = setTimeout(() => setFilter('q', search.trim()), 350);
        return () => clearTimeout(tm);
    }, [search, query, setFilter]);

    const load = useCallback(async (p) => {
        const id = ++reqId.current;
        setLoading(true); setError(false);
        try {
            const { data } = await api.get('/admin/all-posts', { params: { kind, category, status: status || undefined, flagged: flagged ? 1 : undefined, search: query, page: p, limit: 20 } });
            if (id !== reqId.current) return;
            setItems((prev) => (p === 1 ? data.items : [...prev, ...data.items]));
            setTotal(data.total); setHasMore(data.hasMore); setPage(p);
        } catch { if (id === reqId.current) setError(true); }
        finally { if (id === reqId.current) setLoading(false); }
    }, [kind, category, status, flagged, query]);

    useEffect(() => { load(1); }, [load]);

    return (
        <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
                <h1 className="text-2xl font-bold text-text-primary">Posts</h1>
                {!loading && <span className="text-sm text-text-tertiary">{nf.format(total)} total</span>}
            </div>

            <div className="grid grid-cols-2 p-1 rounded-lg bg-white border border-border max-w-sm" role="tablist">
                {[['sell', 'Selling'], ['buy', 'Wants to buy']].map(([v, label]) => (
                    <button key={v} type="button" role="tab" aria-selected={kind === v} onClick={() => setFilter('kind', v === 'buy' ? v : '')}
                        className={`h-10 rounded-md text-sm font-semibold transition-colors ${kind === v ? 'bg-primary text-white' : 'text-text-secondary hover:text-text-primary'}`}>
                        {label}
                    </button>
                ))}
            </div>

            <div className="relative md:max-w-md">
                <Search size={20} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Title or district"
                    aria-label="Search posts" className={`${fieldClass} pl-11`} />
            </div>

            <div className="-mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar md:mx-0 md:px-0 md:flex-wrap">
                <Chip selected={!status} onClick={() => setFilter('status', '')}>Any status</Chip>
                {Object.entries(POST_STATUS).map(([value, { label }]) => (
                    <Chip key={value} selected={status === value} onClick={() => setFilter('status', value)}>{label}</Chip>
                ))}
                <Chip selected={flagged} onClick={() => setFilter('flagged', flagged ? '' : '1')}><Flag size={16} strokeWidth={1.75} /> Flagged</Chip>
            </div>
            <div className="-mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar md:mx-0 md:px-0 md:flex-wrap">
                <Chip selected={!category} onClick={() => setFilter('category', '')}>All items</Chip>
                {CATEGORIES.map(({ id, icon: Icon, label, key }) => (
                    <Chip key={id} selected={category === id} onClick={() => setFilter('category', id)}><Icon size={18} strokeWidth={1.75} /> {t[key] || label}</Chip>
                ))}
            </div>

            {error ? (
                <EmptyState icon={WifiOff} title="Could not load posts" action={<Button variant="secondary" onClick={() => load(1)}>Try again</Button>} />
            ) : !loading && items.length === 0 ? (
                <EmptyState icon={PackageOpen} title="No posts found" />
            ) : (
                <Card padded={false} className="overflow-hidden">
                    <ul className="divide-y divide-border">
                        {items.map((p) => (
                            <li key={p._id}>
                                <Link to={adminPostPath(p.kind, p._id)} className="px-3 py-3 flex items-center gap-3 hover:bg-surface-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
                                    <img src={p.cover ? cdnImage(p.cover, 120) : placeholderFor(p.category)} alt="" width="56" height="56"
                                        className="w-14 h-14 rounded-lg object-cover bg-surface-1 shrink-0" loading="lazy" />
                                    <div className="min-w-0 flex-1">
                                        <p className="flex items-center gap-1.5 min-w-0">
                                            <span className="font-semibold text-text-primary truncate">{p.title}</span>
                                            {p.isFlagged && <Pill className="bg-error-muted text-error">Flagged</Pill>}
                                            {p.status !== 'approved' && <StatusPill of={POST_STATUS} status={p.status} />}
                                            {p.owner?.accountStatus === 'suspended' && <Pill className="bg-error-muted text-error">User inactive</Pill>}
                                        </p>
                                        <p className="text-sm text-text-secondary truncate">
                                            ₹{nf.format(p.price || 0)}{p.priceUnit ? ` / ${unitLabel(t, unitFor(p.category, p.priceUnit))}` : ''} · {categoryLabel(t, p.category)}
                                        </p>
                                        <p className="text-sm text-text-tertiary truncate">
                                            {[p.owner?.name, p.district || p.state, date(p.createdAt)].filter(Boolean).join(' · ')}
                                        </p>
                                    </div>
                                    <div className="shrink-0 flex flex-col sm:flex-row sm:gap-5 gap-1 text-sm text-text-secondary tabular-nums">
                                        <span className="flex items-center gap-1.5" title="Views" aria-label={`${p.views} views`}><Eye size={16} strokeWidth={1.75} className="text-text-tertiary" /> {nf.format(p.views)}</span>
                                        <span className="flex items-center gap-1.5" title="Favourites" aria-label={`${p.favorites || 0} favourites`}><Heart size={16} strokeWidth={1.75} className="text-text-tertiary" /> {nf.format(p.favorites || 0)}</span>
                                        <span className="flex items-center gap-1.5" title="Call and WhatsApp taps" aria-label={`${p.contacts} contacts`}><PhoneCall size={16} strokeWidth={1.75} className="text-text-tertiary" /> {nf.format(p.contacts)}</span>
                                    </div>
                                    <ChevronRight size={18} strokeWidth={1.75} className="hidden sm:block text-text-tertiary shrink-0" />
                                </Link>
                            </li>
                        ))}
                        {loading && Array.from({ length: items.length ? 2 : 6 }, (_, i) => (
                            <li key={`s${i}`} className="px-3 py-3 flex gap-3"><Skeleton className="w-14 h-14 rounded-lg" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-1/3" /></div></li>
                        ))}
                    </ul>
                </Card>
            )}

            {hasMore && !loading && (
                <div className="flex justify-center"><Button variant="secondary" onClick={() => load(page + 1)}>Show more</Button></div>
            )}
        </div>
    );
};

export default AdminPosts;
