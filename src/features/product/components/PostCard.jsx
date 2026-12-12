import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Edit2, Trash2, ShoppingBag, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import ContactButtons from '../../../components/common/ContactButtons';
import {
    postTitle, formatPrice, formatQuantity, placeholderFor, cdnImage, timeAgo, postPath
} from '../../../utils/postOptions';

/** Cover photo with a fixed box, so cards never jump while images load. */
export const Cover = ({ src, category, alt, width = 400, className = '' }) => {
    const [loaded, setLoaded] = useState(false);
    const [failed, setFailed] = useState(false);
    const url = !src || failed ? placeholderFor(category) : cdnImage(src, width);
    return (
        <div className={`relative overflow-hidden bg-surface-1 ${className}`}>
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
                className={`w-full h-full object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
            />
        </div>
    );
};

/**
 * One card for every list of posts (home, listings, profile).
 * item: a feed item, see toCardItem in utils/postOptions.
 * Owners see Edit / Delete; traders see Order on sell posts; everyone else WhatsApp + Call.
 */
const PostCard = ({ item, isOwner, onEdit, onDelete, onOrder }) => {
    const { t, language } = useLanguage();
    const title = postTitle(t, item);
    const qty = formatQuantity(t, language, item.quantity, item.quantityUnit);
    const place = [item.district, item.state].filter(Boolean).map((p) => t.districts?.[p] || p)[0] || '';
    const href = postPath(item.kind, item._id);

    return (
        <article className="h-full bg-white rounded-lg border border-border p-3 flex flex-col gap-3 transition-colors duration-150 hover:border-border-strong">
            {/* Phones: photo beside the text. Wider screens: photo on top. */}
            <Link to={href} className="flex md:flex-col gap-3 min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <Cover src={item.cover} category={item.category} alt={title} className="w-28 h-28 md:w-full md:h-auto md:aspect-[4/3] shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 flex flex-col">
                    {item.kind === 'buy' && (
                        <span className="self-start mb-1 px-2 py-0.5 rounded-md bg-accent-muted text-accent text-xs font-semibold">
                            {t.wantsToBuy || 'Wants to buy'}
                        </span>
                    )}
                    <h3 className="text-base font-semibold text-text-primary truncate">{title}</h3>
                    <p className="mt-0.5 text-lg font-bold text-text-primary leading-snug">
                        {formatPrice(t, language, item.price, item.priceUnit)}
                    </p>
                    {qty && <p className="text-sm text-text-secondary">{qty}</p>}
                    <p className="mt-auto pt-1 flex items-center gap-1 text-sm text-text-tertiary min-w-0">
                        <MapPin size={14} strokeWidth={1.75} className="shrink-0" />
                        <span className="truncate">{place}</span>
                        <span className="shrink-0">· {timeAgo(language, item.createdAt)}</span>
                    </p>
                </div>
            </Link>

            {isOwner && item.status && item.status !== 'approved' && (
                <p className="flex items-start gap-1.5 text-xs text-error">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    {item.status === 'pending' ? t.pending : `${t.rejected}${item.rejectionReason ? `: ${item.rejectionReason}` : ''}`}
                </p>
            )}

            <div className="mt-auto">
            {isOwner ? (
                <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => onEdit?.(item)}
                        className="h-12 rounded-lg border border-border-strong text-text-primary font-semibold flex items-center justify-center gap-2 hover:bg-surface-1">
                        <Edit2 size={18} strokeWidth={1.75} /> {t.edit || 'Edit'}
                    </button>
                    <button type="button" onClick={() => onDelete?.(item._id)}
                        className="h-12 rounded-lg border border-border-strong text-error font-semibold flex items-center justify-center gap-2 hover:bg-error-muted">
                        <Trash2 size={18} strokeWidth={1.75} /> {t.delete || 'Delete'}
                    </button>
                </div>
            ) : onOrder ? (
                <button type="button" onClick={() => onOrder(item)}
                    className="w-full h-12 rounded-lg bg-primary text-white font-semibold flex items-center justify-center gap-2 hover:bg-primary-dark">
                    <ShoppingBag size={18} /> {t.orderNow || 'Order now'}
                </button>
            ) : (
                <ContactButtons kind={item.kind} id={item._id} title={title} />
            )}
            </div>
        </article>
    );
};

export default memo(PostCard);
