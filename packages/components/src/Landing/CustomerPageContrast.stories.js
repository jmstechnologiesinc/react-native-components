import React from 'react';

import { LOGISTICS_PLATFORMS } from '@jmstechnologiesinc/commons';

import Pane from '../Layout/Pane';
import Panes from '../Layout/Panes';
import { localized } from '../Localization/Localization';
import ScreenWrapper from '../ScreenWrapper';
import { SURFACE_TONES } from '../tones';
import ClosingInvitation from './ClosingInvitation';
import FaqAccordion from './FaqAccordion';
import IconCards from './IconCards';
import IconList from './IconList';
import ImageCards from './ImageCards';
import LandingBand from './LandingBand';
import LandingHero from './LandingHero';
import LandingPage from './LandingPage';
import PromoCards from './PromoCards';
import SectionHeading from './SectionHeading';
import SectionPhoto from './SectionPhoto';
import SectionPhotoAvatar from './SectionPhotoAvatar';
import SectionStack from './SectionStack';
import SiteFooter from './SiteFooter';
import StepList from './StepList';
import {
    benefitItems,
    closingProps,
    faqItems,
    heroWords,
    MEDIA,
    PageScreen,
    partnerCards,
    requirementItems,
    serviceCards,
    SignIn,
    siteFooterProps,
    stepItems,
    WithServices,
} from './storyMedia';

// The customer's page with contrast between its parts set by MD3's surface roles only (styles/color/roles: surface
// roles for backgrounds and large areas, accent containers kept for components): no rules, the page on `surface`, the
// steps on a full-width surface container low band, the requirements on a surface container band, the cards filled,
// and the closing invitation on the surface container high. Text keeps the theme's onSurface / onSurfaceVariant, MD3's
// pairs for every surface role (tones.js SURFACE_TONES); the words and pictures are the customer page's own, written
// out piece by piece.
export default {
    title: 'patterns/Onboarding/Surface contrast',
    // Edge to edge: a band's color spans the window, as a host shows a screen (no Storybook frame around it).
    parameters: { layout: 'fullscreen' },
};

// The hero's photograph for the service chosen.
const HERO_PHOTO_BY_PLATFORM = Object.freeze({
    [LOGISTICS_PLATFORMS.rideshare]: MEDIA.heroRide,
    [LOGISTICS_PLATFORMS.shopping]: MEDIA.heroDelivery,
});

const ContrastPage = ({ platform }) => (
    <PageScreen>
        <LandingBand tone={SURFACE_TONES.surface} top="hero">
            <WithServices platform={platform}>
                {({ platform: service, servicePicker }) => (
                    <LandingHero>
                        <LandingHero.Main>
                            <LandingHero.Headline title={heroWords().title} text={heroWords().text} />
                            <LandingHero.SignIn>
                                <ScreenWrapper.Section title={heroWords().servicesTitle}>
                                    {servicePicker}
                                </ScreenWrapper.Section>
                                <SignIn />
                            </LandingHero.SignIn>
                        </LandingHero.Main>
                        <LandingHero.Aside>
                            <LandingHero.Photo photo={HERO_PHOTO_BY_PLATFORM[service]} />
                        </LandingHero.Aside>
                    </LandingHero>
                )}
            </WithServices>
            <SectionStack>
                <SectionHeading title={localized('customerExploreTitle')} />
                <PromoCards items={partnerCards()} />
            </SectionStack>
            <Panes align="center">
                <Pane surface={false}>
                    <SectionPhoto photo={MEDIA.benefitsLocal} />
                </Pane>
                <Pane surface={false}>
                    <SectionStack>
                        <SectionHeading title={localized('customerBenefitsTitle')} />
                        <IconList items={benefitItems()} columns={1} />
                    </SectionStack>
                </Pane>
            </Panes>
            {/* The services' cards filled (MD3's filled card, Paper's `contained`), as the kit's feature cards. */}
            <SectionStack>
                <SectionHeading title={localized('customerServicesTitle')} />
                <ImageCards items={serviceCards()} compact />
            </SectionStack>
        </LandingBand>
        <LandingBand tone={SURFACE_TONES.surfaceContainerLow}>
            <Panes align="center">
                <Pane surface={false}>
                    <SectionStack>
                        <SectionHeading title={localized('customerStepsTitle')} />
                        <StepList items={stepItems()} />
                    </SectionStack>
                </Pane>
                <Pane surface={false}>
                    <SectionPhoto photo={MEDIA.stepsPhone} />
                </Pane>
            </Panes>
        </LandingBand>
        <LandingBand tone={SURFACE_TONES.surfaceContainer}>
            <Panes align="center">
                <Pane surface={false}>
                    <SectionHeading
                        title={localized('customerRequirementsTitle')}
                        intro={localized('customerAvailabilityText')}
                    />
                </Pane>
                <Pane surface={false}>
                    <IconCards items={requirementItems()} />
                </Pane>
            </Panes>
        </LandingBand>
        <LandingPage>
            <SectionStack>
                <SectionPhotoAvatar
                    photo={MEDIA.paymentsCard}
                    title={localized('customerPaymentsTitle')}
                    text={localized('customerPaymentsText')}
                />
            </SectionStack>
            <SectionStack>
                <SectionHeading title={localized('customerFaqTitle')} />
                <FaqAccordion items={faqItems()} />
            </SectionStack>
            <ClosingInvitation {...closingProps()} tone={SURFACE_TONES.surfaceContainerHigh} />
        </LandingPage>
        <SiteFooter {...siteFooterProps()} />
    </PageScreen>
);

export const CustomerDelivery = () => <ContrastPage platform={LOGISTICS_PLATFORMS.shopping} />;
CustomerDelivery.storyName = 'Customer — Delivery';

export const CustomerRideAndSharing = () => <ContrastPage platform={LOGISTICS_PLATFORMS.rideshare} />;
CustomerRideAndSharing.storyName = 'Customer — Ride & Sharing';
