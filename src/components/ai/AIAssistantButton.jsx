import { Bot } from 'lucide-react';

/** Opens the AI marketplace assistant. Quiet styling: one icon, brand colour, no effects. */
const AIAssistantButton = ({ onClick, variant = 'floating' }) => {
    if (variant === 'inline') {
        return (
            <button
                onClick={onClick}
                type="button"
                title="Create with AI"
                aria-label="Create with AI"
                className="h-12 shrink-0 px-3 rounded-lg border border-border-strong bg-white text-primary font-semibold text-sm inline-flex items-center gap-1.5 hover:bg-surface-1 transition-colors"
            >
                <Bot size={20} strokeWidth={1.75} />
                <span>AI</span>
            </button>
        );
    }

    return (
        <button
            onClick={onClick}
            type="button"
            className="fixed bottom-20 right-4 md:bottom-8 md:right-8 z-40 w-14 h-14 rounded-full bg-primary text-white shadow-lg flex items-center justify-center hover:bg-primary-dark transition-colors"
            title="Launch AI Marketplace Assistant"
            aria-label="Launch AI Marketplace Assistant"
        >
            <Bot size={26} strokeWidth={1.75} />
        </button>
    );
};

export default AIAssistantButton;
