import { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, UsersRound, WifiOff } from 'lucide-react';
import api from '../../utils/api';
import { Button, Chip, Card, Skeleton, EmptyState, fieldClass } from '../../components/ui';
import { StatusPill, USER_STATUS, adminUserPath, formatDate, nf } from './adminUi';

const place = (u) => [u.localDistrict, u.district].filter(Boolean).join(', ');
const STATUSES = [['', 'All'], ['active', 'Active'], ['suspended', 'Inactive']];

/** Searchable list of every user with their posts and contact taps. A row opens the user's page. */
const AdminUsers = () => {
    // Filters live in the address, so Back from a user returns to the same list
    const [params, setParams] = useSearchParams();
    const status = params.get('status') || '';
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
            const { data } = await api.get('/admin/people', { params: { search: query, status, page: p, limit: 20 } });
            if (id !== reqId.current) return;
            setItems((prev) => (p === 1 ? data.items : [...prev, ...data.items]));
            setTotal(data.total); setHasMore(data.hasMore); setPage(p);
        } catch { if (id === reqId.current) setError(true); }
        finally { if (id === reqId.current) setLoading(false); }
    }, [query, status]);

    useEffect(() => { load(1); }, [load]);

    return (
        <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
                <h1 className="text-2xl font-bold text-text-primary">Users</h1>
                {!loading && <span className="text-sm text-text-tertiary">{nf.format(total)} total</span>}
            </div>

            <div className="relative md:max-w-md">
                <Search size={20} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, phone or district"
                    aria-label="Search users" className={`${fieldClass} pl-11`} />
            </div>
            <div className="flex gap-2">
                {STATUSES.map(([v, label]) => <Chip key={v} selected={status === v} onClick={() => setFilter('status', v)}>{label}</Chip>)}
            </div>

            {error ? (
                <EmptyState icon={WifiOff} title="Could not load users" action={<Button variant="secondary" onClick={() => load(1)}>Try again</Button>} />
            ) : !loading && items.length === 0 ? (
                <EmptyState icon={UsersRound} title="No users found" />
            ) : (
                <Card padded={false} className="overflow-hidden">
                    {/* Table header on wider screens */}
                    <div className="hidden md:grid grid-cols-[2fr_1.3fr_1.5fr_1fr_.6fr_.6fr] gap-3 px-4 py-2.5 border-b border-border text-sm text-text-tertiary">
                        <span>Name</span><span>Phone</span><span>Place</span><span>Joined</span><span className="text-right">Posts</span><span className="text-right">Taps</span>
                    </div>
                    <ul className="divide-y divide-border">
                        {items.map((u) => (
                            <li key={u._id}>
                                <Link to={adminUserPath(u._id)}
                                    className="block px-4 py-3 hover:bg-surface-1 transition-colors md:grid md:grid-cols-[2fr_1.3fr_1.5fr_1fr_.6fr_.6fr] md:gap-3 md:items-center">
                                    <span className="flex items-center gap-2 min-w-0">
                                        <span className="font-semibold text-text-primary truncate">{u.name || '—'}</span>
                                        {u.accountStatus !== 'active' && <StatusPill of={USER_STATUS} status={u.accountStatus} />}
                                    </span>
                                    <span className="block text-sm text-text-secondary md:text-base">{u.phone}</span>
                                    <span className="hidden md:block text-text-secondary truncate">{place(u) || '—'}</span>
                                    <span className="hidden md:block text-text-secondary">{formatDate(u.createdAt)}</span>
                                    <span className="hidden md:block text-right tabular-nums">{u.posts ?? 0}</span>
                                    <span className="hidden md:block text-right tabular-nums">{u.taps ?? 0}</span>
                                    {/* Phones: one quiet summary line */}
                                    <span className="md:hidden block text-sm text-text-tertiary truncate">
                                        {[place(u), `${u.posts ?? 0} posts`, `${u.taps ?? 0} taps`].filter(Boolean).join(' · ')}
                                    </span>
                                </Link>
                            </li>
                        ))}
                        {loading && Array.from({ length: items.length ? 2 : 6 }, (_, i) => (
                            <li key={`s${i}`} className="px-4 py-3 space-y-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-1/2" /></li>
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

export default AdminUsers;
