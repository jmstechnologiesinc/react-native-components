import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { useScrollDividers } from '../useScrollDividers';

let current;
const Probe = () => {
    current = useScrollDividers();
    return null;
};

const mount = () => {
    act(() => {
        renderer.create(<Probe />);
    });
};

const measure = ({ layout, content, offset = 0 }) =>
    act(() => {
        current.scrollProps.onLayout({ nativeEvent: { layout: { height: layout } } });
        current.scrollProps.onContentSizeChange(0, content);
        current.scrollProps.onScroll({ nativeEvent: { contentOffset: { y: offset } } });
    });

describe('useScrollDividers (MD3 draws a dialog divider only when content scrolls)', () => {
    it('draws none while the content fits', () => {
        mount();
        measure({ layout: 200, content: 120 });
        expect(current).toMatchObject({ top: false, bottom: false });
    });

    it('draws the one below while more content waits below', () => {
        mount();
        measure({ layout: 200, content: 500 });
        expect(current).toMatchObject({ top: false, bottom: true });
    });

    it('draws both in the middle, and only the one above at the end', () => {
        mount();
        measure({ layout: 200, content: 500, offset: 100 });
        expect(current).toMatchObject({ top: true, bottom: true });
        measure({ layout: 200, content: 500, offset: 300 });
        expect(current).toMatchObject({ top: true, bottom: false });
    });
});
