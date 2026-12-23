import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';

const SITE_URL = 'https://www.matsyalink.com';
const CANONICAL_HOME = `${SITE_URL}/`;
const HOME_TITLE = 'MatsyaLink – Fish, Fish Seed, Feed & Aquaculture Marketplace India';
const HOME_DESCRIPTION = 'Buy and sell fish, fish seed, fish feed, fish medicine and aquaculture equipment on MatsyaLink. Connect directly with buyers and suppliers across India. No middleman.';
const DEFAULT_IMAGE = `${SITE_URL}/logo512.png`;

const SEO = ({ title, description, keywords, image }) => {
    const { pathname } = useLocation();
    const isHome = pathname === '/';

    const fullTitle = isHome
        ? HOME_TITLE
        : (title ? `${title} | MatsyaLink` : 'MatsyaLink');
    const finalDescription = isHome ? HOME_DESCRIPTION : (description || HOME_DESCRIPTION);
    const finalImage = image || DEFAULT_IMAGE;
    const finalUrl = isHome ? CANONICAL_HOME : `${SITE_URL}${pathname}`;

    return (
        <Helmet>
            {/* Standard metadata tags */}
            <title>{fullTitle}</title>
            <meta name="description" content={finalDescription} />
            {keywords && <meta name="keywords" content={keywords} />}

            {/* Open Graph / Facebook */}
            <meta property="og:type" content="website" />
            <meta property="og:site_name" content="MatsyaLink" />
            <meta property="og:url" content={finalUrl} />
            <meta property="og:title" content={fullTitle} />
            <meta property="og:description" content={finalDescription} />
            <meta property="og:image" content={finalImage} />
            <meta property="og:locale" content="en_IN" />

            {/* Twitter */}
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:url" content={finalUrl} />
            <meta name="twitter:title" content={fullTitle} />
            <meta name="twitter:description" content={finalDescription} />
            <meta name="twitter:image" content={finalImage} />
        </Helmet>
    );
};

export default SEO;
