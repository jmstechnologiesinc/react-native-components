import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { imageKitCardSource } from '../../utils';
import ImageKitWebImage from '../ImageKitWebImage.web';

// The web's photo: ImageKit's React Image with its responsive srcset for the slot (1× and 2×), and ImageKit's
// documented placeholder as the image's background until it has loaded.

const render = (props) => {
    let tree;
    act(() => {
        tree = renderer.create(<ImageKitWebImage {...props} />);
    });
    return tree;
};

describe('ImageKitWebImage', () => {
    it("draws ImageKit's Image with the slot's 1× and 2× candidates of the profile's photo, lazy by default", () => {
        const source = imageKitCardSource('vendors/a.jpg', 364);
        const img = render({ imageKit: source.imageKit, placeholderUri: source.lqipUri }).root.findByType('img');
        // 364 dp: ImageKit's 384 at 1×, 750 at 2×.
        expect(img.props.srcSet).toMatch(
            /\/vendors\/a\.jpg\?tr=ar-16-9,fo-auto,q-80,f-\w+:w-384,c-at_max 1x, .*\/vendors\/a\.jpg\?tr=ar-16-9,fo-auto,q-80,f-\w+:w-750,c-at_max 2x$/
        );
        expect(img.props.loading).toBe('lazy');
    });

    it("shows ImageKit's placeholder behind the image until it has loaded", () => {
        const source = imageKitCardSource('vendors/a.jpg', 364);
        const tree = render({ imageKit: source.imageKit, placeholderUri: source.lqipUri, loading: 'eager' });
        const img = () => tree.root.findByType('img');
        expect(img().props.style.backgroundImage).toBe(`url(${source.lqipUri})`);
        expect(img().props.loading).toBe('eager');

        act(() => img().props.onLoad());
        expect(img().props.style.backgroundImage).toBeUndefined();
    });
});
