import React from 'react';
import renderer, { act } from 'react-test-renderer';

import ImageKitWebImage from '../ImageKitWebImage.web';

// The web bundle resolves the placeholder to its web file; Jest resolves an app's.
jest.mock('../BlurPlaceholder', () => require('../BlurPlaceholder.web'));

// The web's photo: ImageKit's React Image with its responsive srcset for the slot (1× and 2×), loading as
// m3.material.io's thumbnails: hidden behind its blurred copy until it has loaded.

// What a caller hands it (`imageKit`): the photo's path, the endpoint, a store cover's cut and the slot's width.
const imageKitCardSource = (src, width) => ({
    imageKit: {
        src,
        urlEndpoint: 'https://ik.imagekit.io/test',
        transformation: [{ aspectRatio: '16-9', focus: 'auto', quality: 80 }],
        width,
    },
    lqipUri: `https://ik.imagekit.io/test/${src}?tr=ar-16-9,fo-auto,q-80:q-10,bl-90`,
});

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
            /\/vendors\/a\.jpg\?tr=ar-16-9,fo-auto,q-80:w-384,c-at_max 1x, .*\/vendors\/a\.jpg\?tr=ar-16-9,fo-auto,q-80:w-750,c-at_max 2x$/
        );
        expect(img.props.loading).toBe('lazy');
    });

    // As m3.material.io's thumbnails: the photo hidden and the blurred copy in its place until it has loaded, then the
    // photo whole, at once.
    it('keeps the photo hidden behind its blurred copy until it has loaded', () => {
        const source = imageKitCardSource('vendors/a.jpg', 364);
        const tree = render({
            imageKit: source.imageKit,
            placeholderUri: source.lqipUri,
            loading: 'eager',
            fetchPriority: 'high',
        });
        const img = () => tree.root.findByType('img');
        const placeholders = () => tree.root.findAll((node) => node.props['data-testid'] === 'imagekit-placeholder');
        expect(placeholders()[0].props.style.backgroundImage).toBe(`url(${source.lqipUri})`);
        expect(img().props.style.visibility).toBe('hidden');
        expect(img().props.loading).toBe('eager');
        expect(img().props.fetchPriority).toBe('high');

        act(() => img().props.onLoad());
        expect(placeholders()).toHaveLength(0);
        expect(img().props.style.visibility).toBe('visible');
    });
});
