import React, { Children, isValidElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@jmstechnologiesinc/react-native-paper';

import { LayoutContext, useAvailableWidth, useLayoutContext } from './LayoutContext';
import { isExpandedOrWider, paneMetrics } from './metrics';
import { paneSplit } from './paneArrangement';
import { useWindowSizeClass } from './useWindowSizeClass';

/**
 * How `panes` (`{fixed?, weight?}` each, in reading order) stand in the width this subtree may use
 * (`useAvailableWidth`): `paneSplit` with the window's pane metrics. `Panes` lays its children out with it; a
 * composition that places something outside the panes by the same decision (a heading above stacked panes) reads it
 * too, so the two never disagree.
 *
 * @param {import('./paneArrangement').PaneSize[]} panes
 * @returns {{sideBySide: boolean, widths: number[]}}
 */
export const usePaneSplit = (panes) => {
    const width = useAvailableWidth();
    const { sizeClass } = useWindowSizeClass();
    const metrics = paneMetrics(useTheme(), sizeClass);
    return paneSplit(width, panes, metrics, isExpandedOrWider(sizeClass));
};

const sizeOf = (child) => ({ fixed: Boolean(child.props.fixed), weight: child.props.weight });

/**
 * Panes in reading order (its children: usually `<Pane fixed | weight surface>`, any element with those props): side
 * by side, MD3's 24 dp spacer between them, when the window is expanded or wider and every flexible pane is at least
 * MD3's fixed pane wide in the room it has (`usePaneSplit`); else one under the other in the same order, the spacer
 * between them. A fixed child is `fixedPane` wide, a flexible one takes its `weight`'s share (1 by default) of what is
 * left. Each child stands in a slot of its width and is given that width (`useAvailableWidth`), so panes nest.
 *
 * `align` places the panes against each other side by side: `stretch` (the default) makes them equally tall, `center`
 * centres them, `start` keeps their tops.
 *
 * @param {{align?: 'stretch' | 'center' | 'start', testID?: string, children?: React.ReactNode}} props testIDs
 *     `<testID>` and `<testID>-<n>` (each slot; default `panes`)
 */
const Panes = ({ align = 'stretch', testID = 'panes', children }) => {
    const { spacer } = paneMetrics(useTheme());
    const { inBody } = useLayoutContext();
    const panes = Children.toArray(children).filter(isValidElement);
    const { sideBySide, widths } = usePaneSplit(panes.map(sizeOf));
    return (
        <View testID={testID} style={[sideBySide ? [styles.row, { alignItems: ALIGN[align] }] : null, { gap: spacer }]}>
            {panes.map((child, index) => (
                <View
                    key={child.key ?? index}
                    testID={`${testID}-${index}`}
                    style={sideBySide ? slotStyle(child, widths[index]) : null}
                >
                    <LayoutContext.Provider value={{ width: widths[index], inBody, paneSlot: true }}>
                        {child}
                    </LayoutContext.Provider>
                </View>
            ))}
        </View>
    );
};

// A fixed slot is its width outright; a flexible one grows by its weight from nothing, so the row never overflows its
// parent even when the width given was a first guess.
const slotStyle = (child, width) =>
    child.props.fixed ? [styles.fixed, { width }] : [styles.flexible, { flexGrow: child.props.weight ?? 1 }];

const ALIGN = Object.freeze({ stretch: 'stretch', center: 'center', start: 'flex-start' });

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
    },
    fixed: {
        flexShrink: 0,
    },
    flexible: {
        flexBasis: 0,
        flexShrink: 1,
        minWidth: 0,
    },
});

export default Panes;
