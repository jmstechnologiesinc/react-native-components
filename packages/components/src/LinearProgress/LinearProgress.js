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
 * A determinate one carries its value as ARIA props too (daxir-qa #119). Paper states it only as RN's
 * `accessibilityValue` object, which react-native-web 0.21 does not translate to the DOM, so on the web the bar was a
 * `progressbar` with no value: Chrome exposed it as indeterminate («busy»). `aria-valuemin/max/now`, with Paper's own
 * values (0, 100, the rounded percent of `progress`, 0 by default), reach the DOM through the `rest` Paper spreads on its
 * view, and React Native takes the same props. An indeterminate one carries none (WAI-ARIA 1.2 `progressbar`: «If the
 * progressbar is indeterminate, the author SHOULD omit the aria-valuenow attribute»).
 *
 * @param {object} props Paper ProgressBar's (`progress`, `indeterminate`, `visible`, `color`, `accessibilityLabel`,
 *     `testID`, …); `style` lays out the indicator (its margins, its position) and goes on the box
 */
const LinearProgress = ({ style, indeterminate, visible = true, progress, ...rest }) => {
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
            <ProgressBar
                {...rest}
                {...(indeterminate
                    ? {}
                    : { 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round((progress ?? 0) * 100) })}
                progress={progress}
                indeterminate={indeterminate}
                visible={shown}
            />
        </View>
    );
};

export default LinearProgress;
