/** White surface with a hairline border. `padded` adds the standard 16px inset. */
const Card = ({ as: Tag = 'div', padded = true, className = '', children, ...rest }) => (
    <Tag className={`bg-white rounded-xl border border-border ${padded ? 'p-4' : ''} ${className}`} {...rest}>
        {children}
    </Tag>
);

export default Card;
