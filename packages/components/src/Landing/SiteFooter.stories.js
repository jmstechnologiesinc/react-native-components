import React from 'react';

import { localized } from '../Localization/Localization';
import SiteFooter from './SiteFooter';
import { FOOTER_SECTIONS, footerCopyright, footerLanguageProps, onPageScreen, siteFooterProps } from './storyMedia';

// The site's footer as the CustomerApp public pages show it (Core/siteFooter: its sections, links and words), laid out
// as Material's own site lays out its footer (m3.material.io).
export default {
    title: 'packages/Landing/SiteFooter',
    decorators: [onPageScreen],
    // Edge to edge: the footer spans the window, as a host shows it.
    parameters: { layout: 'fullscreen' },
};

// A public page's footer (home, privacy, terms): every section, then the copyright.
export const Site = () => <SiteFooter {...siteFooterProps()} testID="site-footer" />;

// A sign-in or sign-up page's shorter footer: the legal documents, the profiles, the stores and the language.
export const SignIn = () => (
    <SiteFooter
        sections={['legal', 'social', 'apps'].map((key) => FOOTER_SECTIONS[key]())}
        {...footerLanguageProps()}
        navigationLabel={localized('siteFooter.navigationLabel')}
        testID="site-footer"
    />
);
SignIn.storyName = 'Sign-in';

// As Material's own site: the site in a few words beside the sections, the legal documents in the bottom row with the
// copyright.
export const WithAbout = () => (
    <SiteFooter
        about={{ text: localized('customerHeroText') }}
        sections={['partners', 'contact', 'social', 'apps'].map((key) => FOOTER_SECTIONS[key]())}
        {...footerLanguageProps()}
        bottomLinks={FOOTER_SECTIONS.legal().links}
        copyright={footerCopyright()}
        navigationLabel={localized('siteFooter.navigationLabel')}
        testID="site-footer"
    />
);
WithAbout.storyName = 'With about and bottom links';
