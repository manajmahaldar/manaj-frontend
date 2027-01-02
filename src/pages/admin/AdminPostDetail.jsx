import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Eye, Heart, UsersRound, Phone, Pencil, ExternalLink, Trash2, WifiOff, Flag } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { WhatsAppIcon } from '../../components/common/ContactButtons';
import { categoryLabel, cdnImage, formatPrice, formatQuantity, placeholderFor, postPath } from '../../utils/postOptions';
import { Button, Card, EmptyState, Skeleton } from '../../components/ui';
import AdminPostEditor from './AdminPostEditor';
import {
    BackLink, ConfirmSheet, Facts, Figures, PagedCard, PhoneLink, Pill, POST_STATUS, StatusPill, USER_STATUS,
    adminPostPath, adminUserPath, formatDate, formatDateTime, nf,
} from './adminUi';

const plural = (n, one, many) => `${nf.format(n)} ${n === 1 ? one : many}`;

/** One line of "who viewed" / "who contacted": name and phone, then the time. */
const PersonRow = ({ item, badge }) => (
    <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
            <p className="font-semibold text-text-primary truncate">
                {item.userId
                    ? <Link to={adminUserPath(item.userId)} className="hover:text-primary hover:underline underline-offset-2">{item.name || 'No name yet'}</Link>
                    : item.guest ? 'Guest' : 'Deleted user'}
            </p>
            <p className="text-sm">{item.guest ? <span className="text-text-tertiary">Not signed in</span> : <PhoneLink phone={item.phone} fallback="No phone" />}</p>
        </div>
        <div className="text-right shrink-0">
            {badge}
            <time dateTime={item.at} className="block text-sm text-text-secondary tabular-nums">{formatDateTime(item.at)}</time>
        </div>
    </div>
);

/** Everything about one post: status, numbers, details, who viewed and who contacted. */
const AdminPostDetail = () => {
    const { kind, id } = useParams();
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [editing, setEditing] = useState(false);
    const [busy, setBusy] = useState(false);
    const [confirm, setConfirm] = useState(null);

    const url = `/admin/all-posts/${kind}/${id}`;
    const load = useCallback(async () => {
        setError('');
        try { setData((await api.get(url)).data); }
        catch (e) { setError(e.response?.status === 404 ? 'This post no longer exists' : 'Could not load the post'); }
    }, [url]);
    useEffect(() => { setData(null); load(); }, [load]);

    const closeEditor = useCallback(() => setEditing(false), []);
    const closeConfirm = useCallback(() => setConfirm(null), []);

    const setStatus = async (status) => {
        setBusy(true);
        try {
            const r = await api.put(`${url}/status`, { status });
            setData((d) => ({ ...d, post: { ...d.post, ...r.data } }));
            toast.success(status === 'approved' ? 'Post is active' : `Post is ${POST_STATUS[status].label.toLowerCase()}. Buyers can't see it.`);
        } catch (e) { toast.error(e.response?.data?.msg || 'Could not change the status'); }
        finally { setBusy(false); }
    };

    const onSaved = (post) => {
        setEditing(false);
        if (post.kind !== kind) navigate(adminPostPath(post.kind, id), { replace: true });
        else setData((d) => ({ ...d, post }));
    };

    const askDelete = () => setConfirm({
        title: 'Delete this post?', label: 'Delete post', danger: true,
        text: `"${data.post.title}" will be removed for good. To hide it for now, set it to On hold or Inactive instead.`,
        run: async () => {
            try {
                await api.delete(kind === 'buy' ? `/admin/posts/${id}` : `/admin/listings/${id}`);
                toast.success('Post deleted');
                navigate('/admin/dashboard/posts', { replace: true });
            } catch (e) { toast.error(e.response?.data?.msg || 'Could not delete the post'); }
        },
    });

    if (error) {
        return (
            <div className="space-y-4">
                <BackLink to="/admin/dashboard/posts">Posts</BackLink>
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

    const { post, stats } = data;
    const { owner } = post;
    const call = post.callNumber || post.phoneNumber || owner?.phone;
    const unlogged = stats.views - stats.loggedViews;
    const pin = post.location?.coordinates;

    return (
        <div className="space-y-4">
            <BackLink to="/admin/dashboard/posts">Posts</BackLink>

            <Card className="md:p-5">
                <div className="flex gap-4">
                    <img src={post.photos?.[0] ? cdnImage(post.photos[0], 240) : placeholderFor(post.category)} alt="" width="96" height="96"
                        className="w-20 h-20 md:w-24 md:h-24 rounded-xl object-cover bg-surface-1 shrink-0" />
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <StatusPill of={POST_STATUS} status={post.status} />
                            <Pill className="bg-primary-muted text-primary">{kind === 'buy' ? 'Wants to buy' : 'Selling'}</Pill>
                            {post.isFlagged && <Pill className="bg-error-muted text-error gap-1"><Flag size={12} /> Flagged</Pill>}
                        </div>
                        <h1 className="mt-1.5 text-xl md:text-2xl font-bold text-text-primary break-words">{post.title}</h1>
                        <p className="text-base text-text-secondary">{formatPrice(t, 'en', post.amount, post.priceUnit, post.category)}</p>
                    </div>
                </div>

                <div className="mt-4 pt-4 border-t border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="grid grid-cols-3 p-1 rounded-lg bg-surface-1 lg:w-80" role="radiogroup" aria-label="Post status">
                        {Object.entries(POST_STATUS).map(([value, { label }]) => {
                            const on = post.status === value;
                            return (
                                <button key={value} type="button" role="radio" aria-checked={on} disabled={busy} onClick={() => !on && setStatus(value)}
                                    className={`h-11 rounded-md text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${on ? 'bg-white text-text-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}>
                                    {label}
                                </button>
                            );
                        })}
                    </div>
                    <div className="flex gap-2">
                        <Button className="flex-1 lg:flex-none" onClick={() => setEditing(true)}><Pencil size={18} strokeWidth={1.75} /> Edit post</Button>
                        <Button variant="secondary" to={postPath(kind, id)} aria-label="Open the post page" title="Open the post page" className="!px-3.5"><ExternalLink size={20} strokeWidth={1.75} /></Button>
                        <Button variant="danger" onClick={askDelete} aria-label="Delete post" title="Delete post" className="!px-3.5"><Trash2 size={20} strokeWidth={1.75} /></Button>
                    </div>
                </div>
                {owner?.accountStatus === 'suspended' && (
                    <p className="mt-3 text-sm text-error">Hidden from buyers because this user is inactive.</p>
                )}
            </Card>

            <Figures items={[
                { label: 'Views', value: stats.views, icon: Eye, note: stats.guestViews > 0 && `${plural(stats.guestViews, 'guest view', 'guest views')}` },
                { label: 'People who viewed', value: stats.uniqueViewers, icon: UsersRound, note: 'signed in' },
                { label: 'Favourites', value: stats.favorites || 0, icon: Heart, note: 'people who saved it' },
                { label: 'Call taps', value: stats.call, icon: Phone },
                { label: 'WhatsApp taps', value: stats.whatsapp, icon: () => <WhatsAppIcon size={15} />, note: stats.uniqueContacts > 0 && `${plural(stats.uniqueContacts, 'person', 'people')} contacted` },
            ]} />

            <div className="grid lg:grid-cols-2 gap-4 items-start">
                <PagedCard title="Who viewed" url={`${url}/views`} empty={unlogged > 0 ? 'No visitor details yet.' : 'Nobody has opened this post yet.'}
                    render={(v) => <PersonRow item={v} />} />
                <PagedCard title="Who contacted" url={`${url}/clicks`} empty="Nobody has tapped Call or WhatsApp yet."
                    render={(c) => (
                        <PersonRow item={c} badge={(
                            <span className={`inline-flex items-center gap-1 text-sm font-semibold ${c.type === 'whatsapp' ? 'text-whatsapp-dark' : 'text-primary'}`}>
                                {c.type === 'whatsapp' ? <WhatsAppIcon size={14} /> : <Phone size={14} />} {c.type === 'whatsapp' ? 'WhatsApp' : 'Call'}
                            </span>
                        )} />
                    )} />
            </div>
            {unlogged > 0 && (
                <p className="text-sm text-text-tertiary">
                    {plural(unlogged, 'earlier view was', 'earlier views were')} counted before visitor details were recorded, so {unlogged === 1 ? 'it is' : 'they are'} not in the list.
                </p>
            )}

            <div className="grid lg:grid-cols-2 gap-4 items-start">
                <Card>
                    <h2 className="text-base font-semibold text-text-primary mb-1">Post details</h2>
                    <Facts rows={[
                        ['Category', categoryLabel(t, post.category)],
                        [kind === 'buy' ? 'Needs' : 'Quantity', formatQuantity(t, 'en', post.stockQty, post.quantityUnit, post.category)],
                        ['Old price', post.mrp > 0 && `₹${nf.format(post.mrp)}`],
                        ['Size / grade', post.size],
                        ['Minimum order', formatQuantity(t, 'en', post.minOrder, post.quantityUnit, post.category)],
                        [kind === 'buy' ? 'Needed by' : 'Available from', post.when && formatDate(post.when)],
                        ['Details', post.details && <span className="whitespace-pre-line">{post.details}</span>],
                        ['Place', [post.village, post.policeStation !== post.village && post.policeStation, post.localDistrict, post.district].filter(Boolean).join(', ')],
                        ['Map', pin?.length === 2 && <a className="font-medium text-primary hover:underline" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${pin[1]},${pin[0]}`}>Open in Maps</a>],
                        ['Posted', formatDateTime(post.createdAt)],
                        ['Flagged for', post.isFlagged && post.fraudReason],
                    ]} />
                    {post.photos?.length > 1 && (
                        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
                            {post.photos.map((p) => <img key={p} src={cdnImage(p, 240)} alt="" loading="lazy" className="w-20 h-20 rounded-lg object-cover bg-surface-1 shrink-0" />)}
                        </div>
                    )}
                </Card>
                <Card>
                    <h2 className="text-base font-semibold text-text-primary mb-1">Contact and owner</h2>
                    <Facts rows={[
                        ['Call number', <PhoneLink key="c" phone={call} />],
                        ['WhatsApp', <PhoneLink key="w" phone={post.whatsappNumber || call} />],
                        ['Posted by', owner ? <Link to={adminUserPath(owner._id)} className="font-semibold text-primary hover:underline underline-offset-2">{owner.name || 'No name yet'}</Link> : 'Deleted user'],
                        ['Login phone', owner && <PhoneLink phone={owner.phone} />],
                        ['Account', owner && <StatusPill of={USER_STATUS} status={owner.accountStatus} />],
                    ]} />
                </Card>
            </div>

            {editing && <AdminPostEditor post={post} onClose={closeEditor} onSaved={onSaved} />}
            <ConfirmSheet action={confirm} onClose={closeConfirm} />
        </div>
    );
};

export default AdminPostDetail;
