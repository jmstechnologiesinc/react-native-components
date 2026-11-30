import React from 'react';

import { LOGISTICS_PLATFORMS } from '@jmstechnologiesinc/commons';

import ScreenWrapper from '../ScreenWrapper';
import LandingHero from './LandingHero';
import { heroWords, inLandingLayout, MEDIA, noop, ServicePicker, SignIn } from './storyMedia';

// The hero in the page's layout, composed from its parts. From MD3's expanded window up the main column stands beside
// the aside (2 : 3); on narrower windows the aside follows it.
export default {
    title: 'packages/Landing/LandingHero',
    decorators: [inLandingLayout],
};

// The main column as a host writes it: headline, then the service choice under its heading and the sign-in.
const MainColumn = () => {
    const words = heroWords();
    return (
        <LandingHero.Main>
            <LandingHero.Headline title={words.title} text={words.text} />
            <LandingHero.SignIn>
                <ScreenWrapper.Section title={words.servicesTitle}>
                    <ServicePicker platform={LOGISTICS_PLATFORMS.rideshare} onPlatformPress={noop} />
                </ScreenWrapper.Section>
                <SignIn />
            </LandingHero.SignIn>
        </LandingHero.Main>
    );
};

// The photograph covers its whole pane, the two panes as tall as the first screen.
export const PhotoFillsPane = () => (
    <LandingHero>
        <MainColumn />
        <LandingHero.Aside>
            <LandingHero.Photo photo={MEDIA.heroDelivery} fill />
        </LandingHero.Aside>
    </LandingHero>
);
PhotoFillsPane.storyName = 'Photo fills its pane';

// The photograph in a card's media frame, centred against the main column.
export const PhotoInFrame = () => (
    <LandingHero>
        <MainColumn />
        <LandingHero.Aside>
            <LandingHero.Photo photo={MEDIA.heroDelivery} />
        </LandingHero.Aside>
    </LandingHero>
);
PhotoInFrame.storyName = 'Photo in its frame';

// No aside: the main column alone.
export const WithoutAside = () => (
    <LandingHero>
        <MainColumn />
    </LandingHero>
);
WithoutAside.storyName = 'Without aside';
