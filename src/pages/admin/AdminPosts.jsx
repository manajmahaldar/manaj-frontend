import { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Search, PackageOpen, WifiOff, Trash2, ExternalLink, Flag } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { CATEGORIES, categoryLabel, cdnImage, placeholderFor, postPath, unitLabel, unitFor } from '../../utils/postOptions';
import { Button, Chip, Card, Skeleton, EmptyState, fieldClass } from '../../components/ui';

const nf = new Intl.NumberFormat('en-IN');
const date = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** Every post, newest first, with filters and one-tap delete. */
const AdminPosts = () => {
    const { t } = useLanguage();
    const [kind, setKind] = useState('sell');
    const [category, setCategory] = useState('');
    const [flagged, setFlagged] = useState(false);
    const [search, setSearch] = useState('');
    const [query, setQuery] = useState('');
    const [items, setItems] = useState([]);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [deleting, setDeleting] = useState(null);
    const reqId = useRef(0);

    useEffect(() => { const tm = setTimeout(() => setQuery(search.trim()), 350); return () => clearTimeout(tm); }, [search]);

    const load = useCallback(async (p) => {
        const id = ++reqId.current;
        setLoading(true); setError(false);
        try {
            const { data } = await api.get('/admin/all-posts', { params: { kind, category, flagged: flagged ? 1 : undefined, search: query, page: p, limit: 20 } });
            if (id !== reqId.current) return;
            setItems((prev) => (p === 1 ? data.items : [...prev, ...data.items]));
            setTotal(data.total); setHasMore(data.hasMore); setPage(p);
        } catch { if (id === reqId.current) setError(true); }
        finally { if (id === reqId.current) setLoading(false); }
    }, [kind, category, flagged, query]);

    useEffect(() => { load(1); }, [load]);

    const remove = async (p) => {
        if (!window.confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
        setDeleting(p._id);
        try {
            await api.delete(p.kind === 'buy' ? `/admin/posts/${p._id}` : `/admin/listings/${p._id}`);
            setItems((prev) => prev.filter((x) => x._id !== p._id));
            setTotal((n) => n - 1);
            toast.success('Post deleted');
        } catch (e) {
            toast.error(e.response?.data?.msg || 'Could not delete the post');
        } finally { setDeleting(null); }
    };

    return (
        <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
                <h1 className="text-2xl font-bold text-text-primary">Posts</h1>
                {!loading && <span className="text-sm text-text-tertiary">{nf.format(total)} total</span>}
            </div>

            <div className="grid grid-cols-2 p-1 rounded-lg bg-white border border-border max-w-sm" role="tablist">
                {[['sell', 'Selling'], ['buy', 'Wants to buy']].map(([v, label]) => (
                    <button key={v} type="button" role="tab" aria-selected={kind === v} onClick={() => setKind(v)}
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
                <Chip selected={!category} onClick={() => setCategory('')}>All</Chip>
                {CATEGORIES.map(({ id, icon: Icon, label, key }) => (
                    <Chip key={id} selected={category === id} onClick={() => setCategory(id)}><Icon size={18} strokeWidth={1.75} /> {t[key] || label}</Chip>
                ))}
                <Chip selected={flagged} onClick={() => setFlagged((f) => !f)}><Flag size={16} strokeWidth={1.75} /> Flagged</Chip>
            </div>

            {error ? (
                <EmptyState icon={WifiOff} title="Could not load posts" action={<Button variant="secondary" onClick={() => load(1)}>Try again</Button>} />
            ) : !loading && items.length === 0 ? (
                <EmptyState icon={PackageOpen} title="No posts found" />
            ) : (
                <Card padded={false} className="overflow-hidden">
                    <ul className="divide-y divide-border">
                        {items.map((p) => (
                            <li key={p._id} className="px-3 py-3 flex items-center gap-3">
                                <img src={p.cover ? cdnImage(p.cover, 120) : placeholderFor(p.category)} alt="" width="56" height="56"
                                    className="w-14 h-14 rounded-lg object-cover bg-surface-1 shrink-0" loading="lazy" />
                                <div className="min-w-0 flex-1">
                                    <p className="flex items-center gap-2 min-w-0">
                                        <span className="font-semibold text-text-primary truncate">{p.title}</span>
                                        {p.isFlagged && <span className="px-1.5 py-0.5 rounded bg-error-muted text-error text-xs font-semibold shrink-0">Flagged</span>}
                                        {p.status !== 'approved' && <span className="px-1.5 py-0.5 rounded bg-accent-muted text-accent text-xs font-semibold shrink-0">{p.status}</span>}
                                    </p>
                                    <p className="text-sm text-text-secondary truncate">
                                        ₹{nf.format(p.price || 0)}{p.priceUnit ? ` / ${unitLabel(t, unitFor(p.category, p.priceUnit))}` : ''} · {categoryLabel(t, p.category)}
                                    </p>
                                    <p className="text-sm text-text-tertiary truncate">
                                        {[p.owner?.name, p.district || p.state, date(p.createdAt)].filter(Boolean).join(' · ')}
                                    </p>
                                </div>
                                <div className="flex gap-1 shrink-0">
                                    <Link to={postPath(p.kind, p._id)} aria-label={`View ${p.title}`}
                                        className="w-11 h-11 rounded-lg flex items-center justify-center text-text-secondary hover:bg-surface-1">
                                        <ExternalLink size={20} strokeWidth={1.75} />
                                    </Link>
                                    <button type="button" onClick={() => remove(p)} disabled={deleting === p._id} aria-label={`Delete ${p.title}`}
                                        className="w-11 h-11 rounded-lg flex items-center justify-center text-error hover:bg-error-muted disabled:opacity-50">
                                        <Trash2 size={20} strokeWidth={1.75} />
                                    </button>
                                </div>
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
