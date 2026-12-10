import React from 'react';
import renderer, { act } from 'react-test-renderer';

import BlurPlaceholder from '../BlurPlaceholder';

// Skia's pieces are jest.setup.js's stand-ins, carrying the props the placeholder draws with.

const PLACEHOLDER = 'https://ik.imagekit.io/x/a.jpg?tr=ar-16-9:w-40';

const render = (props) => {
    let tree;
    act(() => {
        tree = renderer.create(<BlurPlaceholder {...props} />);
    });
    return tree;
};
const byName = (tree, name) => tree.root.findAll((node) => node.type.displayName === name);

// m3.material.io's thumbnail placeholder: the copy covering the slot, and over it the copy blurred by 8 (its
// backdrop-filter) and by a blur easing from 50 (its filter animation).
describe('BlurPlaceholder', () => {
    it('covers the slot with the copy, and over it the copy blurred by 8 inside a blur starting at 50', () => {
        const tree = render({ uri: PLACEHOLDER, borderRadius: 12 });
        const [canvas] = byName(tree, 'SkiaCanvas');
        expect(canvas.props.pointerEvents).toBe('none');
        expect(canvas.props.style).toEqual(expect.arrayContaining([{ borderRadius: 12, overflow: 'hidden' }]));

        const images = byName(tree, 'SkiaImage');
        expect(images).toHaveLength(2);
        images.forEach((image) => {
            expect(image.props.image).toEqual({ uri: PLACEHOLDER });
            expect(image.props.fit).toBe('cover');
        });

        const [outer, inner] = byName(tree, 'SkiaBlur');
        expect(outer.props.mode).toBe('decal');
        expect(outer.props.blur.value).toBe(50);
        expect(inner.props).toEqual(expect.objectContaining({ blur: 8, mode: 'clamp' }));
    });
});
