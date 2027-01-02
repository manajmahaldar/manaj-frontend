/** Small pieces shared by the admin Posts and Users screens. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../../utils/api';
import { Button, BottomSheet, Card, Skeleton } from '../../components/ui';

export const nf = new Intl.NumberFormat('en-IN');
const IST = { timeZone: 'Asia/Kolkata' };
export const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { ...IST, day: 'numeric', month: 'short', year: 'numeric' });
/** "21 Dec, 8:49 am" in Indian time, with the year when it is not this year. */
export const formatDateTime = (d) => {
    const at = new Date(d);
    const year = at.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {};
    return at.toLocaleString('en-IN', { ...IST, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', ...year });
};

// Stored post status → what people see. The backend shows only "approved" to the public.
export const POST_STATUS = {
    approved: { label: 'Active', pill: 'bg-success-muted text-success' },
    pending: { label: 'On hold', pill: 'bg-accent-muted text-accent' },
    rejected: { label: 'Inactive', pill: 'bg-surface-2 text-text-secondary' },
};
export const USER_STATUS = {
    active: { label: 'Active', pill: 'bg-success-muted text-success' },
    suspended: { label: 'Inactive', pill: 'bg-error-muted text-error' },
    pending: { label: 'Not verified', pill: 'bg-accent-muted text-accent' },
};

export const Pill = ({ className = '', children }) => (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold shrink-0 ${className}`}>{children}</span>
);
export const StatusPill = ({ of, status }) => {
    const s = of[status];
    return s ? <Pill className={s.pill}>{s.label}</Pill> : null;
};

export const adminPostPath = (kind, id) => `/admin/dashboard/posts/${kind}/${id}`;
export const adminUserPath = (id) => `/admin/dashboard/users/${id}`;

export const BackLink = ({ to, children }) => (
    <Link to={to} className="inline-flex items-center gap-1.5 h-10 -ml-1 px-1 rounded-md text-sm font-semibold text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <ArrowLeft size={18} strokeWidth={1.75} /> {children}
    </Link>
);

/** A row of numbers divided by hairlines. */
export const Figures = ({ items }) => (
    <Card padded={false} className="overflow-hidden">
        <dl className={`grid grid-cols-2 gap-px bg-border ${items.length === 5 ? 'md:grid-cols-5 max-md:[&>:first-child]:col-span-2' : 'md:grid-cols-4'}`}>
            {items.map(({ label, value, note, icon: Icon }) => (
                <div key={label} className="bg-white px-4 py-3.5">
                    <dt className="flex items-center gap-1.5 text-sm text-text-tertiary">{Icon && <Icon size={16} strokeWidth={1.75} />} {label}</dt>
                    <dd className="mt-1 text-2xl font-bold text-text-primary tabular-nums">{nf.format(value)}</dd>
                    {note && <dd className="text-xs text-text-tertiary">{note}</dd>}
                </div>
            ))}
        </dl>
    </Card>
);

/** Label / value rows; empty values are left out. */
export const Facts = ({ rows }) => (
    <dl className="divide-y divide-border">
        {rows.filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== false).map(([k, v]) => (
            <div key={k} className="py-2.5 grid grid-cols-[8.5rem_1fr] gap-3">
                <dt className="text-sm text-text-tertiary">{k}</dt>
                <dd className="text-base text-text-primary min-w-0 break-words">{v}</dd>
            </div>
        ))}
    </dl>
);

export const PhoneLink = ({ phone, fallback = '—' }) => (phone
    ? <a href={`tel:+91${String(phone).slice(-10)}`} className="font-medium text-primary tabular-nums hover:underline underline-offset-2">{phone}</a>
    : <span className="text-text-tertiary">{fallback}</span>);

/**
 * A titled list that loads page by page, newest first.
 * @param {string} url       returns { items, total, page, hasMore }
 * @param {(item) => node} render  the inside of one row
 */
export const PagedCard = ({ title, url, params, render, empty }) => {
    const [items, setItems] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [state, setState] = useState('loading'); // loading | ready | error
    const reqId = useRef(0);
    const key = JSON.stringify(params || {});

    const load = useCallback(async (p) => {
        const id = ++reqId.current;
        setState('loading');
        if (p === 1) setItems([]);
        try {
            const { data } = await api.get(url, { params: { ...JSON.parse(key), page: p, limit: 15 } });
            if (id !== reqId.current) return;
            setItems((prev) => (p === 1 ? data.items : [...prev, ...data.items.filter((x) => !prev.some((y) => y._id === x._id))]));
            setTotal(data.total); setHasMore(data.hasMore); setPage(p); setState('ready');
        } catch { if (id === reqId.current) setState('error'); }
    }, [url, key]);

    useEffect(() => { load(1); }, [load]);

    return (
        <Card padded={false} className="overflow-hidden">
            <div className="flex items-baseline justify-between gap-3 px-4 py-3 border-b border-border">
                <h2 className="text-base font-semibold text-text-primary">{title}</h2>
                {state !== 'error' && <span className="text-sm text-text-tertiary tabular-nums">{nf.format(total)}</span>}
            </div>
            <ul className="divide-y divide-border">
                {items.map((item) => <li key={item._id} className="px-4 py-3">{render(item)}</li>)}
                {state === 'loading' && [0, 1, 2].map((i) => (
                    <li key={`s${i}`} className="px-4 py-3 space-y-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-1/3" /></li>
                ))}
            </ul>
            {state === 'ready' && items.length === 0 && <p className="px-4 py-6 text-sm text-text-tertiary">{empty}</p>}
            {state === 'error' && (
                <div className="px-4 py-5 flex items-center justify-between gap-3 text-sm text-text-secondary">
                    Could not load this list. <Button size="sm" variant="secondary" onClick={() => load(items.length ? page + 1 : 1)}>Try again</Button>
                </div>
            )}
            {state === 'ready' && hasMore && (
                <div className="p-3 border-t border-border"><Button size="sm" variant="ghost" block onClick={() => load(page + 1)}>Show more</Button></div>
            )}
        </Card>
    );
};

/** "Are you sure" sheet. `action` is { title, text, label, danger, run } or null. */
export const ConfirmSheet = ({ action, onClose }) => {
    const [busy, setBusy] = useState(false);
    const go = async () => {
        setBusy(true);
        try { await action.run(); } finally { setBusy(false); onClose(); }
    };
    return (
        <BottomSheet open={Boolean(action)} onClose={onClose} title={action?.title}
            footer={action && (
                <div className="grid grid-cols-2 gap-2">
                    <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
                    <Button onClick={go} disabled={busy} className={action.danger ? '!bg-error hover:opacity-90' : ''}>{action.label}</Button>
                </div>
            )}>
            <p className="text-base text-text-secondary">{action?.text}</p>
        </BottomSheet>
    );
};
