import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';

import { cancelAnimation, Easing, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { Blur, Canvas, Image, useImage } from 'react-native-skia';

import { BACKDROP_BLUR, BLUR_ANIMATION } from './blurPlaceholderEffect';

// CSS's `ease`, the curve of Material Design's site's animation.
const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

/**
 * A photo's loading placeholder in an app, drawn as Material Design's site draws its thumbnails' (BlurPlaceholder.web.js
 * draws it with the site's own CSS): the 40 px copy covering the slot, and over it the same copy blurred by 8 (the
 * site's `backdrop-filter`) and by a blur that eases from 50 to 8 over 3 s, once (the site's `filter` animation, gone
 * when it ends). Skia's Blur is a Gaussian sigma, as a CSS blur's radius; Reanimated runs the animation on the UI
 * thread, and with the device's reduced motion setting on it ends at once (withTiming's default
 * `ReduceMotion.System`), so the blur is at rest (WCAG 2.3.3). The inner blur extends the copy's edges (`clamp`) as a backdrop has no edge; the outer one fades them
 * (`decal`), as a CSS filter fades its element's.
 *
 * @param {{uri: string, borderRadius?: number}} props
 */
const BlurPlaceholder = ({ uri, borderRadius }) => {
    const image = useImage(uri);
    const size = useSharedValue({ width: 0, height: 0 });
    const width = useDerivedValue(() => size.value.width);
    const height = useDerivedValue(() => size.value.height);
    const blur = useSharedValue(BLUR_ANIMATION.from);

    useEffect(() => {
        blur.value = withTiming(BLUR_ANIMATION.to, { duration: BLUR_ANIMATION.duration, easing: EASE }, (finished) => {
            if (finished) blur.value = 0;
        });
        return () => cancelAnimation(blur);
    }, [blur]);

    return (
        <Canvas
            style={[StyleSheet.absoluteFill, { borderRadius, overflow: 'hidden' }]}
            onSize={size}
            pointerEvents="none"
            testID="imagekit-placeholder"
        >
            <Image image={image} fit="cover" x={0} y={0} width={width} height={height} />
            <Image image={image} fit="cover" x={0} y={0} width={width} height={height}>
                <Blur blur={blur} mode="decal">
                    <Blur blur={BACKDROP_BLUR} mode="clamp" />
                </Blur>
            </Image>
        </Canvas>
    );
};

export default BlurPlaceholder;
