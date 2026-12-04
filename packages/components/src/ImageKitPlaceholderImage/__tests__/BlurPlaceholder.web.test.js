import React from 'react';
import renderer, { act } from 'react-test-renderer';

import BlurPlaceholder from '../BlurPlaceholder.web';

const PLACEHOLDER = 'https://ik.imagekit.io/x/a.jpg?tr=ar-16-9:w-40';

// m3.material.io's thumbnail placeholder with its own CSS: the copy as the slot's background, and over it a layer that
// blurs it by 8 and runs the site's animation (blur 50 → 8, 3 s, ease, once).
describe('BlurPlaceholder (web)', () => {
    it("draws the copy as the slot's background, blurred by 8, and runs the site's blur animation", () => {
        const animate = jest.fn();
        let tree;
        act(() => {
            tree = renderer.create(<BlurPlaceholder uri={PLACEHOLDER} borderRadius={12} />, {
                createNodeMock: () => ({ animate }),
            });
        });
        const [slot, layer] = tree.root.findAllByType('div');
        expect(slot.props.style).toEqual(
            expect.objectContaining({
                backgroundImage: `url(${PLACEHOLDER})`,
                backgroundSize: 'cover',
                borderRadius: 12,
                overflow: 'hidden',
            })
        );
        expect(layer.props.style).toEqual(expect.objectContaining({ backdropFilter: 'blur(8px)', borderRadius: 12 }));
        expect(animate).toHaveBeenCalledWith([{ filter: 'blur(50px)' }, { filter: 'blur(8px)' }], {
            duration: 3000,
            easing: 'ease',
        });
    });

    // WCAG 2.3.3: a reader who asked for reduced motion sees the blur at rest.
    it('leaves the blur at rest when the reader asked for reduced motion', () => {
        const animate = jest.fn();
        const matchMedia = window.matchMedia;
        window.matchMedia = (query) => ({ matches: query === '(prefers-reduced-motion: reduce)' });
        try {
            act(() => {
                renderer.create(<BlurPlaceholder uri={PLACEHOLDER} />, { createNodeMock: () => ({ animate }) });
            });
        } finally {
            window.matchMedia = matchMedia;
        }
        expect(animate).not.toHaveBeenCalled();
    });
});
