/** Shown when a list has nothing in it, or a page failed: icon, one line, one action. */
const EmptyState = ({ icon: Icon, title, text, action, className = '' }) => (
    <div className={`flex flex-col items-center text-center py-12 px-6 ${className}`}>
        {Icon && (
            <span className="w-14 h-14 rounded-full bg-surface-1 text-text-tertiary flex items-center justify-center mb-4">
                <Icon size={26} strokeWidth={1.75} />
            </span>
        )}
        {title && <p className="text-lg font-semibold text-text-primary">{title}</p>}
        {text && <p className="mt-1 text-base text-text-secondary max-w-sm">{text}</p>}
        {action && <div className="mt-5">{action}</div>}
    </div>
);

export default EmptyState;
