import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BottomSheetView } from '@jmstechnologiesinc/bottom-sheet';
import { Surface } from 'react-native-paper';

import { AnimatedBottomSheet } from '../GorhomBottomSheetWrapper/AnimatedBottomSheet';
import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';
import { STANDARD_SPRINGS, springConfig } from '../Theme/motion';
import { paneMetrics } from './metrics';
import { PaneSurfaceContext } from './Pane';

// The sheet's state, for its handle: gorhom renders the handle as a component of its own.
const SheetStateContext = createContext({ expanded: false, onToggle: null, testID: null });

/**
 * MD3's drag handle (androidx compose material3 BottomSheetDefaults.DragHandle): 32 × 4 in `onSurfaceVariant`, 22 dp
 * above and below for a 48 dp target. It drags the sheet (gorhom's handle gesture) and, as Compose's, expands or
 * collapses it when activated, so a keyboard or a screen reader reaches both heights.
 */
const DragHandle = () => {
    const theme = useAppTheme();
    const metrics = paneMetrics(theme);
    const { expanded, onToggle, testID } = useContext(SheetStateContext);
    return (
        <Pressable
            role="button"
            aria-label={localized('global.bottomSheetDragHandle')}
            aria-expanded={expanded}
            accessibilityHint={localized(expanded ? 'global.collapseBottomSheet' : 'global.expandBottomSheet')}
            onPress={onToggle}
            style={[styles.handle, { paddingVertical: metrics.dragHandleVerticalPadding }]}
            testID={`${testID}-handle`}
        >
            <View
                style={{
                    width: metrics.dragHandle.width,
                    height: metrics.dragHandle.height,
                    borderRadius: metrics.dragHandle.height / 2,
                    backgroundColor: theme.colors.onSurfaceVariant,
                }}
            />
        </Pressable>
    );
};

/** The sheet's container: MD3's level 1 shadow under the background gorhom styles (`backgroundStyle`). */
const Background = ({ style }) => <Surface elevation={1} style={style} pointerEvents="none" />;

/**
 * An MD3 standard bottom sheet (androidx compose material3 BottomSheetScaffold): non-modal, beside the content it
 * covers, between two heights — `peekHeight` collapsed (MD3's 56 plus the bottom inset the sheet clears) and its
 * content's height expanded — by drag or by its handle. Container `surfaceContainerLow` with the «extra large» top
 * corners and level 1 shadow, motion the standard scheme's default spatial spring. It is the library's one draggable
 * sheet (`GorhomBottomSheetWrapper`'s `AnimatedBottomSheet`, @gorhom/bottom-sheet) dressed in MD3's values;
 * PaneLayout draws L2B's supporting pane in it on compact windows.
 *
 * @param {{expanded: boolean, onExpandedChange: (expanded: boolean) => void, peekHeight: number,
 *     bottomInset?: number, accessibilityLabel?: string, children?: React.ReactNode, testID?: string}} props
 *     testIDs `<testID>`, `<testID>-handle` (default `standard-bottom-sheet`)
 */
const StandardBottomSheet = ({
    expanded,
    onExpandedChange,
    peekHeight,
    bottomInset = 0,
    accessibilityLabel,
    children,
    testID = 'standard-bottom-sheet',
}) => {
    const theme = useAppTheme();
    const metrics = paneMetrics(theme);
    const sheetRef = useRef(null);
    // The peek, then the content's own height (gorhom's dynamic sizing adds it): index 0 collapsed, 1 expanded.
    const snapPoints = useMemo(() => [peekHeight], [peekHeight]);
    const animationConfigs = useMemo(() => springConfig(STANDARD_SPRINGS.defaultSpatial), []);
    const backgroundStyle = useMemo(
        () => ({
            backgroundColor: theme.colors.surfaceContainerLow,
            borderTopLeftRadius: metrics.bottomSheetRadius,
            borderTopRightRadius: metrics.bottomSheetRadius,
        }),
        [metrics.bottomSheetRadius, theme.colors.surfaceContainerLow]
    );

    useEffect(() => {
        sheetRef.current?.snapToIndex(expanded ? 1 : 0);
    }, [expanded]);

    const onChange = useCallback(
        (index) => {
            if (index >= 0 && index > 0 !== expanded) onExpandedChange(index > 0);
        },
        [expanded, onExpandedChange]
    );
    const onToggle = useCallback(() => onExpandedChange(!expanded), [expanded, onExpandedChange]);
    const sheetState = useMemo(() => ({ expanded, onToggle, testID }), [expanded, onToggle, testID]);

    return (
        <SheetStateContext.Provider value={sheetState}>
            <AnimatedBottomSheet
                ref={sheetRef}
                snapPointIndex={expanded ? 1 : 0}
                snapPoints={snapPoints}
                enableDynamicSizing
                onChange={onChange}
                style={styles.sheet}
                backgroundStyle={backgroundStyle}
                backgroundComponent={Background}
                handleComponent={DragHandle}
                animationConfigs={animationConfigs}
            >
                <BottomSheetView>
                    <View
                        style={{ paddingBottom: bottomInset }}
                        role="region"
                        aria-label={accessibilityLabel}
                        testID={testID}
                    >
                        {/* What stands in the sheet stands on its container (final review revision §2.3 rule 5). */}
                        <PaneSurfaceContext.Provider value={theme.colors.surfaceContainerLow}>
                            {children}
                        </PaneSurfaceContext.Provider>
                    </View>
                </BottomSheetView>
            </AnimatedBottomSheet>
        </SheetStateContext.Provider>
    );
};

const styles = StyleSheet.create({
    handle: {
        alignItems: 'center',
    },
    // The container's shadow is the background's (MD3 level 1), not the wrapper's own.
    sheet: {},
});

export default StandardBottomSheet;
