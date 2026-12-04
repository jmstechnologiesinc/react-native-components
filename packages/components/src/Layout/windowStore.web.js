import { Dimensions } from 'react-native';

// The browser's viewport as an external store (`useWindowSize`), read in the frame the browser lays it out.
//
// A ResizeObserver on the root reports its new size after layout and before paint, in the frame that shows it (the
// HTML standard's «update the rendering»: resize observations after layout, before painting), and React renders that
// update before the paint (`useSyncExternalStore`, a synchronous one). The window's and the visual viewport's `resize`
// events, which react-native-web's Dimensions follows, come 40–65 ms later (measured 2026-12-03), so the layout drew
// the previous size class's panes at the new width for those frames. The size is measured as Dimensions measures it
// (the visual viewport at its scale, else the root's client box), so the two agree; Dimensions' own event stays
// subscribed for a viewport that changes without the root's box (a root not sized to it).
const measure = () => {
    if (typeof document === 'undefined') return Dimensions.get('window');
    const viewport = window.visualViewport;
    if (viewport) {
        return {
            width: Math.round(viewport.width * viewport.scale),
            height: Math.round(viewport.height * viewport.scale),
        };
    }
    const root = document.documentElement;
    return { width: root.clientWidth, height: root.clientHeight };
};

// One object per size, so React sees a change only when the size changes.
let current = null;
const read = () => {
    const next = measure();
    if (current === null || next.width !== current.width || next.height !== current.height) {
        current = Object.freeze({ width: next.width, height: next.height });
    }
    return current;
};

export const getWindow = () => current ?? read();

// One observer for every subscriber, while there is one: a new size is read once and told to all of them.
const listeners = new Set();
let stopObserving = null;
const update = () => {
    const before = current;
    if (read() !== before) listeners.forEach((listener) => listener());
};
const observe = () => {
    const subscription = Dimensions.addEventListener('change', update);
    if (typeof window === 'undefined' || !window.ResizeObserver) return () => subscription.remove();
    const observer = new window.ResizeObserver(update);
    observer.observe(document.documentElement);
    return () => {
        observer.disconnect();
        subscription.remove();
    };
};

export const subscribe = (onChange) => {
    listeners.add(onChange);
    if (stopObserving === null) stopObserving = observe();
    return () => {
        listeners.delete(onChange);
        if (listeners.size === 0 && stopObserving !== null) {
            stopObserving();
            stopObserving = null;
        }
    };
};
