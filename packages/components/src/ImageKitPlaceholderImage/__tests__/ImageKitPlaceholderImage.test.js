import React from 'react';
import renderer, { act } from 'react-test-renderer';

import ImageKitPlaceholderImage from '../ImageKitPlaceholderImage';

// The app's blurred placeholder draws with Skia, whose native canvas no test environment has; its drawing is
// BlurPlaceholder's own test. Here it is a stand-in carrying what it is handed.
jest.mock('../BlurPlaceholder', () => {
    const { View } = require('react-native');
    return ({ uri, borderRadius }) => <View testID="imagekit-placeholder" uri={uri} borderRadius={borderRadius} />;
});

// A photo loading as m3.material.io's thumbnails: its 40 px copy blurred behind it while it loads, removed once loaded.

const PHOTO = 'https://ik.imagekit.io/x/a.jpg?tr=ar-16-9:w-750,c-at_max';
const PLACEHOLDER = 'https://ik.imagekit.io/x/a.jpg?tr=ar-16-9:w-40';

const render = (props) => {
    let tree;
    act(() => {
        tree = renderer.create(<ImageKitPlaceholderImage {...props} />);
    });
    return tree;
};
const placeholders = (tree) => tree.root.findAll((node) => node.props.testID === 'imagekit-placeholder' && node.props.uri);
const photo = (tree) => tree.root.findAll((node) => node.props.testID === 'imagekit-image' && node.props.source)[0];

describe('ImageKitPlaceholderImage', () => {
    it('shows the blurred copy behind the photo while it loads, with its corners, and removes it once loaded', () => {
        const tree = render({ uri: PHOTO, placeholderUri: PLACEHOLDER, imageStyle: { borderRadius: 12 } });
        expect(placeholders(tree)[0].props.uri).toBe(PLACEHOLDER);
        expect(placeholders(tree)[0].props.borderRadius).toBe(12);
        expect(photo(tree).props.source.uri).toBe(PHOTO);

        act(() => photo(tree).props.onLoad());
        expect(placeholders(tree)).toHaveLength(0);
    });

    it('shows the blurred copy again for a new photo until it loads', () => {
        const tree = render({ uri: PHOTO, placeholderUri: PLACEHOLDER });
        act(() => photo(tree).props.onLoad());
        act(() => tree.update(<ImageKitPlaceholderImage uri={`${PHOTO}2`} placeholderUri={`${PLACEHOLDER}2`} />));
        expect(placeholders(tree)[0].props.uri).toBe(`${PLACEHOLDER}2`);
    });

    it('without a placeholder (a public photo) shows the photo alone', () => {
        const tree = render({ uri: PHOTO });
        expect(placeholders(tree)).toHaveLength(0);
        expect(photo(tree).props.source.uri).toBe(PHOTO);
    });
});
