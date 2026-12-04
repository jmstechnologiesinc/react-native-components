import { Dimensions } from 'react-native';

import { getWindow, subscribe } from '../windowStore';
import { restoreWindow } from './__fixtures__/window';

// The native window store (../windowStore.js) over React Native's Dimensions, which sends its `change` event for a
// font scale or a screen-only change too, the window's size unchanged (F-25): the store tells its subscribers only of
// a new size, once, as the web twin does.

const INITIAL_WINDOW = Dimensions.get('window');
const setDimensions = (window) => Dimensions.set({ window: { ...INITIAL_WINDOW, ...window } });

afterEach(restoreWindow);

it('tells every subscriber of a new size once, and nothing of an event with the size unchanged', () => {
    setDimensions({ width: 400, height: 800 });
    const first = jest.fn();
    const second = jest.fn();
    const unsubscribeFirst = subscribe(first);
    const unsubscribeSecond = subscribe(second);
    const before = getWindow();
    expect(before).toEqual({ width: 400, height: 800 });

    setDimensions({ width: 400, height: 800, fontScale: 2 });
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([0, 0]);
    expect(getWindow()).toBe(before);

    setDimensions({ width: 800, height: 400 });
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([1, 1]);
    expect(getWindow()).toEqual({ width: 800, height: 400 });

    unsubscribeFirst();
    unsubscribeSecond();
});

it('reads the window afresh once no one observes it, so a later tree never starts from a size gone (F-23)', () => {
    setDimensions({ width: 400, height: 800 });
    const unsubscribe = subscribe(() => {});
    expect(getWindow()).toEqual({ width: 400, height: 800 });
    unsubscribe();

    setDimensions({ width: 1000, height: 700 });
    expect(getWindow()).toEqual({ width: 1000, height: 700 });
});

it('holds the window as it is when the first subscriber comes, a change since the render included', () => {
    setDimensions({ width: 400, height: 800 });
    expect(getWindow()).toEqual({ width: 400, height: 800 });
    // Changed between the render that read it and the subscription, which nothing observed yet.
    setDimensions({ width: 700, height: 800 });
    const unsubscribe = subscribe(() => {});
    expect(getWindow()).toEqual({ width: 700, height: 800 });
    unsubscribe();
});
