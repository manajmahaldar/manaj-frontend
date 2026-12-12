import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';

export const fieldClass =
    'w-full h-12 rounded-lg border border-border-strong bg-white px-4 text-base text-text-primary ' +
    'placeholder:text-text-tertiary outline-none transition-colors duration-150 ' +
    'focus:border-primary focus:ring-2 focus:ring-primary/15 focus-visible:outline-none ' +
    'disabled:bg-surface-1 disabled:text-text-disabled';

/** Label + control + hint/error, laid out the same everywhere. */
export const Field = ({ label, hint, error, htmlFor, children, className = '' }) => (
    <div className={className}>
        {label && <label htmlFor={htmlFor} className="block text-sm font-semibold text-text-primary mb-1.5">{label}</label>}
        {children}
        {error ? <p className="mt-1.5 text-sm text-error" role="alert">{error}</p>
            : hint ? <p className="mt-1.5 text-sm text-text-tertiary">{hint}</p> : null}
    </div>
);

const Input = forwardRef(({ label, hint, error, className = '', inputClassName = '', id, ...rest }, ref) => {
    const auto = useId();
    const fieldId = id || auto;
    return (
        <Field label={label} hint={hint} error={error} htmlFor={fieldId} className={className}>
            <input ref={ref} id={fieldId} aria-invalid={!!error || undefined}
                className={`${fieldClass} ${error ? 'border-error' : ''} ${inputClassName}`} {...rest} />
        </Field>
    );
});
Input.displayName = 'Input';

export const Select = forwardRef(({ label, hint, error, className = '', id, children, ...rest }, ref) => {
    const auto = useId();
    const fieldId = id || auto;
    return (
        <Field label={label} hint={hint} error={error} htmlFor={fieldId} className={className}>
            <div className="relative">
                <select ref={ref} id={fieldId} className={`${fieldClass} appearance-none pr-10 ${error ? 'border-error' : ''}`} {...rest}>
                    {children}
                </select>
                <ChevronDown size={18} strokeWidth={1.75} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
            </div>
        </Field>
    );
});
Select.displayName = 'Select';

export default Input;
