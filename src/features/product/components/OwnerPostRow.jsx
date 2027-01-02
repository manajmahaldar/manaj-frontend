import { memo } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Eye, Heart, MapPin, MessageCircle, Pencil, Trash2 } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { Cover, Price } from './PostCard';
import { postTitle, formatPrice, formatQuantity, formatNumber, timeAgo, postPath } from '../../../utils/postOptions';

/**
 * My posts on phones: one post per row, photo on the left, details on the
 * right, then views, favourites, contacts, Edit and Delete. Wider screens use PostCard.
 */
const OwnerPostRow = ({ item, onEdit, onDelete }) => {
    const { t, language } = useLanguage();
    const title = postTitle(t, item);
    const place = [item.district, item.state].filter(Boolean).map((p) => t.districts?.[p] || p)[0] || '';
    const isBuy = item.kind === 'buy';
    const qty = formatQuantity(t, language, item.quantity, item.quantityUnit, item.category);
    const minOrder = !isBuy && item.minOrder ? formatQuantity(t, language, item.minOrder, item.quantityUnit, item.category) : '';
    const details = [item.size, minOrder && `${t.minOrderShort || 'Min'} ${minOrder}`].filter(Boolean).join(', ');
    const notLive = item.status && item.status !== 'approved';

    return (
        <article className="bg-white rounded-xl border border-border overflow-hidden">
            <Link to={postPath(item.kind, item._id)} className="flex gap-3 p-3 pb-2.5">
                <Cover src={item.cover} category={item.category} alt={title} width={240} className="w-[104px] h-[104px] rounded-lg shrink-0" />
                <div className="flex-1 min-w-0 flex flex-col items-start">
                    {isBuy && (
                        <span className="mb-0.5 px-2 rounded-sm bg-accent-muted text-accent text-xs font-semibold leading-5">{t.wantsToBuy || 'Wants to buy'}</span>
                    )}
                    <Price className="text-lg leading-6" text={formatPrice(t, language, item.price, item.priceUnit, item.category)} />
                    <h3 className="text-base leading-snug font-medium text-text-primary line-clamp-2">{title}</h3>
                    {qty && (
                        <p className="max-w-full text-sm leading-snug font-semibold text-primary line-clamp-2">
                            {isBuy ? `${t.needs || 'Needs'} ${qty}` : `${qty} ${t.qtyAvailable || 'available'}`}
                        </p>
                    )}
                    {details && <p className="max-w-full text-xs text-text-secondary truncate">{details}</p>}
                    <p className="mt-auto w-full flex items-center gap-1 text-xs text-text-secondary">
                        <MapPin size={12} strokeWidth={2} className="shrink-0" />
                        <span className="truncate">{place}</span>
                        <span className="shrink-0 ml-auto pl-1">{timeAgo(language, item.createdAt)}</span>
                    </p>
                </div>
            </Link>

            {notLive && (
                <p className="mx-3 mb-1 flex items-start gap-1.5 text-sm text-error">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    {item.status === 'pending' ? (t.postOnHold || 'On hold') : (t.postInactive || 'Inactive')}{item.rejectionReason ? `: ${item.rejectionReason}` : ''}
                </p>
            )}

            <div className="pl-3 pr-1.5 pb-1.5 flex items-center gap-3.5 text-[15px] font-semibold text-text-primary">
                <span className="flex items-center gap-1.5" aria-label={`${formatNumber(item.views || 0, language)} ${t.views || 'views'}`}>
                    <Eye size={18} className="text-text-secondary" /> {formatNumber(item.views || 0, language)}
                </span>
                <span className="flex items-center gap-1.5" aria-label={`${formatNumber(item.favorites || 0, language)} ${t.favourites || 'favourites'}`}>
                    <Heart size={17} className="text-text-secondary" /> {formatNumber(item.favorites || 0, language)}
                </span>
                <span className="flex items-center gap-1.5" aria-label={`${formatNumber(item.contactTaps || 0, language)} ${t.contacts || 'contacts'}`}>
                    <MessageCircle size={17} className="text-text-secondary" /> {formatNumber(item.contactTaps || 0, language)}
                </span>
                <button type="button" onClick={onEdit}
                    className="ml-auto h-11 px-4 rounded-lg bg-primary-muted text-primary flex items-center gap-1.5 active:bg-surface-2">
                    <Pencil size={16} /> {t.edit || 'Edit'}
                </button>
                <button type="button" onClick={onDelete} aria-label={t.delete || 'Delete'}
                    className="-ml-2 w-11 h-11 rounded-lg text-error flex items-center justify-center active:bg-error-muted">
                    <Trash2 size={19} />
                </button>
            </div>
        </article>
    );
};

export default memo(OwnerPostRow);
