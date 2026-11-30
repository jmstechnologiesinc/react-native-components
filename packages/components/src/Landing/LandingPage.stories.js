import React from 'react';

import { LOGISTICS_PLATFORMS } from '@jmstechnologiesinc/commons';

import ClosingInvitation from './ClosingInvitation';
import LandingHero from './LandingHero';
import LandingPage from './LandingPage';
import { closingProps, heroWords, MEDIA, noop, PageScreen, ServicePicker, SignIn } from './storyMedia';

// The page's frame: the window's width on MD3's margins (16 dp compact, 24 dp from medium up), the hero's space on top,
// then the hero and the closing invitation a section's space apart. Resize the window or pick a viewport.
export default {
    title: 'packages/Landing/LandingPage',
};

export const Frame = () => (
    <PageScreen>
        <LandingPage top="hero">
            <LandingHero>
                <LandingHero.Main>
                    <LandingHero.Headline title={heroWords().title} text={heroWords().text} />
                    <LandingHero.SignIn>
                        <ServicePicker platform={LOGISTICS_PLATFORMS.rideshare} onPlatformPress={noop} />
                        <SignIn />
                    </LandingHero.SignIn>
                </LandingHero.Main>
                <LandingHero.Aside>
                    <LandingHero.Photo photo={MEDIA.heroDelivery} />
                </LandingHero.Aside>
            </LandingHero>
            <ClosingInvitation {...closingProps()} />
        </LandingPage>
    </PageScreen>
);
