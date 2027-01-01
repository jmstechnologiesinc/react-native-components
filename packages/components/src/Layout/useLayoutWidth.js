import { useLayoutEffect, useRef, useState } from 'react';

import { useAvailableWidth } from './LayoutContext';

/**
 * The width of a view that stands inside padding the layout does not hand down (a third-party container's own:
 * Paper's `Card.Content`), read before the first paint: React's measure-before-paint (`useLayoutEffect`, react.dev
 * «Measuring layout before the browser repaints the screen») on the view's `getBoundingClientRect()`, the DOM's on the
 * web and React Native's DOM node API on native (New Architecture). The state it sets renders again before anything
 * is painted, so the view is never drawn at another width first.
 *
 * What is kept is the padding, the parents' width less the view's: the view is its parents' width less that padding,
 * so a new width from the parents shows in the render it comes in. It is measured again only when the width its
 * parents give changes (a resized window, a rotated phone), never on its own `onLayout`: a view on a screen kept
 * mounted under another (React Navigation hides it with `display: none` on the web, 0 wide) measures nothing and keeps
 * the padding it had, so it still follows its parents while hidden. Until a measurement stands (a renderer with no
 * layout, as tests'), the parents' width stands in (`useAvailableWidth`).
 *
 * A view that is 0 wide when it should be measured (one born on that hidden screen) is watched until its first width,
 * and no longer: nothing else would tell that its screen is shown again, its parents' width being the same. Only the
 * web hides a screen that way, so the browser's ResizeObserver is enough; native has none and keeps the size.
 *
 * @returns {[React.RefObject, number]} the ref to put on the view, and its width
 */
export const useLayoutWidth = () => {
    const ref = useRef(null);
    const available = useAvailableWidth();
    const [padding, setPadding] = useState(null);
    useLayoutEffect(() => {
        const view = ref.current;
        const measure = () => {
            const width = view?.getBoundingClientRect?.().width;
            if (width) setPadding(available - width);
            return Boolean(width);
        };
        if (measure() || !view || typeof window === 'undefined' || !window.ResizeObserver) return undefined;
        const observer = new window.ResizeObserver(() => {
            if (measure()) observer.disconnect();
        });
        observer.observe(view);
        return () => observer.disconnect();
    }, [available]);
    return [ref, padding === null ? available : Math.max(0, available - padding)];
};

export default useLayoutWidth;
