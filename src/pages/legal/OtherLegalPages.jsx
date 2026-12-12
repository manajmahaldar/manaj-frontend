import { useLanguage } from '../../context/LanguageContext';
import InfoPage, { InfoSection } from '../../components/layout/InfoPage';

const make = (titleKey, titleFallback, descKey, descFallback) => {
    const Page = () => {
        const { t } = useLanguage();
        return (
            <InfoPage title={t[titleKey] || titleFallback}>
                <InfoSection><p>{t[descKey] || descFallback}</p></InfoSection>
            </InfoPage>
        );
    };
    return Page;
};

export const DataDeletionPolicy = make('dataDeletionTitle', 'Data Deletion Policy', 'dataDeletionDesc',
    'Under Section 12 of the DPDP Act 2023, users have the right to request erasure of their personal data and profile records when consent is withdrawn or processing is no longer required.');

export const RefundPolicy = make('refundPolicyTitle', 'Refund Policy', 'refundPolicyDesc',
    'MatsyaLink connects buyers directly with suppliers commission-free. Refunds for direct fish trades are resolved between parties, while seed/feed purchases follow verification terms.');

export const ShippingPolicy = make('shippingPolicyTitle', 'Shipping Policy', 'shippingPolicyDesc',
    'Sellers and hatchery owners specify pickup or oxygenated seed transport delivery terms during direct buyer agreements.');

export const CommunityGuidelines = make('communityGuidelinesTitle', 'Community Guidelines', 'communityGuidelinesDesc',
    'All fish farmers, hatcheries, sellers, and traders must adhere to respectful communication, honest pricing, and genuine seed lines representations.');

export const SecurityNotice = make('securityNoticeTitle', 'Security Notice', 'securityNoticeDesc',
    'MatsyaLink employs bcrypt password hashing, TLS 1.3 encryption in transit, strict RBAC controls, and automated rate limiting to protect user information.');
