import React from 'react';
import { Image, Platform } from 'react-native';

import FormButton from '../Form/FormButton';
import { localized } from '../Localization/Localization';
import { useInstantWait } from '../useInstantWait';

/**
 * The providers' sign-in buttons, as each provider asks for them (owner, 2026-12-22): on Paper's outlined button, so
 * they are as tall, as wide and as round as the other ways in, in the provider's own colours, which its brand rules
 * put above the theme's. Both are the providers' light button, for the app's light theme.
 */

// Google, «Sign in with Google Branding Guidelines» › Color, Light: fill, stroke (1 px) and font.
const GOOGLE_COLORS = Object.freeze({ fill: '#FFFFFF', stroke: '#747775', text: '#1F1F1F' });
// Apple, Human Interface Guidelines › Sign in with Apple: the white style with an outline, its logo and title black.
const APPLE_COLORS = Object.freeze({ fill: '#FFFFFF', stroke: '#000000', text: '#000000' });

// Google's «G», 20 dp, from its download bundle (signin-assets.zip, Android + Web, Light, 4x), as its guidelines ask
// of a custom button: never another colour or an outdated logo.
const GOOGLE_LOGO = Object.freeze({ source: require('./assets/google-g.png'), size: 20 });
// The same guidelines › Padding: from the «G» to the title, 10 on Android and the web, 12 on iOS (owner, 2026-12-23).
// Paper's button takes 16 of its title's start margin for the icon before it, so the margin is that and the gap.
const GOOGLE_LOGO_GAP = Platform.select({ ios: 12, default: 10 });
const PAPER_ICON_OVERLAP = 16;
const GOOGLE_TITLE_STYLE = Object.freeze({ marginLeft: PAPER_ICON_OVERLAP + GOOGLE_LOGO_GAP });
// Apple's logo for a 40 pt button (appleid.cdn-apple.com/appleid/button/logo, 4x; «Incorporating Sign in with Apple
// into other platforms»). The file is as tall as the button (HIG), whose outline lies on the file's blank edge: its own
// padding places the logo.
const APPLE_LOGO = Object.freeze({ source: require('./assets/apple-logo.png'), size: 40 });

// HIG: the title of a custom button is 43% of its height, 17 of 40.
const APPLE_TITLE_SIZE = 17;

// A function, since Paper tints an image it is given to the button's colour.
const brandLogo = ({ source, size }) => {
    const BrandLogo = () => <Image source={source} accessible={false} style={{ width: size, height: size }} />;
    return BrandLogo;
};
const GoogleLogo = brandLogo(GOOGLE_LOGO);
const AppleLogo = brandLogo(APPLE_LOGO);

/**
 * `isLoading`: the sign-in is on its way. Its wait is drawn only past MD3's instant wait (m3.material.io, Loading
 * indicator › Usage: «Instant (under 200ms) No indicator»); the button is disabled from its first frame, on the
 * provider's own fill, which the logo's file carries.
 */
const ProviderButton = ({ colors, logo, titleStyle, isLoading = false, onPress, children }) => {
    const isPastInstant = useInstantWait(isLoading);
    return (
        <FormButton
            mode="outlined"
            icon={logo}
            textColor={colors.text}
            style={{ backgroundColor: colors.fill, borderColor: colors.stroke }}
            labelStyle={titleStyle}
            loading={isPastInstant}
            disabled={isLoading}
            onPress={onPress}
        >
            {children}
        </FormButton>
    );
};

/** @param {{isLoading?: boolean, onPress: () => void}} props */
export const GoogleButton = (props) => (
    <ProviderButton colors={GOOGLE_COLORS} logo={GoogleLogo} titleStyle={GOOGLE_TITLE_STYLE} {...props}>
        {localized('continueGoogle')}
    </ProviderButton>
);

/** @param {{isLoading?: boolean, onPress: () => void}} props */
export const AppleButton = (props) => (
    <ProviderButton colors={APPLE_COLORS} logo={AppleLogo} titleStyle={{ fontSize: APPLE_TITLE_SIZE }} {...props}>
        {localized('continueApple')}
    </ProviderButton>
);
