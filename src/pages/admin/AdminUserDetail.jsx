import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Ban, CheckCircle2, Eye, Package, Phone, Trash2, WifiOff } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { WhatsAppIcon } from '../../components/common/ContactButtons';
import { cdnImage, formatPrice, placeholderFor } from '../../utils/postOptions';
import { Button, Card, EmptyState, Skeleton } from '../../components/ui';
import {
    BackLink, ConfirmSheet, Facts, Figures, PagedCard, PhoneLink, POST_STATUS, StatusPill, USER_STATUS,
    adminPostPath, formatDate, formatDateTime, nf,
} from './adminUi';

const Thumb = ({ post }) => (
    <img src={post?.cover ? cdnImage(post.cover, 96) : placeholderFor(post?.category)} alt="" width="44" height="44" loading="lazy"
        className="w-11 h-11 rounded-md object-cover bg-surface-1 shrink-0" />
);

const ActivityRow = ({ item }) => {
    const body = (
        <>
            <Thumb post={item.post} />
            <span className="min-w-0 flex-1">
                <span className="block font-medium text-text-primary truncate">{item.post?.title || 'Deleted post'}</span>
                <span className="block text-sm text-text-tertiary tabular-nums">{formatDateTime(item.at)}</span>
            </span>
            {item.type && (
                <span className={`inline-flex items-center gap-1 text-sm font-semibold shrink-0 ${item.type === 'whatsapp' ? 'text-whatsapp-dark' : 'text-primary'}`}>
                    {item.type === 'whatsapp' ? <WhatsAppIcon size={14} /> : <Phone size={14} />} {item.type === 'whatsapp' ? 'WhatsApp' : 'Call'}
                </span>
            )}
        </>
    );
    return item.post
        ? <Link to={adminPostPath(item.post.kind, item.post._id)} className="flex items-center gap-3 group">{body}</Link>
        : <div className="flex items-center gap-3">{body}</div>;
};

/** One user: profile, their posts, what they viewed and contacted, and account control. */
const AdminUserDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [confirm, setConfirm] = useState(null);
    const closeConfirm = useCallback(() => setConfirm(null), []);

    const load = useCallback(async () => {
        setError('');
        try { setData((await api.get(`/admin/people/${id}`)).data); }
        catch (e) { setError(e.response?.status === 404 ? 'This user no longer exists' : 'Could not load the user'); }
    }, [id]);
    useEffect(() => { setData(null); load(); }, [load]);

    const setStatus = async (status) => {
        try {
            const r = await api.put(`/admin/people/${id}/status`, { status });
            setData((d) => ({ ...d, user: { ...d.user, ...r.data } }));
            toast.success(status === 'active' ? 'User is active again' : 'User deactivated');
        } catch (e) { toast.error(e.response?.data?.msg || 'Could not update the user'); }
    };

    if (error) {
        return (
            <div className="space-y-4">
                <BackLink to="/admin/dashboard/users">Users</BackLink>
                <EmptyState icon={WifiOff} title={error} action={<Button variant="secondary" onClick={load}>Try again</Button>} />
            </div>
        );
    }
    if (!data) {
        return (
            <div className="space-y-4" aria-busy="true">
                <Skeleton className="h-6 w-20" /><Skeleton className="h-28 rounded-xl" /><Skeleton className="h-24 rounded-xl" /><Skeleton className="h-64 rounded-xl" />
            </div>
        );
    }

    const { user: u, posts, postCount, taps, views } = data;
    const name = u.name || 'No name yet';
    const inactive = u.accountStatus === 'suspended';
    const isAdmin = u.role === 'admin';

    const askDeactivate = () => setConfirm({
        title: `Deactivate ${name}?`, label: 'Deactivate',
        text: 'They are signed out and cannot log in, and buyers stop seeing their posts. You can reactivate them at any time and everything comes back.',
        run: () => setStatus('suspended'),
    });
    const askDelete = () => setConfirm({
        title: `Delete ${name}?`, label: 'Delete user', danger: true,
        text: `This permanently deletes the account and ${postCount === 1 ? 'its 1 post' : `all ${nf.format(postCount)} posts`}. It cannot be undone, and the same phone number could sign up again as a new user. To block someone, deactivate them instead.`,
        run: async () => {
            try {
                await api.delete(`/admin/users/${id}`);
                toast.success('User deleted');
                navigate('/admin/dashboard/users', { replace: true });
            } catch (e) { toast.error(e.response?.data?.msg || 'Could not delete the user'); }
        },
    });

    return (
        <div className="space-y-4">
            <BackLink to="/admin/dashboard/users">Users</BackLink>

            <Card className="md:p-5 flex flex-col lg:flex-row lg:items-center gap-4">
                <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="w-16 h-16 rounded-full bg-primary-muted text-primary flex items-center justify-center text-2xl font-bold overflow-hidden shrink-0">
                        {u.profilePicture ? <img src={cdnImage(u.profilePicture, 160)} alt="" className="w-full h-full object-cover" /> : name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <h1 className="text-xl md:text-2xl font-bold text-text-primary break-words">{name}</h1>
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><PhoneLink phone={u.phone} fallback="No phone" /> <StatusPill of={USER_STATUS} status={u.accountStatus} /></p>
                    </div>
                </div>
                {!isAdmin && (
                    <div className="grid grid-cols-2 gap-2 lg:flex">
                        {inactive
                            ? <Button onClick={() => setStatus('active')}><CheckCircle2 size={18} strokeWidth={1.75} /> Reactivate</Button>
                            : <Button variant="secondary" onClick={askDeactivate}><Ban size={18} strokeWidth={1.75} /> Deactivate</Button>}
                        <Button variant="danger" onClick={askDelete}><Trash2 size={18} strokeWidth={1.75} /> Delete</Button>
                    </div>
                )}
            </Card>

            <Figures items={[
                { label: 'Posts', value: postCount, icon: Package },
                { label: 'Posts viewed', value: views, icon: Eye },
                { label: 'Call taps', value: taps.call, icon: Phone },
                { label: 'WhatsApp taps', value: taps.whatsapp, icon: () => <WhatsAppIcon size={15} /> },
            ]} />

            <div className="grid lg:grid-cols-2 gap-4 items-start">
                <Card>
                    <h2 className="text-base font-semibold text-text-primary mb-1">Profile</h2>
                    <Facts rows={[
                        ['Place', [u.policeStation, u.localDistrict, u.district].filter(Boolean).join(', ') || '—'],
                        ['Joined', formatDate(u.createdAt)],
                        ['Last login', u.lastLogin ? formatDateTime(u.lastLogin) : 'Not recorded'],
                        ['Role', <span key="r" className="capitalize">{u.role.replace('_', ' ')}</span>],
                        ['Email', u.email],
                        ['Usual call number', u.defaultCallNumber && <PhoneLink phone={u.defaultCallNumber} />],
                        ['Usual WhatsApp', u.defaultWhatsappNumber && <PhoneLink phone={u.defaultWhatsappNumber} />],
                    ]} />
                </Card>

                <Card padded={false} className="overflow-hidden">
                    <div className="flex items-baseline justify-between px-4 py-3 border-b border-border">
                        <h2 className="text-base font-semibold text-text-primary">Their posts</h2>
                        <span className="text-sm text-text-tertiary tabular-nums">{posts.length < postCount ? `latest ${posts.length} of ${nf.format(postCount)}` : nf.format(postCount)}</span>
                    </div>
                    {posts.length === 0 ? <p className="px-4 py-6 text-sm text-text-tertiary">This user has not posted anything.</p> : (
                        <ul className="divide-y divide-border max-h-[26rem] overflow-y-auto">
                            {posts.map((p) => (
                                <li key={p._id}>
                                    <Link to={adminPostPath(p.kind, p._id)} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-1 transition-colors">
                                        <Thumb post={p} />
                                        <span className="min-w-0 flex-1">
                                            <span className="block font-medium text-text-primary truncate">{p.title}</span>
                                            <span className="block text-sm text-text-tertiary truncate">
                                                {p.kind === 'buy' ? 'Wants to buy' : 'Selling'} · {formatPrice(t, 'en', p.price, p.priceUnit, p.category)} · {nf.format(p.views)} views
                                            </span>
                                        </span>
                                        <StatusPill of={POST_STATUS} status={p.status} />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                <PagedCard title="Posts they viewed" url={`/admin/people/${id}/activity`} params={{ type: 'views' }}
                    empty="No views recorded yet." render={(i) => <ActivityRow item={i} />} />
                <PagedCard title="Posts they contacted" url={`/admin/people/${id}/activity`} params={{ type: 'contacts' }}
                    empty="They have not tapped Call or WhatsApp yet." render={(i) => <ActivityRow item={i} />} />
            </div>

            <ConfirmSheet action={confirm} onClose={closeConfirm} />
        </div>
    );
};

export default AdminUserDetail;
