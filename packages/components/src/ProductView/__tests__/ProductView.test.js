jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { StyleSheet } from 'react-native';
import { Provider, Text } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import PhotoGallery from '../../PhotoGallery/PhotoGallery';
import PhotoGalleryFrame from '../../PhotoGallery/PhotoGalleryFrame';
import ProductView from '../ProductView';

// The Figma product preview panel (owner, 2026-12-02): its gallery card square (Android's 1:1), its close only
// where the host closes the preview, and nothing drawn for photos a product does not have.

jest.useFakeTimers();

const mounted = [];

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    mounted.push(tree);
    return tree;
};

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
        jest.runOnlyPendingTimers();
    });
});

beforeAll(() => setI18nConfig());

const closeOf = (tree) => tree.root.findAll((node) => node.props.testID === 'product-view-close');

describe('ProductView', () => {
    it('frames its photos in the panel’s gallery card, the close over it when the host closes the preview', () => {
        const onClose = jest.fn();
        const tree = render(
            <ProductView title="Salmon" formattedPrice="$18.90" photos={['products/a.jpg']} onClose={onClose} />
        );

        const [gallery] = tree.root.findAllByType(PhotoGallery);
        expect(gallery.props.kind).toBe('product');
        expect(gallery.props.frameStyle).toMatchObject({
            borderRadius: appTheme.roundness * 4,
            borderWidth: 1,
            borderColor: appTheme.colors.outlineVariant,
            backgroundColor: appTheme.colors.secondaryContainer,
        });

        act(() => closeOf(tree)[0].props.onPress());
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('draws no gallery without photos, and no close unless the host passes one', () => {
        const tree = render(<ProductView title="Soup" formattedPrice="$7.00" photos={[]} />);

        expect(tree.root.findAllByType(PhotoGallery)).toHaveLength(0);
        expect(closeOf(tree)).toHaveLength(0);
    });

    // The host puts the title in its app bar once the content scrolls past it (owner, 2026-12-04), as the store does:
    // the view reports the title's distance from its top, the content's place under a banner included.
    it("reports its title's distance from the view's top", () => {
        const onLayoutTitleOffsetY = jest.fn();
        const tree = render(
            <ProductView title="Soup" formattedPrice="$7.00" photos={[]} onLayoutTitleOffsetY={onLayoutTitleOffsetY} />
        );
        const layout = (y) => ({ nativeEvent: { layout: { x: 0, y, width: 360, height: 40 } } });
        const withLayout = tree.root.findAll((node) => typeof node.type === 'string' && node.props.onLayout);
        const [content, titleBlock] = withLayout;

        act(() => titleBlock.props.onLayout(layout(240)));
        expect(onLayoutTitleOffsetY).toHaveBeenLastCalledWith(240);
        act(() => content.props.onLayout(layout(56)));
        expect(onLayoutTitleOffsetY).toHaveBeenLastCalledWith(296);
    });

    // Before any product is chosen (owner, 2026-12-05): the photo's frame alone, empty, on a neutral surface.
    it('draws only the empty photo frame, on a neutral surface, before a product is chosen', () => {
        const tree = render(<ProductView isPlaceholder />);

        const [frame] = tree.root.findAllByType(PhotoGalleryFrame);
        expect(frame.props.photo).toBeUndefined();
        expect(frame.props.kind).toBe('product');
        expect(frame.props.children).toBeUndefined();
        expect(StyleSheet.flatten(frame.props.style)).toMatchObject({
            borderRadius: appTheme.roundness * 4,
            borderWidth: 1,
            borderColor: appTheme.colors.outlineVariant,
            backgroundColor: appTheme.colors.surfaceContainerHigh,
        });
        expect(tree.root.findAllByType(Text)).toHaveLength(0);
    });
});
