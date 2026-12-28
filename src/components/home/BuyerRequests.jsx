import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Navigation } from 'lucide-react';
import api from '../../utils/api';
import { useLanguage } from '../../context/LanguageContext';
import { AuthContext } from '../../context/AuthContext';
import NewBadge from '../common/NewBadge';
import useNearby from '../../hooks/useNearby';
import { postTitle, formatPrice, formatQuantity, placeholderFor, cdnImage, postPath, distanceText } from '../../utils/postOptions';

/**
 * "Buyers are looking for": a small row of want-to-buy posts, nearest first, so
 * sellers see demand right on the home page. Hidden when there are none.
 */
const BuyerRequests = () => {
    const { t, language } = useLanguage();
    const { params: near } = useNearby();
    const { user } = useContext(AuthContext);
    const me = user?._id || user?.id;
    const [items, setItems] = useState(null);

    useEffect(() => {
        let alive = true;
        api.get('/feed', { params: { view: 'buy', limit: 10, page: 1, ...near, ...(me && { me }) } })
            .then(({ data }) => { if (alive) setItems(data.items || []); })
            .catch(() => { if (alive) setItems([]); });
        return () => { alive = false; };
    }, [near, me]);

    if (!items?.length) return null;

    return (
        <section className="space-y-2.5">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-text-primary">{t.homeBuyersLooking || 'Buyers are looking for'}</h2>
                <Link to="/listings?view=buy" className="flex items-center text-sm font-semibold text-primary">
                    {t.seeAll || 'See all'} <ChevronRight size={16} />
                </Link>
            </div>
            <div className="-mx-4 px-4 flex gap-2.5 overflow-x-auto no-scrollbar snap-x scroll-px-4 md:scroll-px-0 md:mx-0 md:px-0">
                {items.map((item) => {
                    const title = postTitle(t, item);
                    const away = distanceText(t, language, item);
                    return (
                        <Link key={item._id} to={postPath('buy', item._id)} state={{ km: item.km, kmApprox: item.kmApprox }}
                            className="snap-start shrink-0 w-[240px] bg-white rounded-xl border border-border/80 p-3 flex gap-3 hover:border-border-strong transition-colors">
                            <img src={item.cover ? cdnImage(item.cover, 120) : placeholderFor(item.category)} alt="" width="56" height="56" loading="lazy"
                                className="w-14 h-14 rounded-lg object-cover bg-surface-2 shrink-0" />
                            <span className="min-w-0 flex-1">
                                <span className="block text-base leading-snug font-semibold text-text-primary line-clamp-2">{title}</span>
                                {(() => {
                                    const qty = formatQuantity(t, language, item.quantity, item.quantityUnit, item.category);
                                    return qty && <span className="block text-sm font-semibold text-accent truncate">{t.needs || 'Needs'} {qty}</span>;
                                })()}
                                <span className="block text-sm text-text-secondary truncate">
                                    {formatPrice(t, language, item.price, item.priceUnit, item.category)}
                                </span>
                                <span className="mt-0.5 flex items-center gap-2 text-xs text-text-secondary">
                                    {away && <span className="flex items-center gap-1 truncate"><Navigation size={11} className="shrink-0" aria-hidden="true" />{away}</span>}
                                    <NewBadge item={item} className="!h-5" />
                                </span>
                            </span>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
};

export default BuyerRequests;
