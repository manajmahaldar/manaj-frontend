import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const CANONICAL_HOME = 'https://www.matsyalink.com/';

/**
 * Keeps robots and canonical tags strictly synchronized with client-side navigation:
 * - Only "/" is index, follow with the canonical homepage URL.
 * - Every other route is noindex, follow without a canonical tag pointing to "/".
 */
const RouteSEO = () => {
    const { pathname } = useLocation();

    useEffect(() => {
        const isHome = pathname === '/';

        let robots = document.getElementById('meta-robots') || document.querySelector('meta[name="robots"]');
        if (!robots) {
            robots = document.createElement('meta');
            robots.id = 'meta-robots';
            robots.setAttribute('name', 'robots');
            document.head.appendChild(robots);
        }
        robots.setAttribute('content', isHome ? 'index, follow' : 'noindex, follow');

        const canonical = document.getElementById('link-canonical') || document.querySelector('link[rel="canonical"]');
        if (isHome) {
            if (canonical) {
                canonical.setAttribute('href', CANONICAL_HOME);
            } else {
                const link = document.createElement('link');
                link.id = 'link-canonical';
                link.setAttribute('rel', 'canonical');
                link.setAttribute('href', CANONICAL_HOME);
                document.head.appendChild(link);
            }
        } else if (canonical && canonical.parentNode) {
            canonical.parentNode.removeChild(canonical);
        }
    }, [pathname]);

    return null;
};

export default RouteSEO;
