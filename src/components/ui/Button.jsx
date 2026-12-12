import { forwardRef } from 'react';
import { Link } from 'react-router-dom';

const VARIANTS = {
    primary:   'bg-primary text-white hover:bg-primary-dark',
    secondary: 'bg-white text-text-primary border border-border-strong hover:bg-surface-1',
    ghost:     'bg-transparent text-text-secondary hover:bg-surface-1 hover:text-text-primary',
    danger:    'bg-white text-error border border-border-strong hover:bg-error-muted',
    whatsapp:  'bg-whatsapp text-white hover:bg-whatsapp-dark',
};

const SIZES = {
    md: 'min-h-[48px] px-5 text-base gap-2',
    sm: 'min-h-[40px] px-3.5 text-sm gap-1.5',
    lg: 'min-h-[52px] px-6 text-base gap-2',
};

export const buttonClass = ({ variant = 'primary', size = 'md', block = false, className = '' } = {}) =>
    `inline-flex items-center justify-center rounded-lg font-semibold select-none
     transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2
     focus-visible:ring-primary focus-visible:ring-offset-2
     disabled:opacity-50 disabled:pointer-events-none
     ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${block ? 'w-full' : ''} ${className}`
        .replace(/\s+/g, ' ').trim();

/**
 * Button. Pass `to` for an in-app link, `href` for an outside link.
 * Variants: primary, secondary, ghost, danger, whatsapp. Sizes: sm, md, lg.
 */
const Button = forwardRef(({ variant, size, block, className, to, href, type = 'button', children, ...rest }, ref) => {
    const cls = buttonClass({ variant, size, block, className });
    if (to) return <Link ref={ref} to={to} className={cls} {...rest}>{children}</Link>;
    if (href) return <a ref={ref} href={href} className={cls} {...rest}>{children}</a>;
    return <button ref={ref} type={type} className={cls} {...rest}>{children}</button>;
});
Button.displayName = 'Button';

export default Button;
