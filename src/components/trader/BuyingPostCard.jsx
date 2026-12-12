import React from 'react';
import PostCard from '../../features/product/components/PostCard';
import { toCardItem } from '../../utils/postOptions';

/** A "want to buy" post in the shared card. */
const BuyingPostCard = ({ post, isOwner, onEdit, onDelete }) => (
    <PostCard
        item={toCardItem(post, 'buy')}
        isOwner={isOwner}
        onEdit={() => onEdit?.(post)}
        onDelete={onDelete}
    />
);

export default React.memo(BuyingPostCard);
