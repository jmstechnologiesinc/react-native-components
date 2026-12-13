import React, { useEffect, useState } from 'react';

import { Linking } from 'react-native';
import { AppLifecycle } from 'react-native-applifecycle';
import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

import { isWeb } from '../accessibility';
import { localized } from '../Localization/Localization';
import StatusBanner from '../StatusBanner/StatusBanner';

import { isLocationRefused } from './utils';

/**
 * Whether the person refused the location for good (`isLocationRefused`), read without a prompt when the screen opens
 * and again each time the app comes back (from Settings, the person may have turned it on). The setter marks a refusal
 * the person just gave at the prompt. Messaging program A1: one permission flow, asked only when the person wants the
 * location.
 *
 * @returns {[boolean, (refused: boolean) => void]}
 */
export const useLocationRefused = () => {
    const [refused, setRefused] = useState(false);
    useEffect(() => {
        let isCurrent = true;
        const read = () =>
            isLocationRefused()
                .then((isRefused) => {
                    if (isCurrent) setRefused(isRefused);
                })
                .catch(() => {});
        read();
        const listener = AppLifecycle.addEventListener('change', (state) => {
            if (state === 'active') read();
        });
        return () => {
            isCurrent = false;
            listener.remove();
        };
    }, []);
    return [refused, setRefused];
};

/**
 * The location refused: the pane's banner (MD3's card, StatusBanner) with the other way on, typing the address
 * (`onTypeAddress`), and on the phone the way to Settings. It never asks again by itself (messaging program A1;
 * developer.android.com, Request runtime permissions: when the person declines, let them go on without the feature).
 *
 * @param {{onTypeAddress?: () => void, testID?: string}} props testID default `location-refused`
 */
export const LocationRefusedBanner = ({ onTypeAddress, testID = 'location-refused' }) => {
    const actions = [];
    if (onTypeAddress) actions.push({ label: localized('enterNewLocation'), onPress: onTypeAddress });
    if (!isWeb()) actions.push({ label: localized('goToSettings'), onPress: () => Linking.openSettings() });
    return (
        <StatusBanner
            tone={null}
            icon={MATERIAL_ICONS.location}
            message={localized(isWeb() ? 'locationPermissionDeniedBrowser' : 'locationPermissionMessage')}
            actions={actions}
            testID={testID}
        />
    );
};
