import React, { useEffect, useState } from 'react';

import { View } from 'react-native';

import { ActivityIndicator } from 'react-native-paper';

import { usePaneSurfaceColor } from '../../Layout/Pane';
import { localized } from '../../Localization/Localization';

// MD3's «instant» wait: under it, no indicator; the content is shown as soon as it comes (m3.material.io, Loading
// indicator › Usage, «Expected wait time»: «Instant (under 200ms) No indicator»).
export const INSTANT_WAIT_MS = 200;

// It paints what it stands on (`usePaneSurfaceColor`): its pane's color in a layout, the sheet's in a sheet, the
// SurfaceConfig's `oneColumnWindow` outside one, so a loading pane keeps its surface (owner, 2026-12-03, Rev 6). It
// stays opaque, so a boot or Suspense screen is still painted.
//
// It is the wait's one `progressbar`, named `label` from its first frame (m3.material.io, Progress indicators ›
// Accessibility: «Use the progress bar accessibility role, and write an accessibility label that describes the
// purpose», the process and the content, e.g. «Loading news article»). Paper's indicator inside is hidden from assistive
// technology, so the wait is announced once; it is drawn only past MD3's instant wait (owner, 2026-12-05).
const LoadingIndicator = ({ label, testID }) => {
    const [isPastInstant, setIsPastInstant] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setIsPastInstant(true), INSTANT_WAIT_MS);
        return () => clearTimeout(timer);
    }, []);

    return (
        <View
            style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: usePaneSurfaceColor() }}
            collapsable={false}
            pointerEvents="box-none"
            accessible
            role="progressbar"
            aria-busy
            aria-label={label ?? localized('global.loading')}
            testID={testID}
        >
            {isPastInstant ? (
                <View importantForAccessibility="no-hide-descendants" aria-hidden>
                    <ActivityIndicator size="large" />
                </View>
            ) : null}
        </View>
    );
};

/**
 * A wait, centred in what it fills: MD3's circular indicator, shown past the instant wait (`INSTANT_WAIT_MS`).
 *
 * @param {{isLoading?: boolean, label?: string, testID?: string}} props `label` names the process and its content
 *     («Loading orders»), default `global.loading`
 */
const TNActivityIndicator = ({ isLoading = true, label, testID }) =>
    isLoading ? <LoadingIndicator label={label} testID={testID} /> : null;

export default TNActivityIndicator;
