/** About, contact and policy pages: the footer and the profile's help section list the same ones. */
export const infoLinks = (t) => {
    const main = [
        { label: t.about || 'About', path: '/about' },
        { label: t.contact || 'Contact', path: '/contact' },
        { label: t.privacyPolicy || 'Privacy', path: '/privacy-policy' },
        { label: t.terms || 'Terms', path: '/terms' },
        { label: t.grievanceOfficer || (t.grievance && t.grievance.title) || 'Grievance', path: '/grievance' },
    ];
    const more = [
        { label: (t.cookiePolicy && t.cookiePolicy.title) || t.cookies || 'Cookies', path: '/cookie-policy' },
        { label: t.dataDeletionPolicy || t.dataDeletionTitle || 'Data deletion', path: '/data-deletion-policy' },
        { label: t.refundPolicy || t.refundPolicyTitle || 'Refunds', path: '/refund-policy' },
        { label: t.shippingPolicy || t.shippingPolicyTitle || 'Shipping', path: '/shipping-policy' },
        { label: t.communityGuidelines || t.communityGuidelinesTitle || 'Community guidelines', path: '/community-guidelines' },
        { label: t.securityNotice || t.securityNoticeTitle || 'Security', path: '/security-notice' },
    ];
    return { main, more };
};
