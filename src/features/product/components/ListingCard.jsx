import React, { useState } from 'react';
import PostCard from './PostCard';
import OrderModal from './OrderModal';
import { toCardItem } from '../../../utils/postOptions';

/** A "for sale" listing in the shared card. Traders get an Order button. */
const ListingCard = ({ item, isOwner, onEdit, onDelete, userRole }) => {
    const [ordering, setOrdering] = useState(false);
    const card = toCardItem(item, 'sell');
    return (
        <>
            <PostCard
                item={card}
                isOwner={isOwner}
                onEdit={() => onEdit?.(item)}
                onDelete={onDelete}
                onOrder={!isOwner && userRole === 'trader' ? () => setOrdering(true) : undefined}
            />
            {ordering && (
                <OrderModal
                    isOpen={ordering}
                    onClose={() => setOrdering(false)}
                    listing={{ ...item, productName: card.title, price: card.price, unit: card.priceUnit }}
                    onSuccess={() => {}}
                />
            )}
        </>
    );
};

export default React.memo(ListingCard);
