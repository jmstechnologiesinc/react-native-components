import React from 'react';
import renderer, { act } from 'react-test-renderer';

import ImageKitPlaceholderImage from '../ImageKitPlaceholderImage';

// ImageKit's documented loading placeholder: the blurred copy behind the photo while it loads, removed once loaded.

const PHOTO = 'https://ik.imagekit.io/x/a.jpg?tr=ar-16-9:w-750,c-at_max';
const PLACEHOLDER = 'https://ik.imagekit.io/x/a.jpg?tr=ar-16-9:q-10,bl-90:w-750,c-at_max';

const render = (props) => {
    let tree;
    act(() => {
        tree = renderer.create(<ImageKitPlaceholderImage {...props} />);
    });
    return tree;
};
const byTestID = (tree, testID) => tree.root.findAll((node) => node.props.testID === testID && node.props.source);

describe('ImageKitPlaceholderImage', () => {
    it('shows the placeholder behind the photo while it loads, and removes it once loaded', () => {
        const tree = render({ uri: PHOTO, placeholderUri: PLACEHOLDER });
        expect(byTestID(tree, 'imagekit-placeholder')[0].props.source.uri).toBe(PLACEHOLDER);
        expect(byTestID(tree, 'imagekit-image')[0].props.source.uri).toBe(PHOTO);

        act(() => byTestID(tree, 'imagekit-image')[0].props.onLoad());
        expect(byTestID(tree, 'imagekit-placeholder')).toHaveLength(0);
    });

    it('shows the placeholder again for a new photo until it loads', () => {
        const tree = render({ uri: PHOTO, placeholderUri: PLACEHOLDER });
        act(() => byTestID(tree, 'imagekit-image')[0].props.onLoad());
        act(() => tree.update(<ImageKitPlaceholderImage uri={`${PHOTO}2`} placeholderUri={`${PLACEHOLDER}2`} />));
        expect(byTestID(tree, 'imagekit-placeholder')[0].props.source.uri).toBe(`${PLACEHOLDER}2`);
    });

    it('without a placeholder (a public photo) shows the photo alone', () => {
        const tree = render({ uri: PHOTO });
        expect(byTestID(tree, 'imagekit-placeholder')).toHaveLength(0);
        expect(byTestID(tree, 'imagekit-image')[0].props.source.uri).toBe(PHOTO);
    });
});
