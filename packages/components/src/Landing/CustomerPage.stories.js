import React from 'react';

import { LOGISTICS_PLATFORMS } from '@jmstechnologiesinc/commons';

import Pane from '../Layout/Pane';
import Panes from '../Layout/Panes';
import { localized } from '../Localization/Localization';
import ScreenWrapper from '../ScreenWrapper';
import ClosingInvitation from './ClosingInvitation';
import FaqAccordion from './FaqAccordion';
import IconCards from './IconCards';
import IconList from './IconList';
import ImageCards from './ImageCards';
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

// The customer's page for the owner's review at every window size, written out piece by piece as the CustomerApp
// writes it (owner, 2026-11-30: no page component, no content data); Storybook's viewport toolbar gives the phone,
// tablet and desktop widths. The choice of service starts on the story's platform (storyMedia `WithServices`) and the
// sign-in is CustomerApp's welcome form without a backend (storyMedia `SignIn`).
export default {
    title: 'patterns/Onboarding',
    // The page as a host shows it: the window's own edges, so its MD3 margins are the page's (no Storybook frame).
    parameters: { layout: 'fullscreen' },
};

// The hero's photograph for the service chosen.
const HERO_PHOTO_BY_PLATFORM = Object.freeze({
    [LOGISTICS_PLATFORMS.rideshare]: MEDIA.heroRide,
    [LOGISTICS_PLATFORMS.shopping]: MEDIA.heroDelivery,
});

const CustomerPage = ({ platform }) => (
    <PageScreen>
        <WithServices platform={platform}>
            {({ platform: service, servicePicker }) => (
                <LandingPage top="hero">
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
                            <LandingHero.Photo photo={HERO_PHOTO_BY_PLATFORM[service]} fill />
                        </LandingHero.Aside>
                    </LandingHero>
                    <SectionStack testID="onboarding.customer-section-explore">
                        <SectionHeading title={localized('customerExploreTitle')} />
                        <PromoCards items={partnerCards()} testID="onboarding.customer-promo" />
                    </SectionStack>
                    <Panes align="center" testID="onboarding.customer-section-benefits">
                        <Pane surface={false}>
                            <SectionPhoto photo={MEDIA.benefitsLocal} />
                        </Pane>
                        <Pane surface={false}>
                            <SectionStack>
                                <SectionHeading title={localized('customerBenefitsTitle')} />
                                <IconList items={benefitItems()} columns={1} testID="onboarding.customer-list" />
                            </SectionStack>
                        </Pane>
                    </Panes>
                    <SectionStack testID="onboarding.customer-section-services">
                        <SectionHeading title={localized('customerServicesTitle')} />
                        <ImageCards items={serviceCards()} compact testID="onboarding.customer-cards" />
                    </SectionStack>
                    <Panes align="center" testID="onboarding.customer-section-steps">
                        <Pane surface={false}>
                            <SectionStack>
                                <SectionHeading title={localized('customerStepsTitle')} />
                                <StepList items={stepItems()} testID="onboarding.customer-steps" />
                            </SectionStack>
                        </Pane>
                        <Pane surface={false}>
                            <SectionPhoto photo={MEDIA.stepsPhone} />
                        </Pane>
                    </Panes>
                    <Panes align="center" testID="onboarding.customer-section-requirements">
                        <Pane surface={false}>
                            <SectionHeading
                                title={localized('customerRequirementsTitle')}
                                intro={localized('customerAvailabilityText')}
                            />
                        </Pane>
                        <Pane surface={false}>
                            <IconCards items={requirementItems()} testID="onboarding.customer-requirements" />
                        </Pane>
                    </Panes>
                    <SectionStack testID="onboarding.customer-section-payments">
                        <SectionPhotoAvatar
                            photo={MEDIA.paymentsCard}
                            title={localized('customerPaymentsTitle')}
                            text={localized('customerPaymentsText')}
                        />
                    </SectionStack>
                    <SectionStack testID="onboarding.customer-section-faq">
                        <SectionHeading title={localized('customerFaqTitle')} />
                        <FaqAccordion items={faqItems()} testID="onboarding.customer-faq" />
                    </SectionStack>
                    <ClosingInvitation {...closingProps()} />
                </LandingPage>
            )}
        </WithServices>
        <SiteFooter {...siteFooterProps()} testID="onboarding.customer-footer" />
    </PageScreen>
);

export const CustomerDelivery = () => <CustomerPage platform={LOGISTICS_PLATFORMS.shopping} />;
CustomerDelivery.storyName = 'Customer — Delivery';

export const CustomerRideAndSharing = () => <CustomerPage platform={LOGISTICS_PLATFORMS.rideshare} />;
CustomerRideAndSharing.storyName = 'Customer — Ride & Sharing';
