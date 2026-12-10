import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { INSTANT_WAIT_MS, useInstantWait } from '../useInstantWait';

// MD3's instant wait (m3.material.io, Loading indicator › Usage: «Instant (under 200ms) No indicator»): a wait's
// indicator is drawn only once the wait has lasted INSTANT_WAIT_MS without a break, and goes at once when it ends.

let latest = null;
const Reader = ({ active }) => {
    latest = useInstantWait(active);
    return null;
};

let tree = null;
const mount = (active) => {
    act(() => {
        tree = renderer.create(<Reader active={active} />);
    });
};
const setActive = (active) => act(() => tree.update(<Reader active={active} />));

beforeEach(() => {
    jest.useFakeTimers();
    latest = null;
});

afterEach(() => {
    act(() => tree?.unmount());
    tree = null;
    jest.useRealTimers();
});

test('the instant wait is 200 ms', () => {
    expect(INSTANT_WAIT_MS).toBe(200);
});

test('false before the instant wait, true at it', () => {
    mount(true);
    expect(latest).toBe(false);
    act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS - 1));
    expect(latest).toBe(false);
    act(() => jest.advanceTimersByTime(1));
    expect(latest).toBe(true);
});

test('false at once when the wait ends', () => {
    mount(true);
    act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS));
    expect(latest).toBe(true);
    setActive(false);
    expect(latest).toBe(false);
});

test('never true while inactive', () => {
    mount(false);
    act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS * 2));
    expect(latest).toBe(false);
});

test('a wait that ends before the instant wait draws nothing, and the next one counts from its own start', () => {
    mount(true);
    act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS - 50));
    setActive(false);
    act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS));
    expect(latest).toBe(false);

    setActive(true);
    act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS - 1));
    expect(latest).toBe(false);
    act(() => jest.advanceTimersByTime(1));
    expect(latest).toBe(true);
});

test('restarts after a wait that was drawn', () => {
    mount(true);
    act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS));
    setActive(false);
    setActive(true);
    expect(latest).toBe(false);
    act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS));
    expect(latest).toBe(true);
});
