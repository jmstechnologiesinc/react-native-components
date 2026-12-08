import React, { forwardRef, useCallback, useMemo } from 'react';
import BottomSheet, { BottomSheetBackdrop } from '@jmstechnologiesinc/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform, StyleSheet } from 'react-native';
import { LayoutContext, useLayoutContext, useLayoutValue } from '../Layout/LayoutContext';
import { PaneSurfaceProvider } from '../Layout/Pane';
import { useAppTheme } from '../Theme/appTheme';

// The middle snap point (the 75 % below) for the window as it is now: callers pass the height from
// `useWindowDimensions()`, so a rotation or a resize moves it (reactnative.dev/docs/dimensions).
export const middleSnapPointOf = (windowHeight) => windowHeight * 0.75;

const SNAP_POINTS = ['50%', '75%', '100%'];

export const AnimatedBottomSheet = forwardRef(
    (
        {
            name,
            topInset,
            snapPointIndex = 0,
            snapPoints = SNAP_POINTS,
            enableDynamicSizing = false,
            animatedIndex,
            animatedPosition,
            backdropAppearsOnIndex = 2,
            backdropDisappearsOnIndex = 1,
            isBackDropEnable = false,
            footerComponent,
            onChange,
            // The sheet's look, as @gorhom/bottom-sheet takes it; each defaults to this wrapper's own.
            style,
            backgroundStyle,
            backgroundComponent,
            handleComponent,
            animationConfigs,
            children,
        },
        ref
    ) => {
        const insets = useSafeAreaInsets();
        const theme = useAppTheme();
        // The container is MD3's bottom sheet role, `surfaceContainerLow`, from the theme in use (the provider's), not
        // a static theme's background (owner D-F4; MDC sheet tokens). The shadow below stays the wrapper's own.
        const containerBackground = useMemo(
            () => ({ backgroundColor: theme.colors.surfaceContainerLow }),
            [theme.colors.surfaceContainerLow]
        );
        // What the sheet renders (its content, its footer, its handle) stands on its container (final review revision
        // §2.3 rule 5, as StandardBottomSheet and SideSheet give it) and is a sheet's content, so it takes the pane's
        // own inset, 16, not the window's margin (owner D3; `LayoutContext.inPane`, `useSideInset`). The fork's sheet
        // renders all of it in its own tree (no portal), so the providers go around it: the footer keeps the identity
        // its caller gives it. The width stays the parent's: the sheet spans what it stands in.
        const parentLayout = useLayoutContext();
        const sheetLayout = useLayoutValue(parentLayout, { inPane: true });

        const sheetStyle = useMemo(
            () => ({
                ...styles.sheetContainer,
                ...styles.sheetContainerShadow,
            }),
            []
        );

        const renderBackdrop = useCallback(
            (props) =>
                isBackDropEnable ? (
                    <BottomSheetBackdrop
                        {...props}
                        enableTouchThrough={true}
                        pressBehavior="none"
                        appearsOnIndex={backdropAppearsOnIndex}
                        disappearsOnIndex={backdropDisappearsOnIndex}
                    />
                ) : null,
            [isBackDropEnable]
        );

        // The sheet is not one accessible element: the library's defaults (`accessible`, «Bottom Sheet», role
        // `adjustable`, which react-native-web renders as `role="slider"` with no value) would wrap the sheet's content
        // in an invalid slider and on native group it into one element. They are turned off through the library's
        // documented props, as StandardBottomSheet does (F-63 analogue).
        return (
            <PaneSurfaceProvider color={theme.colors.surfaceContainerLow}>
                <LayoutContext.Provider value={sheetLayout}>
                    <BottomSheet
                        name={name}
                        ref={ref}
                        enableDismissOnClose={false}
                        enablePanDownToClose={false}
                        topInset={topInset || insets.top}
                        index={snapPointIndex}
                        snapPoints={snapPoints}
                        enableDynamicSizing={enableDynamicSizing}
                        animatedPosition={animatedPosition}
                        animatedIndex={animatedIndex}
                        footerComponent={footerComponent}
                        backdropComponent={renderBackdrop}
                        backgroundStyle={backgroundStyle ?? containerBackground}
                        backgroundComponent={backgroundComponent}
                        handleComponent={handleComponent}
                        animationConfigs={animationConfigs}
                        style={style ?? sheetStyle}
                        onChange={onChange}
                        accessible={false}
                        accessibilityLabel={null}
                        accessibilityRole={null}
                    >
                        {children}
                    </BottomSheet>
                </LayoutContext.Provider>
            </PaneSurfaceProvider>
        );
    }
);

const styles = StyleSheet.create({
    sheetContainer: {
        borderTopStartRadius: 24,
        borderTopEndRadius: 24,
    },
    sheetContainerShadow: Platform.select({
        ios: {
            shadowOffset: {
                width: 0,
                height: 12,
            },
            shadowOpacity: 0.75,
            shadowRadius: 16.0,
            shadowColor: '#000',
        },
        android: {
            elevation: 24,
        },
        web: {
            boxShadow: '0px -4px 16px rgba(0,0,0, 0.25)',
        },
    }),
});
