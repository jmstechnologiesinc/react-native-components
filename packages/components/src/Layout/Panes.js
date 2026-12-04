import React, { Children, isValidElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '../Theme/appTheme';

import { LayoutContext, useAvailableWidth, useLayoutContext, useLayoutValue } from './LayoutContext';
import { isExpandedOrWider, paneMetrics, sizeClassOf } from './metrics';
import { paneSplit } from './paneArrangement';
import { useSizeClass } from './useWindowSizeClass';

/**
 * How `panes` (`{fixed?, weight?}` each, in reading order) stand in the width this subtree may use
 * (`useAvailableWidth`): `paneSplit` with the pane metrics of a size class. `Panes` lays its children out with it; a
 * composition that places something outside the panes by the same decision (a heading above stacked panes) reads it
 * too, so the two never disagree.
 *
 * The class is the window's, except inside a `PaneLayout` pane, where it is that of the width given here: a local
 * arrangement takes the room its container has, the window's class deciding window-level navigation only (owner D14,
 * CN-25), the same rule as a nested `PaneLayout`.
 *
 * @param {import('./paneArrangement').PaneSize[]} panes
 * @returns {{sideBySide: boolean, widths: number[]}}
 */
export const usePaneSplit = (panes) => {
    const { inPane } = useLayoutContext();
    const width = useAvailableWidth();
    const windowClass = useSizeClass();
    const sizeClass = inPane ? sizeClassOf(width) : windowClass;
    const metrics = paneMetrics(useAppTheme(), sizeClass);
    return paneSplit(width, panes, metrics, isExpandedOrWider(sizeClass));
};

const sizeOf = (child) => ({ fixed: Boolean(child.props.fixed), weight: child.props.weight });

// What one slot gives its child: the width it has, as a slot of `Panes` (`paneSlot`), the rest as `Panes` stands
// (`inBody`, `inPane`: Panes in a PaneLayout pane keep the pane's own inset), the same value while its width stays.
const SlotLayout = ({ width, children }) => {
    const value = useLayoutValue(useLayoutContext(), { width, paneSlot: true });
    return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
};

/**
 * Panes in reading order (its children: usually `<Pane fixed | weight surface>`, any element with those props): side
 * by side, MD3's 24 dp spacer between them, when the window (in a `PaneLayout` pane, its own width) is expanded or
 * wider and every flexible pane is at least MD3's fixed pane wide in the room it has (`usePaneSplit`); else one under
 * the other in the same order, the spacer between them. A fixed child is `fixedPane` wide, a flexible one takes its `weight`'s share (1 by default) of what is
 * left. Each child stands in a slot of its width and is given that width (`useAvailableWidth`), so panes nest.
 *
 * `align` places the panes against each other side by side: `stretch` (the default) makes them equally tall, `center`
 * centres them, `start` keeps their tops.
 *
 * @param {{align?: 'stretch' | 'center' | 'start', testID?: string, children?: React.ReactNode}} props testIDs
 *     `<testID>` and `<testID>-<n>` (each slot; default `panes`)
 */
const Panes = ({ align = 'stretch', testID = 'panes', children }) => {
    const { spacer } = paneMetrics(useAppTheme());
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
                    <SlotLayout width={widths[index]}>{child}</SlotLayout>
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
