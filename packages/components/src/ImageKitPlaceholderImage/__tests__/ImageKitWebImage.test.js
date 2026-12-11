import React from 'react';
import renderer, { act } from 'react-test-renderer';

import ImageKitWebImage from '../ImageKitWebImage.web';

// The web bundle resolves the placeholder to its web file; Jest resolves an app's.
jest.mock('../BlurPlaceholder', () => require('../BlurPlaceholder.web'));

// The web's photo: ImageKit's React Image with its responsive srcset, loading as m3.material.io's thumbnails: hidden
// behind its blurred copy until it has loaded.

// What a caller hands it (`imageKit`, utils' imageKitSource): the photo's path, the endpoint, a store cover's cut, the
// slot's width as `sizes` and the srcset's widths.
const imageKitCardSource = (src, width) => ({
    imageKit: {
        src,
        urlEndpoint: 'https://ik.imagekit.io/test',
        transformation: [{ aspectRatio: '16-9', focus: 'auto', quality: 80 }],
        sizes: `${width}px`,
        deviceBreakpoints: [384, 828],
        imageBreakpoints: [],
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
    // Owner, 2026-12-11: a resized window loaded its photos again.
    it("draws ImageKit's Image lazily by default, with the same srcset at every width and the slot's in sizes", () => {
        const imgAt = (width) => {
            const { imageKit } = imageKitCardSource('vendors/a.jpg', width);
            return render({ imageKit }).root.findByType('img').props;
        };
        const { srcSet, sizes, loading } = imgAt(364);
        expect(srcSet).toMatch(
            /\/vendors\/a\.jpg\?tr=ar-16-9,fo-auto,q-80:w-384,c-at_max 384w, .*\/vendors\/a\.jpg\?tr=ar-16-9,fo-auto,q-80:w-828,c-at_max 828w$/
        );
        expect(sizes).toBe('364px');
        expect(loading).toBe('lazy');
        expect(imgAt(700)).toEqual(expect.objectContaining({ srcSet, sizes: '700px' }));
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

        act(() => img().props.onLoad({ currentTarget: { currentSrc: 'https://ik.imagekit.io/test/a-828.jpg' } }));
        expect(placeholders()).toHaveLength(0);
        expect(img().props.style.visibility).toBe('visible');
    });

    // Owner, 2026-12-11: a list laid out in other columns mounts its photos again.
    it('drawn again, has the photo it loaded before in its place, with no blur', () => {
        const source = imageKitCardSource('vendors/again.jpg', 364);
        const props = { imageKit: source.imageKit, placeholderUri: source.lqipUri };
        const loaded = 'https://ik.imagekit.io/test/vendors/again-828.jpg';
        const first = render(props);
        act(() => first.root.findByType('img').props.onLoad({ currentTarget: { currentSrc: loaded } }));
        act(() => first.unmount());

        const again = render(props);
        const byTestId = (id) => again.root.findAll((node) => node.props['data-testid'] === id);
        expect(byTestId('imagekit-placeholder')).toHaveLength(0);
        expect(byTestId('imagekit-loaded-before')[0].props.src).toBe(loaded);
    });
});
