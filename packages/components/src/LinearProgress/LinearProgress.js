import React from 'react';

import { View } from 'react-native';
import { ProgressBar } from 'react-native-paper';

import { appTheme } from '../Theme/appTheme';
import { useInstantWait } from '../useInstantWait';

// The MD3 linear progress indicator's track height: 4 dp, the spacing grid's first step (Paper draws its track at it).
const TRACK_HEIGHT = appTheme.spacing.x1;

/**
 * The MD3 linear progress indicator: Paper's `ProgressBar` in a box of the indicator's own height. On the web Paper's
 * ProgressBar fills its parent (`height: '100%'`); in a container that takes the height of its content, the bar takes
 * the whole container and covers what stands above it (a section's title). The box gives it the height it is drawn at.
 *
 * An indeterminate one is a wait of unknown length: it is drawn only past MD3's instant wait (m3.material.io, Loading
 * indicator › Usage: «Instant (under 200ms) No indicator»), through Paper's own `visible`, so its box keeps its place
 * meanwhile. A determinate one shows its progress at once.
 *
 * @param {object} props Paper ProgressBar's (`progress`, `indeterminate`, `visible`, `color`, `accessibilityLabel`,
 *     `testID`, …); `style` lays out the indicator (its margins, its position) and goes on the box
 */
const LinearProgress = ({ style, indeterminate, visible = true, ...rest }) => {
    const isPastInstant = useInstantWait(indeterminate && visible);
    const shown = visible && (!indeterminate || isPastInstant);
    // Hidden, its box keeps its place but it is no progress bar to assistive technology: Paper's own stays in the tree
    // with its label (only `busy` changes), so a screen reader found «Loading …» with nothing loading (owner,
    // 2026-12-09).
    return (
        <View
            style={[{ height: TRACK_HEIGHT }, style]}
            aria-hidden={!shown}
            accessibilityElementsHidden={!shown}
            importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
        >
            <ProgressBar {...rest} indeterminate={indeterminate} visible={shown} />
        </View>
    );
};

export default LinearProgress;
