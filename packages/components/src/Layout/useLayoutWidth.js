import { useLayoutEffect, useRef, useState } from 'react';

import { useAvailableWidth } from './LayoutContext';

/**
 * The width of a view that stands inside padding the layout does not hand down (a third-party container's own:
 * Paper's `Card.Content`), read before the first paint: React's measure-before-paint (`useLayoutEffect`, react.dev
 * «Measuring layout before the browser repaints the screen») on the view's `getBoundingClientRect()`, the DOM's on the
 * web and React Native's DOM node API on native (New Architecture). The state it sets renders again before anything
 * is painted, so the view is never drawn at another width first.
 *
 * It is measured again only when the width its parents give changes (a resized window, a rotated phone), never on its
 * own `onLayout`: a view on a screen kept mounted under another (React Navigation hides it with `display: none` on the
 * web, 0 wide) keeps its width. Until a measurement stands for the parents' current width (a renderer with no layout,
 * as tests'), their width stands in (`useAvailableWidth`).
 *
 * @returns {[React.RefObject, number]} the ref to put on the view, and its width
 */
export const useLayoutWidth = () => {
    const ref = useRef(null);
    const available = useAvailableWidth();
    const [measured, setMeasured] = useState(null);
    useLayoutEffect(() => {
        const width = ref.current?.getBoundingClientRect?.().width;
        if (width) setMeasured({ forAvailable: available, width });
    }, [available]);
    return [ref, measured && measured.forAvailable === available ? measured.width : available];
};

export default useLayoutWidth;
