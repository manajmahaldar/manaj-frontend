import { useState, useEffect, useContext, useRef } from 'react';
import { useParams, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Share2, MapPin, Clock, Package, Edit2, ShoppingBag, BadgeCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../../utils/api';
import { useLanguage } from '../../../context/LanguageContext';
import { AuthContext } from '../../../context/AuthContext';
import SEO from '../../../components/common/SEO';
import ContactButtons from '../../../components/common/ContactButtons';
import OrderModal from '../components/OrderModal';
import { SaveButton } from '../components/PostCard';
import { getProductCache, setProductCache } from '../../../utils/feedCache';
import { translateText } from '../../learning/utils/autoTranslate';
import {
    categoryLabel, placeholderFor, postTitle, formatPrice, formatQuantity, formatNumber, cdnImage, cdnSrcSet, timeAgo, toCardItem
} from '../../../utils/postOptions';

const previewToProduct = (preview, isSell) => {
    if (!preview) return null;
    const owner = preview.sellerName ? { name: preview.sellerName } : null;
    return {
        _id: preview._id,
        category: preview.category,
        subCategory: preview.subCategory || '',
        [isSell ? 'productName' : 'fishName']: preview.title,
        [isSell ? 'price' : 'buyingPrice']: preview.price,
        priceUnit: preview.priceUnit,
        [isSell ? 'quantity' : 'requiredQuantity']: preview.quantity,
        quantityUnit: preview.quantityUnit,
        size: preview.size || '',
        minOrder: preview.minOrder || null,
        photos: preview.cover ? [preview.cover] : [],
        district: preview.state || '',
        localDistrict: preview.district || '',
        createdAt: preview.createdAt,
        [isSell ? 'sellerId' : 'traderId']: owner,
        _isPreview: true,
    };
};

const ProductDetailSkeleton = () => (
    <div className="bg-white min-h-screen pb-28 md:pb-16 animate-pulse">
        <div className="max-w-[1100px] mx-auto md:px-4 md:pt-8 md:grid md:grid-cols-2 md:gap-10">
            <div className="aspect-[4/3] bg-surface-2 md:rounded-xl" />
            <div className="px-5 pt-5 md:px-0 md:pt-0 space-y-4">
                <div className="h-6 w-24 rounded-md bg-surface-2" />
                <div className="h-8 w-3/4 rounded-md bg-surface-2" />
                <div className="h-7 w-1/3 rounded-md bg-surface-2" />
                <div className="h-20 w-full rounded-xl bg-surface-2" />
                <div className="h-12 w-full rounded-xl bg-surface-2" />
            </div>
        </div>
    </div>
);

/** Swipeable photos (scroll-snap), fixed 4:3 box so nothing jumps. */
const Gallery = ({ photos, video, category, alt }) => {
    const [index, setIndex] = useState(0);
    const [failedUrls, setFailedUrls] = useState({});
    const [hiResLoaded, setHiResLoaded] = useState({});
    const track = useRef(null);
    const media = [
        ...(video ? [{ type: 'video', url: video }] : []),
        ...photos.map((url) => ({ type: 'image', url }))
    ];
    if (media.length === 0) media.push({ type: 'image', url: placeholderFor(category), local: true });

    const onScroll = () => {
        const el = track.current;
        if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
    };

    const markFailed = (url) => setFailedUrls((prev) => ({ ...prev, [url]: true }));

    return (
        <div className="relative bg-surface-2 md:rounded-xl md:overflow-hidden">
            <div ref={track} onScroll={onScroll} className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar aspect-[4/3]">
                {media.map((m, i) => {
                    const failed = failedUrls[m.url];
                    const useLocal = m.local || failed;
                    const src = failed ? placeholderFor(category) : (m.local ? m.url : cdnImage(m.url, 'detail'));
                    const srcSet = useLocal ? undefined : cdnSrcSet(m.url, ['card', 'detail', 'highRes']);
                    const thumbSrc = !useLocal && i === 0 ? cdnImage(m.url, 'thumbnail') : null;
                    return (
                        <div key={m.url} className="relative w-full h-full shrink-0 snap-center bg-surface-2">
                            {m.type === 'video' ? (
                                <video src={m.url} controls playsInline className="w-full h-full object-cover" />
                            ) : (
                                <>
                                    {thumbSrc && !hiResLoaded[m.url] && (
                                        <img
                                            src={thumbSrc}
                                            alt=""
                                            aria-hidden="true"
                                            className="absolute inset-0 w-full h-full object-cover blur-[2px] scale-[1.01]"
                                        />
                                    )}
                                    <img
                                        src={src}
                                        srcSet={srcSet}
                                        sizes={srcSet ? '(max-width: 768px) 100vw, 540px' : undefined}
                                        alt={alt}
                                        width={800}
                                        height={600}
                                        loading={i === 0 ? 'eager' : 'lazy'}
                                        fetchPriority={i === 0 ? 'high' : 'auto'}
                                        decoding="async"
                                        onLoad={() => setHiResLoaded((prev) => ({ ...prev, [m.url]: true }))}
                                        onError={() => markFailed(m.url)}
                                        className="relative w-full h-full object-cover"
                                    />
                                </>
                            )}
                        </div>
                    );
                })}
            </div>
            {media.length > 1 && (
                <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5 pointer-events-none">
                    {media.map((m, i) => (
                        <span key={m.url} className={`h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/60'}`} />
                    ))}
                </div>
            )}
        </div>
    );
};

const ProductDetails = () => {
    const { type, id } = useParams(); // 'selling' | 'buying'
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const { t, language } = useLanguage();
    const { user } = useContext(AuthContext);
    const isSell = type === 'selling';
    const kind = isSell ? 'sell' : 'buy';

    const [product, setProduct] = useState(() => (
        location.state?.product
        || getProductCache(kind, id)?.data
        || previewToProduct(location.state?.preview, isSell)
        || null
    ));
    const [loading, setLoading] = useState(!product);
    const [error, setError] = useState(null);
    const [description, setDescription] = useState('');
    const [ordering, setOrdering] = useState(false);
    const autoAction = ['call', 'whatsapp'].includes(searchParams.get('contact')) ? searchParams.get('contact') : undefined;

    useEffect(() => {
        let alive = true;
        const cached = getProductCache(kind, id);
        const preview = previewToProduct(location.state?.preview, isSell);
        if (cached?.data) {
            setProduct(cached.data);
            setLoading(false);
        } else if (preview) {
            setProduct(preview);
            setLoading(false);
        } else {
            setLoading(true);
        }
        setError(null);
        api.get(isSell ? `/listings/${id}` : `/posts/${id}`)
            .then((res) => {
                if (!alive) return;
                setProduct(res.data);
                setProductCache(kind, id, res.data);
            })
            .catch(() => { if (alive && !cached?.data && !preview) setError(t.noDataFound || 'Post not found'); })
            .finally(() => { if (alive) setLoading(false); });
        return () => { alive = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, type]);

    // Count one view per post per visit (the owner's own and admins' views are not counted)
    useEffect(() => {
        if (!product) return;
        const owner = isSell ? product.sellerId : product.traderId;
        if (user && (user.role === 'admin' || String(user._id || user.id) === String(owner?._id || owner))) return;
        // Per person, so signing in later still records who it was
        const key = `viewed:${kind}:${id}:${user?._id || user?.id || 'guest'}`;
        try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch { /* private mode */ }
        api.post('/feed/view', { kind, id }).catch(() => {});
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [product?._id]);

    // Show the description in the reader's language
    const rawDescription = product ? (isSell ? product.description : product.additionalRequirement) : '';
    useEffect(() => {
        if (!rawDescription) { setDescription(''); return undefined; }
        setDescription(rawDescription);
        if (language === 'en') return undefined;
        let alive = true;
        translateText(rawDescription, language).then((text) => { if (alive && text) setDescription(text); });
        return () => { alive = false; };
    }, [rawDescription, language]);

    if (loading && !product) return <ProductDetailSkeleton />;
    if (error && !product) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-6 text-center">
                <h2 className="text-xl font-bold text-text-primary">{error}</h2>
                <button onClick={() => navigate('/listings')} className="h-12 px-6 rounded-lg border border-border-strong font-semibold">
                    {t.feedBrowse || 'See other posts'}
                </button>
            </div>
        );
    }

    const owner = isSell ? product.sellerId : product.traderId;
    const ownerId = owner?._id || owner;
    const isOwner = Boolean(user) && String(user._id || user.id) === String(ownerId);
    const title = postTitle(t, product);
    const qty = formatQuantity(t, language, isSell ? product.quantity : product.requiredQuantity, product.quantityUnit, product.category);
    const price = isSell ? product.price : product.buyingPrice;
    const place = [product.village, product.localDistrict, product.district].filter(Boolean).map((p) => t.districts?.[p] || p).join(', ');
    const memberSince = owner?.createdAt
        ? new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' }).format(new Date(owner.createdAt))
        : '';
    const hasDiscount = isSell && Number(product.mrp) > Number(price) && Number(price) > 0;

    const share = async () => {
        const url = `${window.location.origin}${location.pathname}`;
        const text = `${title} · ${formatPrice(t, language, price, product.priceUnit, product.category)}`;
        try {
            if (navigator.share) {
                await navigator.share({ title, text, url });
            } else {
                await navigator.clipboard.writeText(`${text}\n${url}`);
                toast.success(t.linkCopied || 'Link copied');
            }
        } catch { /* share sheet closed */ }
    };

    return (
        <div className="bg-white min-h-screen pb-28 md:pb-16">
            <SEO title={title} description={`${title} · ${formatPrice(t, language, price, product.priceUnit, product.category)} · ${place}`} />

            <div className="max-w-[1100px] mx-auto md:px-4 md:pt-8 md:grid md:grid-cols-2 md:gap-10 md:items-start">
                {/* Top bar over the photos */}
                <div className="relative md:sticky md:top-24">
                    <Gallery photos={product.photos || []} video={product.video} category={product.category} alt={title} />
                    <div className="absolute top-3 inset-x-3 flex justify-between">
                        <button type="button" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
                            aria-label={t.back || 'Back'}
                            className="w-11 h-11 rounded-full bg-white shadow-md flex items-center justify-center text-text-primary">
                            <ArrowLeft size={22} strokeWidth={1.75} />
                        </button>
                        <div className="flex gap-2">
                            {!isOwner && (
                                <SaveButton
                                    className="!w-11 !h-11 shadow-md"
                                    item={toCardItem(product, kind)}
                                />
                            )}
                            <button type="button" onClick={share} aria-label={t.share || 'Share'}
                                className="w-11 h-11 rounded-full bg-white shadow-md flex items-center justify-center text-text-primary">
                                <Share2 size={20} strokeWidth={1.75} />
                            </button>
                        </div>
                    </div>
                </div>

                <div className="px-5 pt-5 md:px-0 md:pt-0 space-y-5">
                    {product.status && product.status !== 'approved' && (
                        <p className="px-4 py-3 rounded-xl bg-accent-muted text-accent text-base font-semibold" role="status">
                            {product.status === 'pending' ? (t.postOnHold || 'On hold') : (t.postInactive || 'Inactive')}{product.rejectionReason ? `: ${product.rejectionReason}` : ''}
                            <span className="block text-sm font-normal">{t.postHiddenNote || 'Buyers cannot see this post right now.'}</span>
                        </p>
                    )}

                    {/* Title + price */}
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className="px-2.5 py-1 rounded-md bg-primary-muted text-primary text-xs font-semibold">
                                {categoryLabel(t, product.category)}
                            </span>
                            {!isSell && (
                                <span className="px-2.5 py-1 rounded-md bg-accent-muted text-accent text-xs font-semibold">
                                    {t.wantsToBuy || 'Wants to buy'}
                                </span>
                            )}
                        </div>
                        <h1 className="text-2xl md:text-3xl font-bold text-text-primary">{title}</h1>
                        <div className="mt-2 flex items-baseline flex-wrap gap-x-3">
                            <p className="text-3xl font-bold text-text-primary">{formatPrice(t, language, price, product.priceUnit, product.category)}</p>
                            {hasDiscount && (
                                <p className="text-base text-text-tertiary line-through">₹{formatNumber(product.mrp, language)}</p>
                            )}
                        </div>
                        {qty && (
                            <p className="mt-1 flex items-center gap-1.5 text-lg text-text-secondary">
                                <Package size={18} strokeWidth={1.75} /> {isSell ? (t.available || 'Available') : (t.postQuantityNeed || 'Quantity needed')}: {qty}
                            </p>
                        )}
                    </div>

                    {/* Bulk facts */}
                    {(() => {
                        const unit = product.quantityUnit;
                        const when = isSell ? product.availableFrom : product.neededBy;
                        const facts = [
                            product.size && [t.postSize || 'Size / grade', product.size],
                            isSell && product.minOrder > 0 && [t.postMinOrder || 'Minimum order', formatQuantity(t, language, product.minOrder, unit, product.category)],
                            when && [isSell ? (t.postAvailableFrom || 'Available from') : (t.postNeededBy || 'Needed by'),
                                new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(when))],
                        ].filter(Boolean);
                        if (!facts.length) return null;
                        return (
                            <dl className="grid grid-cols-2 gap-2">
                                {facts.map(([k, v]) => (
                                    <div key={k} className="rounded-xl bg-surface-1 px-3 py-2.5">
                                        <dt className="text-xs text-text-tertiary">{k}</dt>
                                        <dd className="text-base font-semibold text-text-primary">{v}</dd>
                                    </div>
                                ))}
                            </dl>
                        );
                    })()}

                    {/* Place + time */}
                    <div className="flex flex-col gap-2 text-base text-text-secondary">
                        <p className="flex items-center gap-2 flex-wrap"><MapPin size={18} strokeWidth={1.75} className="text-text-tertiary shrink-0" /> {place}
                            {product.location?.coordinates?.length === 2 && (
                                <a href={`https://www.google.com/maps/search/?api=1&query=${product.location.coordinates[1]},${product.location.coordinates[0]}`}
                                    target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-primary underline-offset-2 hover:underline">
                                    {t.openMap || 'Open in Maps'}
                                </a>
                            )}
                        </p>
                        <p className="flex items-center gap-2"><Clock size={18} strokeWidth={1.75} className="text-text-tertiary shrink-0" /> {timeAgo(language, product.createdAt)}</p>
                    </div>

                    {description && (
                        <div>
                            <h2 className="text-sm font-semibold text-text-secondary mb-1.5">{t.detailsHeading || 'Details'}</h2>
                            <p className="text-base text-text-primary whitespace-pre-line leading-relaxed">{description}</p>
                        </div>
                    )}

                    {/* Seller */}
                    {owner?.name && (
                        <div className="flex items-center gap-3 p-4 rounded-xl border border-border">
                            <div className="w-12 h-12 rounded-full bg-primary-muted text-primary flex items-center justify-center text-lg font-bold overflow-hidden shrink-0">
                                {owner.profilePicture
                                    ? <img src={cdnImage(owner.profilePicture, 96)} alt="" width={48} height={48} className="w-full h-full object-cover" />
                                    : owner.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                                <p className="font-semibold text-text-primary flex items-center gap-1.5 truncate">
                                    {owner.name}
                                    {owner.verifiedStatus === true && <BadgeCheck size={18} className="text-primary shrink-0" />}
                                </p>
                                {memberSince && (
                                    <p className="text-sm text-text-tertiary">{t.memberSince || 'Member since'} {memberSince}</p>
                                )}
                            </div>
                        </div>
                    )}

                    {isSell && !isOwner && user?.role === 'trader' && (
                        <button type="button" onClick={() => setOrdering(true)}
                            className="w-full h-12 rounded-lg border border-border-strong font-semibold flex items-center justify-center gap-2">
                            <ShoppingBag size={20} strokeWidth={1.75} /> {t.orderNow || 'Order now'}
                        </button>
                    )}

                    {/* Wider screens: contact buttons sit with the details */}
                    <div className="hidden md:block pt-1">
                        {isOwner ? (
                            <button type="button" onClick={() => navigate(isSell ? `/post/${product._id}/edit` : `/post/buy/${product._id}/edit`)}
                                className="w-full h-14 rounded-lg border border-primary text-primary text-lg font-semibold flex items-center justify-center gap-2 hover:bg-primary-muted">
                                <Edit2 size={20} strokeWidth={1.75} /> {t.postEditTitle || 'Edit post'}
                            </button>
                        ) : (
                            <ContactButtons kind={kind} id={product._id} title={title} size="lg" />
                        )}
                    </div>
                </div>
            </div>

            {/* Sticky contact bar (phones). It also runs the "contact after login" action on every screen size. */}
            <div className="fixed inset-x-0 bottom-0 z-40 bg-white border-t border-border pb-safe md:hidden">
                <div className="px-4 py-3">
                    {isOwner ? (
                        <button type="button" onClick={() => navigate(isSell ? `/post/${product._id}/edit` : `/post/buy/${product._id}/edit`)}
                            className="w-full h-14 rounded-lg border border-primary text-primary text-lg font-semibold flex items-center justify-center gap-2">
                            <Edit2 size={20} strokeWidth={1.75} /> {t.postEditTitle || 'Edit post'}
                        </button>
                    ) : (
                        <ContactButtons
                            kind={kind}
                            id={product._id}
                            title={title}
                            size="lg"
                            autoAction={autoAction}
                            onAutoDone={() => navigate(location.pathname, { replace: true, state: location.state })}
                        />
                    )}
                </div>
            </div>

            {isSell && ordering && (
                <OrderModal
                    isOpen={ordering}
                    onClose={() => setOrdering(false)}
                    listing={{ ...product, unit: product.priceUnit }}
                    onSuccess={() => {}}
                />
            )}
        </div>
    );
};

export default ProductDetails;
