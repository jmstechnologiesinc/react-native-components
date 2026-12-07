import React from 'react';
import ScreenWrapper from '../ScreenWrapper';
import { Button } from 'react-native-paper';
import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';
import { localized } from '../Localization/Localization';
import { useInstantWait } from '../useInstantWait';

const SocialAuthentication = ({
    isAppleLoading,
    isGoogleLoading,
    isFacebookLoading,
    onApplePress,
    onGooglePress,
    onFacebookPress,
}) => {
    // Each button's wait is drawn only past MD3's instant wait (m3.material.io, Loading indicator › Usage: «Instant
    // (under 200ms) No indicator»); the button is disabled from its first frame.
    const isApplePastInstant = useInstantWait(isAppleLoading);
    const isGooglePastInstant = useInstantWait(isGoogleLoading);
    // Facebook's wait is its button's, as Apple's and Google's (owner, 2026-12-07); the button itself is still hidden
    // below, so the wait shows once it is drawn again.
    const isFacebookPastInstant = useInstantWait(isFacebookLoading);
    return (
        <>
            <ScreenWrapper.Section>
                <Button
                    loading={isApplePastInstant}
                    disabled={isAppleLoading}
                    mode="outlined"
                    onPress={onApplePress}
                    icon={MATERIAL_ICONS.apple}
                >
                    {localized('continueApple')}
                </Button>
            </ScreenWrapper.Section>
            <ScreenWrapper.Section>
                <Button
                    loading={isGooglePastInstant}
                    disabled={isGoogleLoading}
                    mode="outlined"
                    onPress={onGooglePress}
                    icon={MATERIAL_ICONS.google}
                >
                    {localized('continueGoogle')}
                </Button>
            </ScreenWrapper.Section>
            {/* <ScreenWrapper.Section>
                <Button
                    loading={isFacebookPastInstant}
                    disabled={isFacebookLoading}
                    mode="outlined"
                    onPress={onFacebookPress}
                    icon={MATERIAL_ICONS.facebook}
                >
                    {localized('continueFacebook')}
                </Button>
            </ScreenWrapper.Section> */}
        </>
    );
};

export default SocialAuthentication;
