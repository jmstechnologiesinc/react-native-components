import React, { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { LOGISTICS_PLATFORMS, MATERIAL_ICONS } from '@jmstechnologiesinc/commons';
import { Provider } from 'react-native-paper';
import { HeaderHeightContext } from '@react-navigation/elements';

import EmailOrPhoneSwitcher from '../Form/FormEmailOrPhoneSwitcher';
import { currentLocale, localized } from '../Localization/Localization';
import ScreenWrapper from '../ScreenWrapper';
import SegmentedButtonGroup from '../SegmentedButtonGroup/SegmentedButtonGroup';
import SocialAuthentication from '../SocialAuthentication/SocialAuthentication';
import LandingPage from './LandingPage';

// What the Landing stories share (as other folders share their `mockData.json`): the host's media, the customer page's
// words written out as each component takes them, the sign-in without a backend, and the screen a page lives in.

export const noop = () => {};

// CardCoverImage takes `{uri, lqipUri?}`; a bundled photo takes no placeholder (REV 3 §5 `landing.media`): repeating the
// whole photo as one only fetched it twice.
const cover = (asset) => ({ uri: asset });
// A photograph beside content (Landing's Photo frames it at 16:9, cropped around its centre).
const photo = (asset) => ({ source: asset });

// Sources:
// - driver-cover, vendor-cover: the CustomerApp welcome's own (Core/auth/screens/assets).
// - the rest: Unsplash, under the Unsplash License (free, commercial use, no attribution required), downloaded
//   2026-11-27 at 1600 px wide, by photo id: hero-delivery Ym1qmOgxoyg, service-rides rfNyIluHPlo, benefits-local
//   BlXa_riHlp4, service-food 4u1ZT2r2c5I, service-groceries 8RaUEd8zD-U, service-stores BtJADzmTDXs, steps-phone
//   zPKQe_P1Rz4; payments-card BKq_7oEvFN4 (Vitaly Gariev), downloaded with the owner's approval the same day.
export const MEDIA = Object.freeze({
    heroDelivery: photo(require('./assets/hero-delivery.webp')),
    // Stand-in until a photograph of a passenger getting into a car is approved: the rides service's own.
    heroRide: photo(require('./assets/service-rides.webp')),
    benefitsLocal: photo(require('./assets/benefits-local.webp')),
    stepsPhone: photo(require('./assets/steps-phone.webp')),
    paymentsCard: photo(require('./assets/payments-card.webp')),
    driverCover: cover(require('./assets/driver-cover.webp')),
    vendorCover: cover(require('./assets/vendor-cover.webp')),
    serviceFood: cover(require('./assets/service-food.webp')),
    serviceGroceries: cover(require('./assets/service-groceries.webp')),
    serviceStores: cover(require('./assets/service-stores.webp')),
    serviceRides: cover(require('./assets/service-rides.webp')),
    // The stores' badges as their owners publish them, copied from the CustomerApp footer (Core/siteFooter/assets).
    // Apple's SVG viewBox is 119.66407 × 40, Google's PNGs 646 × 250; Google's English file carries its clear space.
    badges: Object.freeze({
        appStore: Object.freeze({
            en: { source: require('./assets/app-store-badge-en.svg'), aspectRatio: 119.66407 / 40 },
            es: { source: require('./assets/app-store-badge-es.svg'), aspectRatio: 119.66407 / 40 },
        }),
        googlePlay: Object.freeze({
            en: {
                source: require('./assets/google-play-badge-en.png'),
                aspectRatio: 646 / 250,
                includesClearSpace: true,
            },
            es: { source: require('./assets/google-play-badge-es.png'), aspectRatio: 646 / 250 },
        }),
    }),
});

// The customer page's words, written out as each Landing component takes them (the CustomerApp writes its own page the
// same way, piece by piece): the library's `customer…` keys, the system's icons (MATERIAL_ICONS; a name only where the
// system has none), the stories' MEDIA. Functions, so each story reads them in the language it is shown in.

// The hero's headline, its text and the sign-in's heading.
export const heroWords = () => ({
    title: localized('customerHeroTitle'),
    text: localized('customerHeroText'),
    // The heading over the service choice (the host's ScreenWrapper.Section title).
    servicesTitle: localized('customerStepsTitle'),
});

// The closing invitation; its action is the host's.
export const closingProps = (onPress = noop) => ({
    title: localized('customerCtaTitle'),
    text: localized('customerCtaText'),
    action: { label: localized('customerCreateAccount'), onPress, testID: 'onboarding.customer-start' },
});

// The partner doors (PromoCards); `onPress(key)` the host's.
export const partnerCards = (onPress = noop) => [
    {
        key: 'driver',
        icon: MATERIAL_ICONS.driver,
        title: localized('customerDriverCardTitle'),
        subtitle: localized('customerDriverCardSubtitle'),
        text: localized('customerDriverCardText'),
        cover: MEDIA.driverCover,
        action: {
            label: localized('customerDriverCardButton'),
            onPress: () => onPress('driver'),
            testID: 'onboarding.customer-promo-driver',
        },
    },
    {
        key: 'vendor',
        icon: MATERIAL_ICONS.store,
        title: localized('customerVendorCardTitle'),
        subtitle: localized('customerVendorCardSubtitle'),
        text: localized('customerVendorCardText'),
        cover: MEDIA.vendorCover,
        action: {
            label: localized('customerVendorCardButton'),
            onPress: () => onPress('vendor'),
            testID: 'onboarding.customer-promo-vendor',
        },
    },
];

// «Everything you need, close by» (IconList).
export const benefitItems = () => [
    {
        key: 'stores',
        icon: MATERIAL_ICONS.store,
        title: localized('customerBenefitStoresTitle'),
        description: localized('customerBenefitStoresText'),
    },
    {
        key: 'pickup',
        icon: MATERIAL_ICONS.takeout,
        title: localized('customerBenefitPickupTitle'),
        description: localized('customerBenefitPickupText'),
    },
    {
        key: 'rides',
        icon: MATERIAL_ICONS.driver,
        title: localized('customerBenefitRidesTitle'),
        description: localized('customerBenefitRidesText'),
    },
    {
        key: 'one',
        icon: 'cellphone',
        title: localized('customerBenefitOneTitle'),
        description: localized('customerBenefitOneText'),
    },
];

// «Choose the service you need» (ImageCards).
export const serviceCards = () => [
    {
        key: 'food',
        title: localized('customerServiceFoodTitle'),
        text: localized('customerServiceFoodText'),
        cover: MEDIA.serviceFood,
    },
    {
        key: 'groceries',
        title: localized('customerServiceGroceriesTitle'),
        text: localized('customerServiceGroceriesText'),
        cover: MEDIA.serviceGroceries,
    },
    {
        key: 'stores',
        title: localized('customerServiceStoresTitle'),
        text: localized('customerServiceStoresText'),
        cover: MEDIA.serviceStores,
    },
    {
        key: 'rides',
        title: localized('rideAndShareApp'),
        text: localized('customerServiceRidesText'),
        cover: MEDIA.serviceRides,
    },
];

// «Get started with Daxir» (StepList).
export const stepItems = () => [
    {
        key: 'account',
        icon: MATERIAL_ICONS.account,
        title: localized('customerStepAccountTitle'),
        description: localized('customerStepAccountText'),
    },
    {
        key: 'location',
        icon: MATERIAL_ICONS.location,
        title: localized('customerStepLocationTitle'),
        description: localized('customerStepLocationText'),
    },
    {
        key: 'service',
        icon: MATERIAL_ICONS.cart,
        title: localized('customerStepServiceTitle'),
        description: localized('customerStepServiceText'),
    },
    {
        key: 'pay',
        icon: 'credit-card',
        title: localized('customerStepPayTitle'),
        description: localized('customerStepPayText'),
    },
];

// «What you need to get started» (IconCards).
export const requirementItems = () => [
    {
        key: 'account',
        icon: MATERIAL_ICONS.account,
        title: localized('customerRequirementAccountTitle'),
        text: localized('customerRequirementAccountText'),
    },
    {
        key: 'location',
        icon: MATERIAL_ICONS.location,
        title: localized('customerRequirementLocationTitle'),
        text: localized('customerRequirementLocationText'),
    },
    {
        key: 'payment',
        icon: 'credit-card',
        title: localized('customerRequirementPaymentTitle'),
        text: localized('customerRequirementPaymentText'),
    },
];

// «Frequently asked questions» (FaqAccordion).
export const faqItems = () => [
    { key: 'where', question: localized('customerFaqWhereQuestion'), answer: localized('customerFaqWhereAnswer') },
    { key: 'order', question: localized('customerFaqOrderQuestion'), answer: localized('customerFaqOrderAnswer') },
    { key: 'pickup', question: localized('customerFaqPickupQuestion'), answer: localized('customerFaqPickupAnswer') },
    { key: 'ride', question: localized('customerFaqRideQuestion'), answer: localized('customerFaqRideAnswer') },
    { key: 'pay', question: localized('customerFaqPayQuestion'), answer: localized('customerFaqPayAnswer') },
    { key: 'cancel', question: localized('customerFaqCancelQuestion'), answer: localized('customerFaqCancelAnswer') },
    {
        key: 'partner',
        question: localized('customerFaqPartnerQuestion'),
        answer: localized('customerFaqPartnerAnswer'),
    },
];

// The site's footer as the CustomerApp public pages show it (Core/siteFooter: its sections, links and words), as
// SiteFooter's sections. Links do nothing here; a host passes each one's `href` and its navigation (`onPress`).
// Each language by its own name (W3C «Language negotiation»), the same in every language.
const LANGUAGE_NAMES = Object.freeze({ en: 'English', es: 'Español' });
const NEW_TAB = Object.freeze({ target: '_blank', rel: 'noopener noreferrer' });
// The app's page in each store, as the CustomerApp footer links it (siteFooterLinks `appStoreUrl`).
const STORE_URLS = Object.freeze({
    appStore: () => 'https://apps.apple.com/us/app/daxir-delivery-taxi-ride/id6463773841',
    googlePlay: (language) => `https://play.google.com/store/apps/details?id=com.daxir&hl=${language}`,
});
const pageLanguage = () => (currentLocale().startsWith('es') ? 'es' : 'en');

export const FOOTER_SECTIONS = Object.freeze({
    legal: () => ({
        key: 'legal',
        title: localized('siteFooter.sections.legal'),
        links: ['privacy', 'terms'].map((key) => ({
            key,
            label: localized(`siteFooter.links.${key}`),
            onPress: noop,
        })),
    }),
    partners: () => ({
        key: 'partners',
        title: localized('siteFooter.sections.partners'),
        links: [
            { key: 'driver', label: localized('becomeDriver'), onPress: noop },
            { key: 'vendor', label: localized('registerYourBusiness'), onPress: noop },
        ],
    }),
    contact: () => ({
        key: 'contact',
        title: localized('siteFooter.sections.contact'),
        links: [{ key: 'privacyEmail', label: 'privacy@daxir.com', href: 'mailto:privacy@daxir.com' }],
    }),
    social: () => ({
        key: 'social',
        title: localized('siteFooter.sections.social'),
        links: [
            { key: 'instagram', icon: 'instagram', url: 'https://www.instagram.com/daxir_official/' },
            { key: 'facebook', icon: 'facebook', url: 'https://www.facebook.com/daxirofficial' },
        ].map(({ key, icon, url }) => ({
            key,
            icon,
            label: localized(`siteFooter.social.${key}`),
            href: url,
            hrefAttrs: NEW_TAB,
        })),
    }),
    apps: () => ({
        key: 'apps',
        title: localized('siteFooter.sections.apps'),
        links: ['appStore', 'googlePlay'].map((store) => ({
            key: store,
            label: localized(`siteFooter.apps.${store}`),
            image: MEDIA.badges[store][pageLanguage()],
            href: STORE_URLS[store](pageLanguage()),
            hrefAttrs: NEW_TAB,
        })),
    }),
});

// The site's other languages, for the footer's bottom row (the page's own language is not offered).
export const footerLanguageProps = () => ({
    languageLabel: localized('siteFooter.sections.language'),
    languageLinks: Object.keys(LANGUAGE_NAMES)
        .filter((key) => key !== pageLanguage())
        .map((key) => ({ key, label: LANGUAGE_NAMES[key], lang: key, onPress: noop })),
});

export const footerCopyright = () =>
    localized('siteFooter.copyright', { year: new Date().getFullYear(), company: 'Daxir' });

// A public page's full footer (home, privacy, terms): every section, then the copyright and the languages.
export const siteFooterProps = () => ({
    sections: ['legal', 'partners', 'contact', 'social', 'apps'].map((key) => FOOTER_SECTIONS[key]()),
    ...footerLanguageProps(),
    copyright: footerCopyright(),
    navigationLabel: localized('siteFooter.navigationLabel'),
});

// The host's choice of service, CustomerApp's welcome segmented buttons (its `ui.platform`): `platform` the chosen one,
// `onPlatformPress` the choice.
export const ServicePicker = ({ platform, onPlatformPress }) => (
    <SegmentedButtonGroup
        data={[
            { label: localized('rideAndShareApp'), value: LOGISTICS_PLATFORMS.rideshare, icon: 'hail' },
            { label: localized('deliveryApp'), value: LOGISTICS_PLATFORMS.shopping, icon: 'store' },
        ]}
        onPress={onPlatformPress}
        value={platform}
    />
);

// The choice of service as a host keeps it, `platform` the one chosen first: `children({platform, servicePicker})`.
export const WithServices = ({ platform: initialPlatform = LOGISTICS_PLATFORMS.rideshare, children }) => {
    const [platform, setPlatform] = useState(initialPlatform);
    return children({
        platform,
        servicePicker: <ServicePicker platform={platform} onPlatformPress={setPlatform} />,
    });
};

// The sign-in the host puts under the hero's text, here without a backend: CustomerApp's welcome form
// (`Form.EmailOrPhoneSwitcher` and the social providers as `MultiProvidersLogin` composes them) from the library's own
// pieces.
export const SignIn = () => {
    return (
        <>
            <EmailOrPhoneSwitcher
                signUpTitle="createAccount"
                email=""
                password=""
                showConfirmPasswordInput={false}
                showResetPassword
                onPhoneNumberLoginPress={noop}
                onEmailPasswordLoginPress={noop}
                onSignupPress={noop}
                onForgotPasswordPress={noop}
                onResendCodePress={noop}
                onConfirmCodePress={noop}
                onDismiss={noop}
                onFailure={noop}
                inputActionHandler={noop}
            />
            <SocialAuthentication onApplePress={noop} onGooglePress={noop} />
        </>
    );
};

// The window the host gives a page: its scroll (ScreenWrapper) at the window's height. The welcome is a navigator's
// screen without a header, so the phone field's country picker (CountryPicker, useHeaderHeight) reads a height of 0;
// stories have no navigator, so the story gives it that.
export const PageScreen = ({ children }) => {
    const { height } = useWindowDimensions();
    return (
        <Provider>
            <HeaderHeightContext.Provider value={0}>
                <View style={{ height }}>
                    <ScreenWrapper withTopInset>{children}</ScreenWrapper>
                </View>
            </HeaderHeightContext.Provider>
        </Provider>
    );
};

// A story in the screen alone (no page frame): for parts that span the window, as a band does.
export const onPageScreen = (Story) => (
    <PageScreen>
        <Story />
    </PageScreen>
);

// A Landing story inside the page's layout: the screen, then the page's frame (its width and margins for the window),
// so a component shows where and how the page lays it out at every window size (Storybook's viewport toolbar).
export const inLandingLayout = (Story) => (
    <PageScreen>
        <LandingPage>
            <Story />
        </LandingPage>
    </PageScreen>
);
