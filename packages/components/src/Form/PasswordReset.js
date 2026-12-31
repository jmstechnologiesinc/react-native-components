import React from 'react';
import { StyleSheet } from 'react-native';

import { Button } from 'react-native-paper';

import { localized } from '../Localization/Localization';
import ScreenWrapper from '../ScreenWrapper';
import { useInstantWait } from '../useInstantWait';

/**
 * The way to a new password: MD3's text button, at the start of the line, or `expanded` to the form's width as the
 * action it stands under (owner, 2026-12-31). Its wait is drawn only past MD3's instant wait (m3.material.io, Loading
 * indicator › Usage); it is disabled from its first frame.
 *
 * @param {{expanded?: boolean, isLoading?: boolean, onPress: () => void}} props
 */
const PasswordReset = ({ expanded = false, isLoading = false, onPress }) => {
    const isPastInstant = useInstantWait(isLoading);
    return (
        <ScreenWrapper.Section>
            <Button
                mode="text"
                style={expanded ? undefined : styles.start}
                disabled={isLoading}
                loading={isPastInstant}
                onPress={onPress}
            >
                {localized('resetPassword')}
            </Button>
        </ScreenWrapper.Section>
    );
};

const styles = StyleSheet.create({
    start: {
        alignSelf: 'flex-start',
    },
});

export default PasswordReset;
