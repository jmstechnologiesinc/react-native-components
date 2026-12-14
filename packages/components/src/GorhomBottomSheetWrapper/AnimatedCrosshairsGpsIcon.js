import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';
import { middleSnapPointOf } from '../GorhomBottomSheetWrapper/AnimatedBottomSheet';
import { IconButton } from 'react-native-paper';
import { appTheme } from '../Theme/appTheme';
import { localized } from '../Localization/Localization';

const SPACE = appTheme.spacing.x2;

const AnimatedCrosshairsGpsIcon = ({ animatedIndex, animatedPosition, onPress }) => {
    const [height, setHeight] = useState(0);

    const { height: screenHeight } = useSafeAreaFrame();
    const middleSnapPoint = middleSnapPointOf(useWindowDimensions().height);

    const handleOnLayout = useCallback((event) => {
        const { height: layoutHeight } = event.nativeEvent.layout;
        setHeight(layoutHeight);
    }, []);

    const containerAnimatedStyle = useAnimatedStyle(() => {
        const belowMiddlePosition = screenHeight - animatedPosition.value < middleSnapPoint;
        return {
            opacity: interpolate(animatedIndex.value, [1, 1.125], [1, 0], Extrapolation.CLAMP),
            transform: [
                {
                    translateY: belowMiddlePosition
                        ? animatedPosition.value - height - SPACE
                        : screenHeight - middleSnapPoint - height - SPACE,
                },
            ],
        };
    }, [animatedIndex, animatedPosition, height, screenHeight, middleSnapPoint]);

    const containerStyle = useMemo(() => [styles.container, {}, containerAnimatedStyle], [containerAnimatedStyle]);

    return (
        <Animated.View onLayout={handleOnLayout} style={containerStyle}>
            {/* An icon-only button names its action (Material Web icon-button.md, aria-label). */}
            <IconButton
                icon="crosshairs-gps"
                mode="contained"
                onPress={onPress}
                accessibilityLabel={localized('global.recenterMap')}
            />
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        right: 0,
        top: 0,
    },
});

export default AnimatedCrosshairsGpsIcon;
