import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, MapPin } from 'lucide-react';
import api from '../../utils/api';
import { getFeedCache, setFeedCache } from '../../utils/feedCache';
import { useLanguage } from '../../context/LanguageContext';
import { postTitle, formatPrice, formatQuantity, placeholderFor, cdnImage, cdnSrcSet, postPath } from '../../utils/postOptions';

/**
 * "Buyers are looking for": a small row of the latest want-to-buy posts, so
 * sellers see demand right on the home page. Hidden when there are none.
 */
const BUYER_CACHE_KEY = 'home:buyer-requests';

const BuyerRequests = () => {
    const { t, language } = useLanguage();
    const [items, setItems] = useState(() => getFeedCache(BUYER_CACHE_KEY)?.items || null);

    useEffect(() => {
        const hit = getFeedCache(BUYER_CACHE_KEY);
        if (hit && !hit.isStale) return;
        api.get('/feed', { params: { view: 'buy', limit: 10, page: 1 } })
            .then(({ data }) => {
                const list = data.items || [];
                setItems(list);
                setFeedCache(BUYER_CACHE_KEY, { items: list, hasMore: false });
            })
            .catch(() => { if (!hit) setItems([]); });
    }, []);

    if (!items?.length) return null;

    return (
        <section className="space-y-2.5">
            <div className="flex items-center justify-between">
                <h2 className="text-lg md:text-xl font-bold text-text-primary">{t.homeBuyersLooking || 'Buyers are looking for'}</h2>
                <Link to="/listings?view=buy" className="flex items-center text-sm font-semibold text-primary">
                    {t.seeAll || 'See all'} <ChevronRight size={16} />
                </Link>
            </div>
            <div className="-mx-4 px-4 flex gap-2.5 overflow-x-auto no-scrollbar snap-x md:mx-0 md:px-0">
                {items.map((item) => {
                    const title = postTitle(t, item);
                    const place = [item.district, item.state].filter(Boolean).map((p) => t.districts?.[p] || p)[0] || '';
                    return (
                        <Link key={item._id} to={postPath('buy', item._id)} state={{ preview: item }}
                            className="snap-start shrink-0 w-[232px] bg-white rounded-xl border border-border/80 p-2.5 flex gap-2.5 hover:border-border-strong transition-colors">
                            <img
                                src={item.cover ? cdnImage(item.cover, 'thumbnail') : placeholderFor(item.category)}
                                srcSet={item.cover ? cdnSrcSet(item.cover, ['thumbnail', 'card']) : undefined}
                                sizes={item.cover ? '56px' : undefined}
                                alt=""
                                width="56"
                                height="56"
                                loading="lazy"
                                decoding="async"
                                onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.srcset = '';
                                    e.currentTarget.src = placeholderFor(item.category);
                                }}
                                className="w-14 h-14 rounded-lg object-cover bg-surface-2 shrink-0"
                            />
                            <span className="min-w-0 flex-1">
                                <span className="block text-[11px] font-semibold text-accent">{t.wantsToBuy || 'Wants to buy'}</span>
                                <span className="block text-sm font-semibold text-text-primary truncate">{title}</span>
                                {(() => {
                                    const qty = formatQuantity(t, language, item.quantity, item.quantityUnit, item.category);
                                    return qty && <span className="block text-xs font-semibold text-primary truncate">{t.needs || 'Needs'} {qty}</span>;
                                })()}
                                <span className="block text-xs text-text-secondary truncate">
                                    {formatPrice(t, language, item.price, item.priceUnit, item.category)}
                                </span>
                                {place && <span className="flex items-center gap-0.5 text-[11px] text-text-tertiary truncate"><MapPin size={10} />{place}</span>}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
};

export default BuyerRequests;
