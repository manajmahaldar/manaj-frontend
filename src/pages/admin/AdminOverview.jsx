import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Users, UserPlus, Store, PhoneCall, RefreshCw, WifiOff } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { categoryLabel, CATEGORIES } from '../../utils/postOptions';
import { Card, Skeleton, EmptyState, Button } from '../../components/ui';

const nf = new Intl.NumberFormat('en-IN');
const short = (day) => new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const Tile = ({ icon: Icon, label, value, sub, to }) => {
    const body = (
        <Card className="h-full hover:border-border-strong transition-colors">
            <div className="flex items-center gap-2 text-text-tertiary">
                <Icon size={18} strokeWidth={1.75} />
                <span className="text-sm">{label}</span>
            </div>
            <p className="mt-2 text-3xl font-bold text-text-primary tabular-nums">{nf.format(value)}</p>
            {sub && <p className="mt-1 text-sm text-text-secondary">{sub}</p>}
        </Card>
    );
    return to ? <Link to={to} className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{body}</Link> : body;
};

/** Admin home: a few clear numbers, one chart, posts by category, top places. */
const AdminOverview = () => {
    const { t } = useLanguage();
    const [data, setData] = useState(null);
    const [error, setError] = useState(false);

    const load = useCallback(async () => {
        setError(false);
        try {
            const res = await api.get('/admin/overview');
            setData(res.data);
        } catch {
            setError(true);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    if (error) {
        return <EmptyState icon={WifiOff} title="Could not load the overview" action={<Button variant="secondary" onClick={load}>Try again</Button>} />;
    }

    if (!data) {
        return (
            <div className="space-y-4" aria-busy="true">
                <Skeleton className="h-8 w-40" />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
                <Skeleton className="h-72 rounded-xl" />
            </div>
        );
    }

    const maxCat = Math.max(1, ...data.posts.byCategory.map((c) => c.sell + c.buy));
    const taps30 = data.taps.d30.whatsapp + data.taps.d30.call;
    const waShare = taps30 ? Math.round((data.taps.d30.whatsapp / taps30) * 100) : 0;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
                <h1 className="text-2xl font-bold text-text-primary">Overview</h1>
                <button type="button" onClick={() => { setData(null); load(); }} aria-label="Refresh"
                    className="w-10 h-10 rounded-lg border border-border-strong bg-white flex items-center justify-center text-text-secondary hover:bg-surface-1">
                    <RefreshCw size={18} strokeWidth={1.75} />
                </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <Tile icon={Users} label="Users" value={data.users.total} sub={`${nf.format(data.users.d30)} joined in 30 days`} to="/admin/dashboard/users" />
                <Tile icon={UserPlus} label="New today" value={data.users.today} sub={`${nf.format(data.users.d7)} this week`} />
                <Tile icon={Store} label="Live posts" value={data.posts.sell + data.posts.buy} sub={`${nf.format(data.posts.sell)} sell · ${nf.format(data.posts.buy)} buy`} to="/admin/dashboard/posts" />
                <Tile icon={PhoneCall} label="Contact taps (30d)" value={taps30} sub={`${waShare}% WhatsApp · ${nf.format(data.taps.d7.whatsapp + data.taps.d7.call)} this week`} />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <Card>
                    <p className="text-sm text-text-tertiary">People who posted</p>
                    <p className="mt-1 text-2xl font-bold text-text-primary tabular-nums">{nf.format(data.sellers)}</p>
                </Card>
                <Card>
                    <p className="text-sm text-text-tertiary">People who contacted a seller</p>
                    <p className="mt-1 text-2xl font-bold text-text-primary tabular-nums">{nf.format(data.buyers)}</p>
                </Card>
            </div>

            <Card>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                    <h2 className="text-lg font-semibold text-text-primary">Last 30 days</h2>
                    <div className="flex gap-4 text-sm text-text-secondary">
                        <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-primary rounded" /> New users</span>
                        <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-accent rounded" /> New posts</span>
                    </div>
                </div>
                <div className="h-56 md:h-64 -ml-3">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={data.series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                            <CartesianGrid stroke="#E9ECEC" vertical={false} />
                            <XAxis dataKey="day" tickFormatter={short} tick={{ fontSize: 12, fill: '#76817F' }} tickLine={false} axisLine={false} minTickGap={24} />
                            <YAxis allowDecimals={false} width={32} tick={{ fontSize: 12, fill: '#76817F' }} tickLine={false} axisLine={false} />
                            <Tooltip labelFormatter={short} contentStyle={{ borderRadius: 12, border: '1px solid #E3E7E6', fontSize: 14 }} />
                            <Line type="monotone" dataKey="users" name="New users" stroke="#0E6B68" strokeWidth={2} dot={false} isAnimationActive={false} />
                            <Line type="monotone" dataKey="posts" name="New posts" stroke="#A1620C" strokeWidth={2} dot={false} isAnimationActive={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </Card>

            <div className="grid md:grid-cols-2 gap-3">
                <Card>
                    <h2 className="text-lg font-semibold text-text-primary mb-3">Live posts by category</h2>
                    <ul className="space-y-3">
                        {data.posts.byCategory.map((c) => (
                            <li key={c.category}>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-text-primary font-medium">{categoryLabel(t, c.category) || CATEGORIES.find((x) => x.id === c.category)?.label}</span>
                                    <span className="text-text-secondary tabular-nums">{c.sell} sell · {c.buy} buy</span>
                                </div>
                                <div className="h-2 rounded-full bg-surface-1 flex overflow-hidden">
                                    <span className="bg-primary" style={{ width: `${(c.sell / maxCat) * 100}%` }} />
                                    <span className="bg-primary-light/50" style={{ width: `${(c.buy / maxCat) * 100}%` }} />
                                </div>
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card>
                    <h2 className="text-lg font-semibold text-text-primary mb-3">Top places</h2>
                    {data.places.length === 0 ? (
                        <p className="text-text-secondary">No locations yet.</p>
                    ) : (
                        <ul className="divide-y divide-border">
                            {data.places.map((p) => (
                                <li key={`${p.district}-${p.state}`} className="py-2.5 flex justify-between gap-3">
                                    <span className="text-text-primary">{p.district}<span className="text-text-tertiary">, {p.state}</span></span>
                                    <span className="text-text-secondary tabular-nums">{nf.format(p.users)} users</span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="mt-4 pt-3 border-t border-border text-sm text-text-secondary">
                        All time: {nf.format(data.taps.all.whatsapp)} WhatsApp · {nf.format(data.taps.all.call)} calls
                        {data.users.suspended > 0 && <> · {nf.format(data.users.suspended)} suspended users</>}
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default AdminOverview;
