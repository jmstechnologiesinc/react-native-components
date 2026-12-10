import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { PaperProvider, Text } from 'react-native-paper';

import mockData from './mockData.json';

import * as ProductList from './ProductList';
import { HORIZONTAL_CARD_MIN_WIDTH, PRODUCT_CARD_MIN_WIDTH } from './ProductListGrid';
import { Config, configureComponents } from '../Config';
import Feed from '../Layout/Feed';
import { LayoutContext, NO_LAYOUT } from '../Layout/LayoutContext';
import {
    AdaptiveNavigationContent,
    NAVIGATION_PRESENTATION,
    useAdaptiveNavigation,
} from '../Layout/adaptiveNavigation';
import {
    LAYOUT,
    PANE,
    SIZE_CLASS,
    SIZE_CLASS_BREAKPOINTS,
    isExpandedOrWider,
    isLargeOrWider,
    paneMetrics,
} from '../Layout/metrics';
import Pane from '../Layout/Pane';
import PaneLayout from '../Layout/PaneLayout';
import MediaCard from '../MediaCard/MediaCard';
import ProductView from '../ProductView/ProductView';
import ScreenWrapperContainer from '../ScreenWrapper/ScreenWrapperContainer';
import SideNav from '../SideNav/SideNav';
import { EmptyState, ErrorState, LoadingState } from '../States/States';
import { appDarkTheme, appTheme, useAppTheme } from '../Theme/appTheme';

export default {
    title: 'packages/ProductList/Cards and grid',
};

// Fixtures: the library's menu mock (ProductList/mockData.json), plus the edge cases a catalog has.
const MENU = mockData;
const [firstProduct, secondProduct] = MENU[0].data;
const LONG_TITLE = 'Bandeja Paisa with chicharrón, chorizo, arepa, plantain, avocado and a fried egg';
const LONG_DESCRIPTION =
    'Red beans slow-cooked with pork, white rice, ground beef, chicharrón, chorizo, a fried egg, sweet plantain, ' +
    'arepa and avocado. Serves one hungry person or two light eaters.';
// A path that is not a photo: the image request fails and the card keeps its frame.
const BROKEN_PHOTO = 'https://cdn.pixabay.com/photo/0000/00/00/does-not-exist.jpg';

const withEdgeCases = (sections) => [
    {
        id: 'edge-cases',
        title: 'Edge cases',
        data: [
            { ...firstProduct, id: 'long', title: LONG_TITLE },
            { ...secondProduct, id: 'no-photo', photo: undefined, photos: [] },
            { ...firstProduct, id: 'out', title: 'Ajiaco', availability: { isOutofStock: true } },
            { ...secondProduct, id: 'broken', title: 'Broken photo', photo: BROKEN_PHOTO },
        ],
    },
    ...sections,
];

const CATALOG = withEdgeCases(MENU.map((section, index) => ({ ...section, id: `section-${index}` })));

// A large catalog: the menu repeated, 20 sections of 16 or so (≈330 cards).
const LARGE_CATALOG = Array.from({ length: 20 }, (_, round) =>
    MENU.map((section, index) => ({
        ...section,
        id: `large-${round}-${index}`,
        title: `${section.title} ${round + 1}`,
        data: section.data.map((item) => ({ ...item, id: `${item.id}-${round}` })),
    }))
)
    .flat()
    .slice(0, 20);

// A frame `width` dp wide that tells what it holds it is that wide (LayoutContext), as the rail and the panes tell their
// content: what the grid sees in a pane of that width.
const WidthFrame = ({ label, width, height = 520, children }) => {
    const { colors } = useAppTheme();
    const layout = useMemo(() => ({ ...NO_LAYOUT, width, inPane: true }), [width]);
    return (
        <View style={{ gap: 8 }}>
            <Text variant="labelLarge">{`${label} · ${Math.round(width)} dp`}</Text>
            <View style={{ width, height, backgroundColor: colors.background, borderRadius: 16, overflow: 'hidden' }}>
                <LayoutContext.Provider value={layout}>{children}</LayoutContext.Provider>
            </View>
        </View>
    );
};

const Gallery = ({ children }) => <ScrollView contentContainerStyle={{ padding: 24, gap: 32 }}>{children}</ScrollView>;

const Row = ({ children }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>{children}</View>;

// ─── Product cards ──────────────────────────────────────────────────────────────────────────────────────────────────

const CARD_WIDTH = PRODUCT_CARD_MIN_WIDTH;
const VARIANTS = [false, true].flatMap((padded) =>
    ['L', 'S'].flatMap((size) => [true, false].map((rated) => ({ padded, size, rated })))
);

const VariantCard = ({ padded, size, rated, product = firstProduct, ...props }) => (
    <View style={{ width: CARD_WIDTH }}>
        <ProductList.Card
            title={product.title}
            photo={product.photo}
            photoWidth={padded ? CARD_WIDTH - 24 : CARD_WIDTH}
            formattedPrice={product.price.formattedValue}
            rating={rated ? { value: 4, count: '128' } : undefined}
            padded={padded}
            size={size}
            onPress={() => {}}
            {...props}
        />
    </View>
);

/** Every variant of the sample's component set (Padding × Size × Rating), at the component's 160 dp. */
export const ProductCardVariants = () => (
    <Gallery>
        <Row>
            {VARIANTS.map((variant) => (
                <View key={`${variant.padded}-${variant.size}-${variant.rated}`} style={{ gap: 8 }}>
                    <Text variant="labelMedium">
                        {`Padding=${variant.padded} · ${variant.size} · Rating=${variant.rated}`}
                    </Text>
                    <VariantCard {...variant} />
                </View>
            ))}
        </Row>
    </Gallery>
);

/** Selected, favourite, disabled, without a photo, a failed photo, a long name, out of stock, in the cart. */
export const ProductCardStates = () => {
    const [favorite, setFavorite] = useState(true);
    return (
        <Gallery>
            <Row>
                <VariantCard padded size="L" rated selected />
                <VariantCard
                    padded={false}
                    size="L"
                    rated={false}
                    favorite={{ selected: favorite, onPress: () => setFavorite(!favorite) }}
                />
                <VariantCard padded size="S" rated={false} disabled />
                <VariantCard padded={false} size="S" rated={false} product={{ ...firstProduct, photo: undefined }} />
                <VariantCard padded={false} size="S" rated={false} product={{ ...firstProduct, photo: BROKEN_PHOTO }} />
                <VariantCard padded={false} size="L" rated product={{ ...firstProduct, title: LONG_TITLE }} />
                <VariantCard padded={false} size="S" rated={false} supportingText="Out of Stock" />
                <VariantCard padded={false} size="S" rated={false} cartQuantity={2} />
                <VariantCard padded size="S" rated={false} cartQuantity={12} selected />
            </Row>
        </Gallery>
    );
};

/** The sample's featured cards, Small and Large, in the system's feed. */
export const FeaturedCards = () => (
    <Gallery>
        {['small', 'large'].map((size) => (
            <WidthFrame key={size} label={`Featured ${size}`} width={size === 'small' ? 600 : 800} height={320}>
                <ScreenWrapperContainer>
                    <Feed minWidth={size === 'small' ? 269 : 379}>
                        {['Weekend combos', 'Family meals'].map((title) => (
                            <ProductList.FeaturedCard
                                key={title}
                                title={title}
                                supportingText="From $12.00"
                                actionLabel="Learn more"
                                onAction={() => {}}
                                size={size}
                            />
                        ))}
                    </Feed>
                </ScreenWrapperContainer>
            </WidthFrame>
        ))}
    </Gallery>
);

// ─── Horizontal product card (restaurant menu) ─────────────────────────────────────────────────────────────────────

const MENU_ITEMS = [
    { ...firstProduct, id: 'h1', description: 'Golden, crispy and lightly salted.' },
    { ...secondProduct, id: 'h2', description: LONG_DESCRIPTION },
    { ...firstProduct, id: 'h3', title: LONG_TITLE, photo: undefined, description: LONG_DESCRIPTION },
    { ...secondProduct, id: 'h4', title: 'Ajiaco', availability: { isOutofStock: true }, description: 'Chicken soup.' },
];

// The menu's units in the cart: one with a photo, one without.
const MENU_CART = { h2: 1, h3: 2 };

/**
 * A menu as horizontal cards, the sample's horizontal video card adapted (with and without photos); the items in the
 * cart show their units at the bottom line's end.
 */
export const HorizontalMenuCards = () => {
    const [selected, setSelected] = useState('h2');
    return (
        <Gallery>
            {[412, 900].map((width) => (
                <WidthFrame key={width} label="Menu" width={width} height={420}>
                    <ScreenWrapperContainer>
                        {/* The sample's horizontal card is 328 dp wide: the narrowest column here. */}
                        <Feed minWidth={328}>
                            {MENU_ITEMS.map((item) => (
                                <ProductList.HorizontalCard
                                    key={item.id}
                                    title={item.title}
                                    photo={item.photo}
                                    description={item.description}
                                    formattedPrice={item.price.formattedValue}
                                    isOutofStock={item.availability.isOutofStock}
                                    cartQuantity={MENU_CART[item.id]}
                                    selected={selected === item.id}
                                    onPress={() => setSelected(item.id)}
                                />
                            ))}
                        </Feed>
                    </ScreenWrapperContainer>
                </WidthFrame>
            ))}
        </Gallery>
    );
};

// ─── Adaptive product grid ─────────────────────────────────────────────────────────────────────────────────────────

const Grid = (props) => <ProductList.Grid sections={CATALOG} onPress={() => {}} {...props} />;

/**
 * The grid in the list pane each window class gives it, from the system's own geometry (Layout metrics): the class's
 * smallest window (412 for a phone), less the Expressive rail collapsed or expanded, less the fixed detail pane and the
 * spacer when the preview is open. The columns follow the pane's width alone.
 */
export const GridWindowClasses = () => {
    const { expressiveRail } = paneMetrics(appTheme);
    const windows = [[SIZE_CLASS.COMPACT, 412], ...SIZE_CLASS_BREAKPOINTS.map(([min, name]) => [name, min]).reverse()];
    // The list pane PaneLayout gives: on a phone the whole window (the app's single pane is full-bleed, `flush`);
    // wider, the window less the rail, its two margins and, with the preview open (expanded windows and wider), the
    // fixed detail pane and the spacer. The grid keeps the pane's own 16 inside it.
    const listWidth = (sizeClass, window, rail, previewOpen) => {
        if (sizeClass === SIZE_CLASS.COMPACT) return window;
        const { margin, spacer, fixedPane } = paneMetrics(appTheme, sizeClass);
        return window - rail - 2 * margin - (previewOpen ? fixedPane + spacer : 0);
    };
    return (
        <Gallery>
            {windows.map(([sizeClass, window]) => {
                const compact = sizeClass === SIZE_CLASS.COMPACT;
                const size = isLargeOrWider(sizeClass) ? 'L' : 'S';
                return (
                    <Row key={sizeClass}>
                        <WidthFrame
                            label={`${sizeClass} ${window} · ${compact ? 'modal rail' : 'rail collapsed'}`}
                            width={listWidth(sizeClass, window, compact ? 0 : expressiveRail.collapsedWidth, false)}
                        >
                            <Grid size={size} />
                        </WidthFrame>
                        {compact ? null : (
                            <WidthFrame
                                label={`${sizeClass} ${window} · rail expanded`}
                                width={listWidth(sizeClass, window, expressiveRail.expandedWidth, false)}
                            >
                                <Grid size={size} />
                            </WidthFrame>
                        )}
                        {isExpandedOrWider(sizeClass) ? (
                            <WidthFrame
                                label={`${sizeClass} ${window} · preview open`}
                                width={listWidth(sizeClass, window, expressiveRail.collapsedWidth, true)}
                            >
                                <Grid padded size={size} isSelected={(item) => item.id === 'long'} />
                            </WidthFrame>
                        ) : null}
                    </Row>
                );
            })}
        </Gallery>
    );
};

/**
 * The real thing: the app's adaptive navigation (Expressive rail on screen from medium, its menu button expanding it)
 * and the list-detail scaffold (PaneLayout L2A, flexible catalog, fixed detail), the grid in the list pane and the
 * existing product preview (ProductView) in the detail pane. Pick a product to open the preview, close it to go back.
 * Resize the browser window to cross the classes.
 */
export const GridListDetail = ({ sections = CATALOG }) => <StoreListDetail sections={sections} />;

// The catalog the list pane draws: the product grid, its cards padded while the preview is open beside it.
const renderGrid = ({ sections, product, isSelected, onPress }) => (
    <ProductList.Grid sections={sections} padded={Boolean(product)} isSelected={isSelected} onPress={onPress} />
);

// The store's list-detail scaffold, its list pane drawn by `renderCatalog`.
const StoreListDetail = ({ sections, renderCatalog = renderGrid }) => {
    const adaptive = useAdaptiveNavigation();
    const [selected, setSelected] = useState(null);
    const product = sections.flatMap((section) => section.data).find((item) => item.id === selected);
    const onRail = adaptive.presentation === NAVIGATION_PRESENTATION.RAIL;
    return (
        <View
            style={{
                height: '100vh',
                minHeight: 640,
                flexDirection: 'row',
                backgroundColor: appTheme.colors.background,
            }}
        >
            {onRail ? (
                <View style={adaptive.railStyle}>
                    <SideNav
                        variant="expressiveRail"
                        isExpanded={adaptive.railExpanded}
                        onToggle={adaptive.toggleRail}
                        menuItems={RAIL_ITEMS}
                        selectedKey="shop"
                        onPress={() => {}}
                        accessibilityRole="navigation"
                        accessibilityLabel="Navigation"
                    />
                </View>
            ) : null}
            <View style={{ flex: 1 }}>
                <AdaptiveNavigationContent adaptive={adaptive}>
                    <PaneLayout
                        layout={LAYOUT.L2A}
                        fixedPane={PANE.DETAIL}
                        activePane={product ? PANE.DETAIL : PANE.LIST}
                        onBack={() => setSelected(null)}
                        list={
                            <Pane accessibilityLabel="Catalog">
                                {renderCatalog({
                                    sections,
                                    product,
                                    isSelected: (item) => item.id === selected,
                                    onPress: (item) => setSelected(item.id),
                                })}
                            </Pane>
                        }
                        detail={
                            product ? (
                                <Pane accessibilityLabel="Product">
                                    <ScrollView>
                                        <ProductView
                                            title={product.title}
                                            formattedPrice={product.price.formattedValue}
                                            photos={product.photos}
                                            description={product.description}
                                            onClose={() => setSelected(null)}
                                        />
                                    </ScrollView>
                                </Pane>
                            ) : null
                        }
                    />
                </AdaptiveNavigationContent>
            </View>
        </View>
    );
};

const RAIL_ITEMS = [
    { key: 'shop', title: 'Shop', icon: 'storefront-outline' },
    { key: 'orders', title: 'Orders', icon: 'receipt' },
    { key: 'account', title: 'Account', icon: 'account-circle-outline' },
];

/** The same scaffold in the dark theme (appDarkTheme). */
export const GridListDetailDark = () => (
    <PaperProvider theme={appDarkTheme}>
        <GridListDetail />
    </PaperProvider>
);

/** A large catalog (≈330 cards in 20 sections) in the same scaffold. */
export const LargeCatalog = () => <GridListDetail sections={LARGE_CATALOG} />;

/** Loading, empty and failure: the library's states where the grid would be. */
export const CollectionStates = () => (
    <Gallery>
        <Row>
            <WidthFrame label="Loading" width={412} height={240}>
                <LoadingState label="Loading the menu" />
            </WidthFrame>
            <WidthFrame label="Empty" width={412} height={240}>
                <EmptyState title="No products yet" description="The store has not added products." />
            </WidthFrame>
            <WidthFrame label="Failure" width={412} height={240}>
                <ErrorState title="The menu did not load" description="Check the connection." onRetry={() => {}} />
            </WidthFrame>
        </Row>
    </Gallery>
);

// ─── Recommended layouts, with ImageKit's own transformations ─────────────────────────────────────────────────────
//
// The library cuts a product photo by its kind (utils.js, owner decisions O1/O3): an `item` is shown whole, padded white
// (`cm-pad_resize,bg-FFFFFF`); `food` fills its frame cut around its subject (`fo-auto`). Storybook has no ImageKit
// account of its own, so these stories point the library at the public sample account of ImageKit's documentation
// (`ikmedia`, the photos imagekit.io/docs uses) through `configureComponents`, the library's way for a host to set
// IMAGEKIT_URL, and give back the previous value on leaving. Names and prices are sample values.

const IMAGEKIT_SAMPLES = 'ikmedia';

const ImageKitSamples = ({ children }) => {
    // Set before the first render: the cards build their URLs while rendering.
    const [previous] = useState(() => {
        const value = Config.IMAGEKIT_URL;
        configureComponents({ IMAGEKIT_URL: IMAGEKIT_SAMPLES });
        return value;
    });
    useEffect(() => () => configureComponents({ IMAGEKIT_URL: previous }), [previous]);
    return children;
};

const withImageKitSamples = (Story) => (
    <ImageKitSamples>
        <Story />
    </ImageKitSamples>
);

// ImageKit's sample photos, each with what it shows and the kind a store would give it.
const SAMPLE_PHOTOS = Object.freeze({
    shampoo: { path: '/shampoo.jpg', kind: 'item' }, // a bottle, landscape 1920 × 1281
    rack: { path: '/footwear.jpg', kind: 'item' }, // a clothing rack, portrait 640 × 960
    suit: { path: '/docs_images/examples/example_fashion_1.jpg', kind: 'item' }, // a model, portrait 4672 × 7008
    salad: { path: '/docs_images/examples/example_food_1.jpg', kind: 'food' }, // portrait 3840 × 4969, the dish low
    sideSalad: { path: '/docs_images/examples/example_food_3.jpg', kind: 'food' }, // the same dish, square 600 × 600
    cake: { path: '/docs_images/examples/cake.png', kind: 'food' }, // square 1024 × 1024
    espresso: { path: '/coffee-machine.jpg', kind: 'food' }, // espresso pouring, portrait 668 × 1000
});

const sampleProduct = (id, title, photoKey, formattedPrice, description, isOutofStock = false) => ({
    id,
    title,
    description,
    photo: photoKey ? SAMPLE_PHOTOS[photoKey] : undefined,
    photos: photoKey ? [SAMPLE_PHOTOS[photoKey]] : [],
    price: { formattedValue: formattedPrice },
    availability: { isOutofStock },
});

const SHOP_CATALOG = [
    {
        id: 'care',
        title: 'Personal care',
        data: [
            sampleProduct('shampoo', 'Herbal shampoo, 500 ml', 'shampoo', '$12.90', 'For every hair type.'),
            sampleProduct('conditioner', 'Herbal conditioner, 500 ml', null, '$13.50', 'No photo yet.'),
        ],
    },
    {
        id: 'fashion',
        title: 'Fashion',
        data: [
            sampleProduct('rack', 'Spring collection', 'rack', '$49.00', 'Shirts, jackets and boots.'),
            sampleProduct('suit', 'Navy suit', 'suit', '$289.00', 'Wool, slim fit.', true),
        ],
    },
];

const RESTAURANT_MENU = [
    {
        id: 'starters',
        title: 'Starters',
        data: [
            sampleProduct('salad', 'Tomato salad', 'salad', '$9.50', 'Heirloom tomatoes, red onion, basil, olive oil.'),
            sampleProduct('soup', 'Soup of the day', null, '$7.00', 'Ask your server; no photo, as many menu dishes.'),
            sampleProduct('side', 'Side salad', 'sideSalad', '$5.00', 'A smaller tomato salad.'),
        ],
    },
    {
        id: 'desserts',
        title: 'Desserts and coffee',
        data: [
            sampleProduct('cake', 'Cream cake', 'cake', '$6.50', 'Sponge with whipped cream frosting.'),
            sampleProduct('espresso', 'Espresso', 'espresso', '$3.00', 'Double shot.', true),
        ],
    },
];

/**
 * Every sample photo in each card shape the library has, as ImageKit cuts it for that shape: the grid's square card
 * (1:1), the horizontal menu card (3:2) and the vertical media card (16:9). An item shows how much of its frame turns
 * white, food how much of the photo the frame cuts.
 */
export const ImageKitShapes = () => (
    <Gallery>
        {Object.entries(SAMPLE_PHOTOS).map(([key, photo]) => (
            <View key={key} style={{ gap: 8 }}>
                <Text variant="titleSmall">
                    {`${key} · ${photo.kind} · ${photo.kind === 'food' ? 'fo-auto (fills)' : 'pad_resize, white'}`}
                </Text>
                <Row>
                    <View style={{ width: CARD_WIDTH }}>
                        <ProductList.Card title="Grid 1:1" photo={photo} photoWidth={CARD_WIDTH} size="S" />
                    </View>
                    <View style={{ width: HORIZONTAL_CARD_MIN_WIDTH }}>
                        <ProductList.HorizontalCard title="Horizontal 3:2" photo={photo} description="Menu card" />
                    </View>
                    <View style={{ width: VERTICAL_MEDIA_WIDTH }}>
                        <MediaCard
                            title="Vertical 16:9"
                            photo={photo}
                            photoKind="product"
                            photoWidth={VERTICAL_MEDIA_WIDTH}
                        />
                    </View>
                </Row>
            </View>
        ))}
    </Gallery>
);

// The sample's vertical card width (Figma 44:3323, 185).
const VERTICAL_MEDIA_WIDTH = 185;

// A menu's catalog: the grid's horizontal variant. The salad and the soup are in the cart: their units at the end of
// their bottom line, the soup's (no photo) as the salad's.
const renderMenu = ({ sections, isSelected, onPress }) => (
    <ProductList.Grid
        sections={sections}
        variant={ProductList.GRID_VARIANT.horizontal}
        productItemQuantityMapping={{ salad: 2, soup: 1 }}
        isSelected={isSelected}
        onPress={onPress}
    />
);

/**
 * Recommended for e-commerce: the square product grid. Item photos are shown whole on white, and a square frame is
 * the one that leaves the least white around them. Pick a product to open its preview (its 4:3 gallery).
 */
export const RecommendedECommerceStore = () => <StoreListDetail sections={SHOP_CATALOG} />;

/**
 * Recommended for a restaurant menu: horizontal menu cards. Food fills its frame cut around the dish, and the 3:2 frame
 * cuts the least of a landscape dish photo; the card shows two lines of description, and a dish without a photo drops
 * the photo's slot. Pick a dish to open its preview.
 */
export const RecommendedRestaurantMenu = () => (
    <StoreListDetail sections={RESTAURANT_MENU} renderCatalog={renderMenu} />
);

ImageKitShapes.decorators = [withImageKitSamples];
RecommendedECommerceStore.decorators = [withImageKitSamples];
RecommendedRestaurantMenu.decorators = [withImageKitSamples];

// The scaffold takes the whole window, as in an app: Storybook's default padding would make the window narrower than
// the width the layout reads.
GridListDetail.parameters = { layout: 'fullscreen' };
GridListDetailDark.parameters = { layout: 'fullscreen' };
LargeCatalog.parameters = { layout: 'fullscreen' };
RecommendedECommerceStore.parameters = { layout: 'fullscreen' };
RecommendedRestaurantMenu.parameters = { layout: 'fullscreen' };
