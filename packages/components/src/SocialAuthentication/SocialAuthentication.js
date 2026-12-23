import React from 'react';
import ScreenWrapper from '../ScreenWrapper';
import { useInstantWait } from '../useInstantWait';
import { AppleButton, GoogleButton } from './ProviderButtons';

const SocialAuthentication = ({
    isAppleLoading,
    isGoogleLoading,
    isFacebookLoading,
    onApplePress,
    onGooglePress,
    onFacebookPress,
}) => {
    // Facebook's wait is its button's, as Apple's and Google's (owner, 2026-12-07); the button itself is still hidden
    // below, so the wait shows once it is drawn again.
    const isFacebookPastInstant = useInstantWait(isFacebookLoading);
    return (
        <>
            <ScreenWrapper.Section>
                <AppleButton isLoading={isAppleLoading} onPress={onApplePress} />
            </ScreenWrapper.Section>
            <ScreenWrapper.Section>
                <GoogleButton isLoading={isGoogleLoading} onPress={onGooglePress} />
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
