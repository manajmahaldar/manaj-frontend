import { useLanguage } from '../../context/LanguageContext';
import InfoPage, { InfoSection } from '../../components/layout/InfoPage';
import { Button } from '../../components/ui';
import SEO from '../../components/common/SEO';

const About = () => {
    const { t } = useLanguage();

    const offers = [
        [t.farmerDirectSales, t.farmerDirectDesc],
        [t.supplyMarketplace, t.supplyMarketDesc],
        [t.buyingDemands, t.buyingDemandsDesc],
        [t.oneClickContact, t.oneClickContactDesc],
    ].filter(([title]) => title);

    return (
        <InfoPage title={t.whoWeAre || 'About MatsyaLink'} intro={t.aboutHeroDesc}>
            <SEO title={t.about || 'About'} />
            <InfoSection>
                <p>{t.whoWeAreDesc}</p>
            </InfoSection>

            <InfoSection title={t.ourMission}>
                <p>{t.missionDesc}</p>
            </InfoSection>

            {offers.length > 0 && (
                <InfoSection title={t.whatWeOffer}>
                    <ul>
                        {offers.map(([title, desc]) => (
                            <li key={title}><strong>{title}.</strong> {desc}</li>
                        ))}
                    </ul>
                </InfoSection>
            )}

            <InfoSection title={t.transparencyFirst}>
                <p>{t.transparencyDesc}</p>
            </InfoSection>

            <div className="flex flex-wrap gap-3 pt-2">
                <Button to="/listings">{t.navSearch || 'Browse posts'}</Button>
                <Button to="/contact" variant="secondary">{t.contactUs || 'Contact us'}</Button>
            </div>
        </InfoPage>
    );
};

export default About;
