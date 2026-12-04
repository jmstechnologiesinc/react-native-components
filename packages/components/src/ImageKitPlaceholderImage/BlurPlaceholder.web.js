import React, { useCallback } from 'react';

import { BACKDROP_BLUR, BLUR_ANIMATION } from './blurPlaceholderEffect';

const BLUR_KEYFRAMES = [{ filter: `blur(${BLUR_ANIMATION.from}px)` }, { filter: `blur(${BLUR_ANIMATION.to}px)` }];
const BLUR_TIMING = { duration: BLUR_ANIMATION.duration, easing: 'ease' };
// A reader who asked for reduced motion sees the blur at rest, as the animation ends (WCAG 2.3.3; MDN
// prefers-reduced-motion). The Web Animations API does not follow that setting on its own.
const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * A photo's loading placeholder on the web, with Material Design's site's own CSS (m3.material.io
 * `.thumb-container.blur-bg`): the 40 px copy as the slot's background, covering it, and an `::after`-like layer over it
 * that blurs it by 8 (`backdrop-filter`) and runs the site's animation, a `filter` blur from 50 to 8 over 3 s, `ease`,
 * once and gone when it ends (the Web Animations API runs the site's keyframes without a stylesheet).
 *
 * @param {{uri: string, borderRadius?: number}} props
 */
const BlurPlaceholder = ({ uri, borderRadius }) => {
    const runBlur = useCallback((layer) => {
        if (layer && !prefersReducedMotion()) layer.animate(BLUR_KEYFRAMES, BLUR_TIMING);
    }, []);

    return (
        <div
            data-testid="imagekit-placeholder"
            style={{
                ...FILL,
                borderRadius,
                overflow: 'hidden',
                backgroundImage: `url(${uri})`,
                backgroundSize: 'cover',
                backgroundPosition: '50% center',
                backgroundRepeat: 'no-repeat',
            }}
        >
            <div ref={runBlur} style={{ ...FILL, borderRadius, backdropFilter: `blur(${BACKDROP_BLUR}px)` }} />
        </div>
    );
};

const FILL = { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' };

export default BlurPlaceholder;
