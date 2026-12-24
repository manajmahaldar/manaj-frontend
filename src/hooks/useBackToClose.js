import { useCallback, useEffect, useRef } from 'react';

/**
 * For something that covers the whole screen: the phone's back button closes it
 * instead of leaving the page. Returns the function that closes it.
 */
const useBackToClose = (onClose) => {
    const latest = useRef(onClose);
    latest.current = onClose;

    useEffect(() => {
        const { state } = window.history;
        if (!state?.overlay) window.history.pushState({ ...state, overlay: true }, '');
        const onPop = () => latest.current();
        window.addEventListener('popstate', onPop);
        const { overflow } = document.body.style;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('popstate', onPop);
            document.body.style.overflow = overflow;
        };
    }, []);

    return useCallback(() => {
        if (window.history.state?.overlay) window.history.back(); // → popstate → onClose
        else latest.current();
    }, []);
};

export default useBackToClose;
