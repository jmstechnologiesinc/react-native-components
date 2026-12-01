import React from 'react';

import { View } from 'react-native';
import { ProgressBar } from 'react-native-paper';

import { appTheme } from '../Theme/appTheme';

// The MD3 linear progress indicator's track height: 4 dp, the spacing grid's first step (Paper draws its track at it).
const TRACK_HEIGHT = appTheme.spacing.x1;

/**
 * The MD3 linear progress indicator: Paper's `ProgressBar` in a box of the indicator's own height. On the web Paper's
 * ProgressBar fills its parent (`height: '100%'`); in a container that takes the height of its content, the bar takes
 * the whole container and covers what stands above it (a section's title). The box gives it the height it is drawn at.
 *
 * @param {object} props Paper ProgressBar's (`progress`, `indeterminate`, `color`, `accessibilityLabel`, `testID`, …);
 *     `style` lays out the indicator (its margins, its position) and goes on the box
 */
const LinearProgress = ({ style, ...rest }) => (
    <View style={[{ height: TRACK_HEIGHT }, style]}>
        <ProgressBar {...rest} />
    </View>
);

export default LinearProgress;
