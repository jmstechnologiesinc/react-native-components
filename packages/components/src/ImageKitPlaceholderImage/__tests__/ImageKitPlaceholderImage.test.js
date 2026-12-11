import React from 'react';
import { StyleSheet, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { appTheme } from '../../Theme/appTheme';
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

    // Owner, 2026-12-11: a rotated phone, or a list laid out in other columns, loaded its photos again.
    it('at another size, or drawn again, has the photo it loaded before in its place, with no blur', () => {
        const small = 'https://ik.imagekit.io/x/seen.jpg?tr=ar-16-9:w-750,c-at_max';
        const large = 'https://ik.imagekit.io/x/seen.jpg?tr=ar-16-9:w-1200,c-at_max';
        const placeholderUri = 'https://ik.imagekit.io/x/seen.jpg?tr=ar-16-9:w-40';
        const loadedBefore = (tree) =>
            tree.root.findAll((node) => node.props.testID === 'imagekit-loaded-before' && node.props.source)[0];
        const tree = render({ uri: small, placeholderUri });
        act(() => photo(tree).props.onLoad());

        act(() => tree.update(<ImageKitPlaceholderImage uri={large} placeholderUri={placeholderUri} />));
        expect(placeholders(tree)).toHaveLength(0);
        expect(loadedBefore(tree).props.source.uri).toBe(small);

        const again = render({ uri: large, placeholderUri });
        expect(placeholders(again)).toHaveLength(0);
        expect(loadedBefore(again).props.source.uri).toBe(small);
    });

    // Owner, 2026-12-11: `secondaryContainer` is peach in Daxir's scheme.
    it("until it loads, its place is the cards' surface, with the photo's corners", () => {
        const [place] = render({ uri: PHOTO, imageStyle: { borderRadius: 12 } }).root.findAllByType(View);
        expect(StyleSheet.flatten(place.props.style)).toEqual({
            backgroundColor: appTheme.colors.elevation.level1,
            borderRadius: 12,
        });
    });

    it('without a placeholder (a public photo) shows the photo alone', () => {
        const tree = render({ uri: PHOTO });
        expect(placeholders(tree)).toHaveLength(0);
        expect(photo(tree).props.source.uri).toBe(PHOTO);
    });
});
