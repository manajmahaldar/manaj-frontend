import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Pencil, Trash2, ShoppingBag, AlertCircle, Heart, Eye, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '../../../context/LanguageContext';
import ContactButtons from '../../../components/common/ContactButtons';
import DistanceBadge from '../../../components/common/DistanceBadge';
import NewBadge from '../../../components/common/NewBadge';
import useFavorites from '../../../hooks/useFavorites';
import {
    postTitle, formatPrice, formatQuantity, formatNumber, placeholderFor, cdnImage, timeAgo, postPath, CARD_WIDTH
} from '../../../utils/postOptions';

/** Cover photo with a fixed box, so cards never jump while images load. */
export const Cover = ({ src, category, alt, width = 400, className = '' }) => {
    const [loaded, setLoaded] = useState(false);
    const [failed, setFailed] = useState(false);
    const url = !src || failed ? placeholderFor(category) : cdnImage(src, width);
    return (
        <div className={`relative overflow-hidden bg-surface-2 ${className}`}>
            {!loaded && <div className="absolute inset-0 animate-pulse bg-surface-2" />}
            <img
                src={url}
                alt={alt}
                loading="lazy"
                decoding="async"
                width={width}
                height={width}
                onLoad={() => setLoaded(true)}
                onError={() => { setFailed(true); setLoaded(true); }}
                className={`w-full h-full object-cover transition-[opacity,transform] duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
            />
        </div>
    );
};

/** Heart on the photo: saves the post for this person. */
export const SaveButton = ({ item, className = '' }) => {
    const { t } = useLanguage();
    const { isSaved, toggle } = useFavorites();
    const saved = isSaved(item);
    return (
        <button
            type="button"
            aria-pressed={saved}
            aria-label={saved ? (t.unsave || 'Remove from saved') : (t.save || 'Save')}
            onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const now = toggle(item);
                toast.success(now ? (t.savedToast || 'Saved') : (t.unsavedToast || 'Removed from saved'), { id: 'fav' });
            }}
            className={`w-9 h-9 rounded-full bg-white/95 shadow-sm flex items-center justify-center transition-transform active:scale-90 ${className}`}
        >
            <Heart size={18} strokeWidth={2} className={saved ? 'fill-error text-error' : 'text-text-primary'} />
        </button>
    );
};

/** "₹200 / kg" with the number large and the unit small. */
export const Price = ({ text, className = '' }) => {
    const [amount, unit] = text.split(' / ');
    return (
        <span className={`font-bold text-text-primary ${className}`}>
            {amount}{unit && <span className="text-sm font-medium text-text-secondary"> / {unit}</span>}
        </span>
    );
};

/**
 * One card for every grid of posts (home, search, saved, my posts).
 * Photo first with how far away it is, then price and title. The place itself is on
 * the post's own page; only owners see it here. Buyers get WhatsApp + Call;
 * owners see how the post is doing (views, favourites, contacts) with Edit / Delete.
 */
const PostCard = ({ item, isOwner, onEdit, onDelete, onOrder }) => {
    const { t, language } = useLanguage();
    const title = postTitle(t, item);
    const place = [item.district, item.state].filter(Boolean).map((p) => t.districts?.[p] || p)[0] || '';
    const href = postPath(item.kind, item._id);
    const isBuy = item.kind === 'buy';
    const qty = formatQuantity(t, language, item.quantity, item.quantityUnit, item.category);
    const minOrder = !isBuy && item.minOrder ? formatQuantity(t, language, item.minOrder, item.quantityUnit, item.category) : '';

    return (
        <article className="group h-full bg-white rounded-2xl border border-border/80 overflow-hidden flex flex-col transition-shadow duration-200 hover:shadow-[0_6px_24px_-8px_rgba(11,60,73,0.18)]">
            <Link to={href} state={{ km: item.km, kmApprox: item.kmApprox, card: isOwner ? undefined : item }} className="flex flex-col flex-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
                <div className="relative">
                    <Cover src={item.cover} category={item.category} alt={title} width={CARD_WIDTH}
                        className="aspect-square [&_img]:group-hover:scale-[1.03]" />
                    <div className="absolute left-2 top-2 flex flex-col items-start gap-1.5">
                    {!isOwner && <DistanceBadge item={item} />}
                    <NewBadge item={item} />
                    {isBuy && (
                        <span className="px-2 py-0.5 rounded-md bg-accent text-white text-[11px] font-semibold tracking-wide">
                            {t.wantsToBuy || 'Wants to buy'}
                        </span>
                    )}
                    </div>
                    {!isOwner && <SaveButton item={item} className="absolute right-2 top-2" />}
                </div>
                <div className="px-3 pt-2.5 pb-2 flex-1 flex flex-col min-w-0">
                    <Price className="text-lg leading-6" text={formatPrice(t, language, item.price, item.priceUnit, item.category)} />
                    <h3 className="text-base text-text-primary font-medium leading-snug line-clamp-2">{title}</h3>
                    {qty && (
                        <p className="mt-0.5 text-sm leading-snug font-semibold text-primary line-clamp-2">
                            {isBuy ? `${t.needs || 'Needs'} ${qty}` : `${qty} ${t.qtyAvailable || 'available'}`}
                        </p>
                    )}
                    {(item.size || minOrder) && (
                        <p className="text-xs text-text-secondary truncate">
                            {[item.size, minOrder && `${t.minOrderShort || 'Min'} ${minOrder}`].filter(Boolean).join(' · ')}
                        </p>
                    )}
                    <p className="mt-auto pt-1 flex items-center gap-1 text-xs text-text-secondary min-w-0">
                        {isOwner && (
                            <>
                                <MapPin size={12} strokeWidth={2} className="shrink-0" />
                                <span className="truncate mr-auto pr-1">{place}</span>
                            </>
                        )}
                        <span className="shrink-0">{timeAgo(language, item.createdAt)}</span>
                    </p>
                </div>
            </Link>

            {isOwner && (
                <div className="px-3 pb-2 flex items-center gap-3 text-xs text-text-secondary">
                    <span className="flex items-center gap-1" title={t.views || 'views'} aria-label={`${formatNumber(item.views || 0, language)} ${t.views || 'views'}`}><Eye size={14} strokeWidth={1.75} /> {formatNumber(item.views || 0, language)}</span>
                    <span className="flex items-center gap-1" title={t.favourites || 'favourites'} aria-label={`${formatNumber(item.favorites || 0, language)} ${t.favourites || 'favourites'}`}><Heart size={14} strokeWidth={1.75} /> {formatNumber(item.favorites || 0, language)}</span>
                    <span className="flex items-center gap-1" title={t.contacts || 'contacts'} aria-label={`${formatNumber(item.contactTaps || 0, language)} ${t.contacts || 'contacts'}`}><MessageCircle size={14} strokeWidth={1.75} /> {formatNumber(item.contactTaps || 0, language)}</span>
                </div>
            )}

            {isOwner && item.status && item.status !== 'approved' && (
                <p className="mx-3 mb-2 flex items-start gap-1.5 text-xs text-error">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    {item.status === 'pending' ? (t.postOnHold || 'On hold') : (t.postInactive || 'Inactive')}{item.rejectionReason ? `: ${item.rejectionReason}` : ''}
                </p>
            )}

            <div className="px-3 pb-3">
                {isOwner ? (
                    <div className="flex gap-1.5">
                        <button type="button" onClick={() => onEdit?.(item)}
                            className="flex-1 h-9 rounded-lg border border-border-strong text-text-primary text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-surface-1">
                            <Pencil size={15} strokeWidth={1.75} /> {t.edit || 'Edit'}
                        </button>
                        <button type="button" onClick={() => onDelete?.(item._id)} aria-label={t.delete || 'Delete'}
                            className="w-9 h-9 rounded-lg border border-border-strong text-error flex items-center justify-center hover:bg-error-muted">
                            <Trash2 size={15} strokeWidth={1.75} />
                        </button>
                    </div>
                ) : onOrder ? (
                    <button type="button" onClick={() => onOrder(item)}
                        className="w-full h-9 rounded-lg bg-primary text-white text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-primary-dark">
                        <ShoppingBag size={16} /> {t.orderNow || 'Order now'}
                    </button>
                ) : (
                    <ContactButtons kind={item.kind} id={item._id} title={title} size="sm" />
                )}
            </div>
        </article>
    );
};

export default memo(PostCard);
