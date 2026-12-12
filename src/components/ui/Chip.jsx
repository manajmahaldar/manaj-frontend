/** A pill used for filters and quick picks. `selected` fills it with the brand colour. */
const Chip = ({ selected = false, className = '', children, type = 'button', ...rest }) => (
    <button
        type={type}
        aria-pressed={selected}
        className={`inline-flex items-center gap-1.5 shrink-0 h-10 px-4 rounded-full text-sm font-semibold border
            transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1
            ${selected ? 'bg-primary text-white border-primary' : 'bg-white text-text-secondary border-border-strong hover:border-text-tertiary'}
            ${className}`.replace(/\s+/g, ' ')}
        {...rest}
    >
        {children}
    </button>
);

export default Chip;
