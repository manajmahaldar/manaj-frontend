import { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Search, UsersRound, WifiOff, Phone, MapPin, Ban, CheckCircle2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { categoryLabel, cdnImage, placeholderFor, postPath } from '../../utils/postOptions';
import { Button, Chip, Card, Skeleton, EmptyState, BottomSheet, fieldClass } from '../../components/ui';

const nf = new Intl.NumberFormat('en-IN');
const date = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const place = (u) => [u.localDistrict, u.district].filter(Boolean).join(', ');
const STATUSES = [['', 'All'], ['active', 'Active'], ['suspended', 'Suspended']];

const StatusPill = ({ status }) => status === 'suspended'
    ? <span className="px-2 py-0.5 rounded-md bg-error-muted text-error text-xs font-semibold">Suspended</span>
    : null;

/** One user: details, their posts and taps, and suspend / delete. */
const UserSheet = ({ id, onClose, onChanged }) => {
    const { t } = useLanguage();
    const [data, setData] = useState(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!id) return;
        setData(null);
        api.get(`/admin/people/${id}`).then((r) => setData(r.data)).catch(() => { toast.error('Could not load the user'); onClose(); });
    }, [id, onClose]);

    const setStatus = async (status) => {
        setBusy(true);
        try {
            const r = await api.put(`/admin/people/${id}/status`, { status });
            setData((d) => ({ ...d, user: r.data }));
            onChanged({ _id: id, accountStatus: r.data.accountStatus });
            toast.success(status === 'suspended' ? 'User suspended' : 'User active again');
        } catch (e) {
            toast.error(e.response?.data?.msg || 'Could not update the user');
        } finally { setBusy(false); }
    };

    const remove = async () => {
        if (!window.confirm(`Delete ${data.user.name} and all their posts? This cannot be undone.`)) return;
        setBusy(true);
        try {
            await api.delete(`/admin/users/${id}`);
            toast.success('User deleted');
            onChanged({ _id: id, deleted: true });
            onClose();
        } catch (e) {
            toast.error(e.response?.data?.msg || 'Could not delete the user');
            setBusy(false);
        }
    };

    const u = data?.user;
    return (
        <BottomSheet open={Boolean(id)} onClose={onClose} title={u?.name || 'User'}
            footer={u && (
                <div className="grid grid-cols-2 gap-2">
                    {u.accountStatus === 'suspended'
                        ? <Button variant="secondary" disabled={busy} onClick={() => setStatus('active')}><CheckCircle2 size={18} strokeWidth={1.75} /> Unsuspend</Button>
                        : <Button variant="secondary" disabled={busy} onClick={() => setStatus('suspended')}><Ban size={18} strokeWidth={1.75} /> Suspend</Button>}
                    <Button variant="danger" disabled={busy} onClick={remove}><Trash2 size={18} strokeWidth={1.75} /> Delete</Button>
                </div>
            )}>
            {!data ? (
                <div className="space-y-3"><Skeleton className="h-5 w-1/2" /><Skeleton className="h-5 w-2/3" /><Skeleton className="h-24 rounded-xl" /></div>
            ) : (
                <div className="space-y-5">
                    <div className="space-y-1.5 text-base">
                        <a href={`tel:${u.phone}`} className="flex items-center gap-2 text-primary font-semibold"><Phone size={18} strokeWidth={1.75} /> {u.phone || '—'}</a>
                        {place(u) && <p className="flex items-center gap-2 text-text-secondary"><MapPin size={18} strokeWidth={1.75} /> {place(u)}</p>}
                        <p className="text-sm text-text-tertiary">Joined {date(u.createdAt)} · {u.role} <StatusPill status={u.accountStatus} /></p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                        {[['Posts', data.posts.length], ['WhatsApp', data.taps.whatsapp], ['Calls', data.taps.call]].map(([k, v]) => (
                            <div key={k} className="rounded-lg bg-surface-1 py-2.5">
                                <p className="text-xl font-bold text-text-primary tabular-nums">{nf.format(v)}</p>
                                <p className="text-xs text-text-tertiary">{k}</p>
                            </div>
                        ))}
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-text-secondary mb-2">Posts</h3>
                        {data.posts.length === 0 ? <p className="text-text-tertiary">No posts.</p> : (
                            <ul className="divide-y divide-border">
                                {data.posts.map((p) => (
                                    <li key={p._id}>
                                        <Link to={postPath(p.kind, p._id)} className="flex items-center gap-3 py-2.5">
                                            <img src={p.cover ? cdnImage(p.cover, 96) : placeholderFor(p.category)} alt="" width="44" height="44" className="w-11 h-11 rounded-md object-cover bg-surface-1 shrink-0" />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-medium text-text-primary">{p.title}</span>
                                                <span className="block text-sm text-text-tertiary">{p.kind === 'buy' ? 'Wants to buy' : 'Selling'} · {categoryLabel(t, p.category)} · ₹{nf.format(p.price || 0)}</span>
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            )}
        </BottomSheet>
    );
};

/** Searchable list of every user with their posts and contact taps. */
const AdminUsers = () => {
    const [search, setSearch] = useState('');
    const [query, setQuery] = useState('');
    const [status, setStatus] = useState('');
    const [items, setItems] = useState([]);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [openId, setOpenId] = useState(null);
    const reqId = useRef(0);

    useEffect(() => { const tm = setTimeout(() => setQuery(search.trim()), 350); return () => clearTimeout(tm); }, [search]);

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

    const onChanged = useCallback((change) => {
        setItems((prev) => change.deleted ? prev.filter((u) => u._id !== change._id) : prev.map((u) => (u._id === change._id ? { ...u, ...change } : u)));
        if (change.deleted) setTotal((n) => n - 1);
    }, []);
    const close = useCallback(() => setOpenId(null), []);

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
                {STATUSES.map(([v, label]) => <Chip key={v} selected={status === v} onClick={() => setStatus(v)}>{label}</Chip>)}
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
                                <button type="button" onClick={() => setOpenId(u._id)}
                                    className="w-full text-left px-4 py-3 hover:bg-surface-1 transition-colors md:grid md:grid-cols-[2fr_1.3fr_1.5fr_1fr_.6fr_.6fr] md:gap-3 md:items-center">
                                    <span className="flex items-center gap-2 min-w-0">
                                        <span className="font-semibold text-text-primary truncate">{u.name || '—'}</span>
                                        <StatusPill status={u.accountStatus} />
                                    </span>
                                    <span className="block text-sm text-text-secondary md:text-base">{u.phone}</span>
                                    <span className="hidden md:block text-text-secondary truncate">{place(u) || '—'}</span>
                                    <span className="hidden md:block text-text-secondary">{date(u.createdAt)}</span>
                                    <span className="hidden md:block text-right tabular-nums">{u.posts ?? 0}</span>
                                    <span className="hidden md:block text-right tabular-nums">{u.taps ?? 0}</span>
                                    {/* Phones: one quiet summary line */}
                                    <span className="md:hidden block text-sm text-text-tertiary truncate">
                                        {[place(u), `${u.posts ?? 0} posts`, `${u.taps ?? 0} taps`].filter(Boolean).join(' · ')}
                                    </span>
                                </button>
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

            <UserSheet id={openId} onClose={close} onChanged={onChanged} />
        </div>
    );
};

export default AdminUsers;
