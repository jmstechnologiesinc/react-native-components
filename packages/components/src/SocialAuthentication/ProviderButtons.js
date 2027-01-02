import React from 'react';
import { Image } from 'react-native';

import FormButton from '../Form/FormButton';
import { localized } from '../Localization/Localization';
import { useInstantWait } from '../useInstantWait';

/**
 * The providers' sign-in buttons, on Paper's outlined button, so they are as tall, as wide and as round as the other
 * ways in. Google's is Paper's own, with Google's logo as its icon (owner, 2027-01-01, over the fill, stroke and title
 * colours of Google's branding guidelines); Apple's is its light button, in Apple's colours (owner, 2026-12-22).
 */

// Apple, Human Interface Guidelines › Sign in with Apple: the white style with an outline, its logo and title black.
const APPLE_COLORS = Object.freeze({ fill: '#FFFFFF', stroke: '#000000', text: '#000000' });

// Google's «G» in its own colours, from its download bundle (signin-assets.zip, Android + Web, Light, 4x), without the
// white the file paints behind it, which would stand out on a button with no fill. Its size is Paper's icon's.
const GOOGLE_LOGO = Object.freeze({ source: require('./assets/google-g.png') });
// Apple's logo for a 40 pt button (appleid.cdn-apple.com/appleid/button/logo, 4x; «Incorporating Sign in with Apple
// into other platforms»). The file is as tall as the button (HIG), whose outline lies on the file's blank edge: its own
// padding places the logo.
const APPLE_LOGO = Object.freeze({ source: require('./assets/apple-logo.png'), size: 40 });

// HIG: the title of a custom button is 43% of its height, 17 of 40.
const APPLE_TITLE_SIZE = 17;

// A function, since Paper tints an image it is given to the button's colour.
const brandLogo = ({ source, size }) => {
    const BrandLogo = ({ size: iconSize }) => {
        const side = size ?? iconSize;
        return <Image source={source} accessible={false} style={{ width: side, height: side }} />;
    };
    return BrandLogo;
};
const GoogleLogo = brandLogo(GOOGLE_LOGO);
const AppleLogo = brandLogo(APPLE_LOGO);

/**
 * `isLoading`: the sign-in is on its way. Its wait is drawn only past MD3's instant wait (m3.material.io, Loading
 * indicator › Usage: «Instant (under 200ms) No indicator»); the button is disabled from its first frame. `colors`: a
 * provider's own, over Paper's; Apple's fill is also its logo file's.
 */
const ProviderButton = ({ colors, logo, titleStyle, isLoading = false, onPress, children }) => {
    const isPastInstant = useInstantWait(isLoading);
    return (
        <FormButton
            mode="outlined"
            icon={logo}
            textColor={colors?.text}
            style={colors && { backgroundColor: colors.fill, borderColor: colors.stroke }}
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
    <ProviderButton logo={GoogleLogo} {...props}>
        {localized('continueGoogle')}
    </ProviderButton>
);

/** @param {{isLoading?: boolean, onPress: () => void}} props */
export const AppleButton = (props) => (
    <ProviderButton colors={APPLE_COLORS} logo={AppleLogo} titleStyle={{ fontSize: APPLE_TITLE_SIZE }} {...props}>
        {localized('continueApple')}
    </ProviderButton>
);
