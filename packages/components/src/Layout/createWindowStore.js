/**
 * The window as an external store (`useWindowSize`), shared by the native and the web store (windowStore.js,
 * windowStore.web.js), which differ only in how they measure the window and what tells them it changed.
 *
 * One frozen object per size, so React sees a change only when the size changes: an event with the same size (a font
 * scale or a screen-only change on native, a repeated observation on the web) renders nothing. One source subscription
 * for every subscriber, while there is one: a new size is read once and told to all of them. Unobserved, the store
 * reads the window afresh, so a tree mounted after the last one left never starts from a size that has gone.
 *
 * @param {() => {width: number, height: number}} measure the window's size now, in dp
 * @param {(onChange: () => void) => () => void} observe starts following the window; returns its stop
 * @returns {{getWindow: () => {width: number, height: number}, subscribe: (onChange: () => void) => () => void}}
 */
export const createWindowStore = (measure, observe) => {
    let current = null;
    const read = () => {
        const next = measure();
        if (current === null || next.width !== current.width || next.height !== current.height) {
            current = Object.freeze({ width: next.width, height: next.height });
        }
        return current;
    };

    const listeners = new Set();
    let stopObserving = null;
    const update = () => {
        const before = current;
        if (read() !== before) listeners.forEach((listener) => listener());
    };

    // Observed, `current` follows every change; unobserved, nothing keeps it up to date.
    const getWindow = () => (stopObserving === null || current === null ? read() : current);

    const subscribe = (onChange) => {
        listeners.add(onChange);
        if (stopObserving === null) {
            stopObserving = observe(update);
            // A change between the render that read the window and this subscription told no one: React checks the
            // snapshot again after subscribing (`useSyncExternalStore`), so it must hold the window as it is now.
            read();
        }
        return () => {
            listeners.delete(onChange);
            if (listeners.size === 0 && stopObserving !== null) {
                stopObserving();
                stopObserving = null;
            }
        };
    };

    return { getWindow, subscribe };
};
