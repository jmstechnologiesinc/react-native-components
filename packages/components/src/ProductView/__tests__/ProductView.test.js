jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import PhotoGallery from '../../PhotoGallery/PhotoGallery';
import ProductView from '../ProductView';
import StatusBanner from '../../StatusBanner/StatusBanner';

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

    // Messaging program C4: one banner for the pane, the server's reason first.
    it('tells every reason in one banner, the server’s refusal first', () => {
        const tree = render(
            <ProductView
                title="Ajiaco"
                refusal="Not available. Opens at 5:00 PM"
                fulfillmentMethodErrorMessage="No pickup"
            />
        );
        const banners = tree.root.findAllByType(StatusBanner);
        expect(banners).toHaveLength(1);
        expect(banners[0].props.message).toBe('Not available. Opens at 5:00 PM\nNo pickup Try again later.');
    });

    // daxir-qa #359: the server words how many are left where the store shows its stock; the view only says it.
    it('says how many are left when the server tells it, as the banner’s last line, and nothing otherwise', () => {
        const alone = render(<ProductView title="Ajiaco" stockText="Only 3 left" />);
        expect(alone.root.findAllByType(StatusBanner).map((banner) => banner.props.message)).toEqual(['Only 3 left']);

        const withReason = render(
            <ProductView title="Ajiaco" fulfillmentMethodErrorMessage="No pickup" stockText="Only 3 left" />
        );
        expect(withReason.root.findByType(StatusBanner).props.message).toBe('No pickup Try again later.\nOnly 3 left');

        const untold = render(<ProductView title="Ajiaco" stockText={null} />);
        expect(untold.root.findAllByType(StatusBanner)).toHaveLength(0);
    });

    // daxir-qa #363: what the person can do about the refusal («Change address») is the banner's action, and only
    // with a refusal.
    it('draws the refusal’s actions in its banner, and none without a refusal', () => {
        const changeAddress = [{ label: 'Change address', onPress: jest.fn() }];
        const refused = render(
            <ProductView title="Ajiaco" refusal="Does not deliver to your address" refusalActions={changeAddress} />
        );
        expect(refused.root.findByType(StatusBanner).props.actions).toBe(changeAddress);

        const notRefused = render(
            <ProductView title="Ajiaco" stockText="Only 3 left" refusalActions={changeAddress} />
        );
        expect(notRefused.root.findByType(StatusBanner).props.actions).toBeUndefined();
    });
});
