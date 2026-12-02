import React from 'react';

import { StyleSheet } from 'react-native';

import { SegmentedButtons } from 'react-native-paper';
import { interpunct } from '@jmstechnologiesinc/commons';

import { SIZE_CLASS } from '../Layout/metrics';
import { useWindowSizeClass } from '../Layout/useWindowSizeClass';
import { useAppTheme } from '../Theme/appTheme';

/**
 * Paper's MD3 segmented buttons over `data` (`{ value, label, subLabel?, … }` each). An option's `subLabel` (its
 * description, e.g. a fulfillment method's distance and fee) rides in its own segment's label, after the option's name
 * (owner, 2026-12-02), so each option carries its own terms; Paper's label is one line.
 */
const SegmentedButtonGroup = ({ data, title, onPress, value, ...rest }) => {
    const { roundness } = useAppTheme();
    // A compact window's group takes the whole width, its segments sharing it (owner, 2026-12-02); wider, the MD3 row
    // as wide as its content (styles below).
    const fill = useWindowSizeClass().sizeClass === SIZE_CLASS.COMPACT;
    // Paper draws a lone option as a group's first segment, its trailing side open (SegmentedButtons.tsx: `segment`
    // 'first' for index 0; utils.ts getSegmentedButtonBorderRadius). A segment's own style comes last
    // (SegmentedButtonItem.tsx), so the lone one gets back Paper's corner (5 × roundness) and MD3 outline (1 dp) there;
    // the clip keeps its ripple inside that corner.
    const lone = data?.length === 1 && {
        borderTopRightRadius: 5 * roundness,
        borderBottomRightRadius: 5 * roundness,
        borderEndWidth: 1,
        overflow: 'hidden',
    };

    return (
        <SegmentedButtons
            value={value}
            onValueChange={onPress}
            buttons={data?.map(({ label, subLabel, ...item }) => ({
                ...item,
                label: interpunct([label, subLabel]),
                style: [fill ? styles.shared : styles.button, lone],
            }))}
            style={fill ? null : styles.group}
            {...rest}
        />
    );
};

// MD3's segmented button row (Compose SingleChoiceSegmentedButtonRow): as wide as its content (`width(IntrinsicSize.
// Min)`, never the full width), from the leading edge (owner, 2026-12-02), and no wider than its container, its
// segments then shrinking and their one-line labels cut. Each segment is its label's width: Compose's equal segments
// (`weight(1f)`, each the widest's) need every segment measured, which Paper's segment does not allow (it forwards no
// `onLayout`) — a listed deviation; equal shares instead (`flex: 1`) cut the longer labels even where they fit.
const styles = StyleSheet.create({
    button: {
        flexShrink: 1,
        flexBasis: 'auto',
        minWidth: 0,
    },
    group: { alignSelf: 'flex-start', maxWidth: '100%' },
    // Compact: the whole width in equal shares.
    shared: { flex: 1 },
});

export default SegmentedButtonGroup;
