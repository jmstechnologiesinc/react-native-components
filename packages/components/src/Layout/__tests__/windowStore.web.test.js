// The web twin of the window store (../windowStore.web.js), required by its own path as the web bundler resolves it
// (`.web.js` first). The suite runs in Node, which has no DOM: the root element, the visual viewport and the
// ResizeObserver are stand-ins that report what a browser lays out, in the frame it lays it out (2026-12-03: the
// window's `resize` events come 40–65 ms later, so the panes were decided late).
let observed;
let disconnected;
beforeEach(() => {
    observed = null;
    disconnected = false;
    global.document = { documentElement: { clientWidth: 1000, clientHeight: 700 } };
    global.window.visualViewport = undefined;
    global.window.ResizeObserver = class {
        constructor(callback) {
            this.callback = callback;
        }
        observe(target) {
            observed = { target, report: this.callback };
        }
        disconnect() {
            disconnected = true;
        }
    };
});
afterEach(() => {
    delete global.document;
    delete global.window.ResizeObserver;
    delete global.window.visualViewport;
});

const freshStore = () => {
    let store;
    jest.isolateModules(() => {
        store = require('../windowStore.web');
    });
    return store;
};

it('reports the size the browser laid out, from the root, to every subscriber, once per new size', () => {
    const { getWindow, subscribe } = freshStore();
    expect(getWindow()).toEqual({ width: 1000, height: 700 });
    const first = jest.fn();
    const second = jest.fn();
    const unsubscribeFirst = subscribe(first);
    const unsubscribeSecond = subscribe(second);
    expect(observed.target).toBe(global.document.documentElement);

    Object.assign(global.document.documentElement, { clientWidth: 720 });
    observed.report();
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 1]);
    expect(getWindow()).toEqual({ width: 720, height: 700 });
    // The same size again is no change: React keeps what it drew.
    const same = getWindow();
    observed.report();
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 1]);
    expect(getWindow()).toBe(same);

    // The observer stops with the last subscriber.
    unsubscribeFirst();
    expect(disconnected).toBe(false);
    unsubscribeSecond();
    expect(disconnected).toBe(true);
});

it('measures as Dimensions does: the visual viewport at its scale where there is one', () => {
    global.window.visualViewport = { width: 500, height: 300, scale: 2 };
    expect(freshStore().getWindow()).toEqual({ width: 1000, height: 600 });
});
