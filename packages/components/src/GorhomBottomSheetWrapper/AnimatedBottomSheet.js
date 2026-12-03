import React, { forwardRef, useCallback, useMemo } from 'react';
import BottomSheet, { BottomSheetBackdrop } from '@jmstechnologiesinc/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Dimensions, Platform, StyleSheet } from 'react-native';
import { appTheme } from '../Theme/appTheme';

const screenHeight = Dimensions.get('window').height;
export const MIDDLE_SNAP_POINT = screenHeight * 0.75;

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
            // The sheet's look, as @gorhom/bottom-sheet takes it; each defaults to this wrapper's own (PaneLayout passes
            // MD3's standard bottom sheet).
            style,
            backgroundStyle = styles.backgroundStyle,
            backgroundComponent,
            handleComponent,
            animationConfigs,
            children,
        },
        ref
    ) => {
        const insets = useSafeAreaInsets();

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

        return (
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
                backgroundStyle={backgroundStyle}
                backgroundComponent={backgroundComponent}
                handleComponent={handleComponent}
                animationConfigs={animationConfigs}
                style={style ?? sheetStyle}
                onChange={onChange}
            >
                {children}
            </BottomSheet>
        );
    }
);

const styles = StyleSheet.create({
    backgroundStyle: {
        backgroundColor: appTheme.colors.background,
    },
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
