import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { List, PaperProvider, Text } from 'react-native-paper';

import vendors from '../VendorList/mockData.json';

import MediaCard from './MediaCard';
import { LayoutContext, NO_LAYOUT } from '../Layout/LayoutContext';
import { SIZE_CLASS, SIZE_CLASS_BREAKPOINTS, paneMetrics } from '../Layout/metrics';
import StickySectionList from '../StickySectionList/StickySectionList';
import { appDarkTheme, appTheme, useAppTheme } from '../Theme/appTheme';

export default {
    title: 'packages/MediaCard',
};

// Image-led content from the library's store mock (VendorList/mockData.json): a store as a media item.
const ITEMS = vendors.map((vendor) => ({
    id: vendor.id,
    title: vendor.title,
    subtitle: vendor.description,
    metadata: [vendor.formattedFulfillmentMethod, vendor.formattedHitDistance].filter(Boolean),
    photo: vendor.photos?.[0],
}));
const LONG_TITLE = 'A very long title that runs past one line on the narrowest card the feed draws';

const SECTIONS = [
    {
        id: 'edge',
        title: 'Edge cases',
        data: [
            { ...ITEMS[0], id: 'no-photo', photo: undefined },
            { ...ITEMS[1], id: 'long', title: LONG_TITLE },
            { ...ITEMS[2], id: 'broken', photo: 'https://cdn.pixabay.com/photo/0000/00/00/does-not-exist.jpg' },
        ],
    },
    { id: 'near', title: 'Near you', data: ITEMS },
    { id: 'popular', title: 'Popular', data: [...ITEMS].reverse() },
];

const LARGE = Array.from({ length: 15 }, (_, index) => ({
    id: `large-${index}`,
    title: `Category ${index + 1}`,
    data: ITEMS.map((item) => ({ ...item, id: `${item.id}-${index}` })),
}));

// A frame `width` dp wide that tells what it holds it is that wide (LayoutContext), as a pane tells its content.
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

/** Both orientations of the sample's video card, and their states. */
export const Variants = () => {
    const [selected, setSelected] = useState('v1');
    const card = (props) => <MediaCard {...ITEMS[0]} onPress={() => setSelected(props.id)} {...props} />;
    return (
        <Gallery>
            <Text variant="titleMedium">Vertical (the component's 185 dp)</Text>
            <Row>
                {[
                    { id: 'v1', label: 'Selected' },
                    { id: 'v2', label: 'Enabled' },
                    { id: 'v3', label: 'No photo', photo: undefined },
                    { id: 'v4', label: 'Long title', title: LONG_TITLE },
                    { id: 'v5', label: 'Disabled', disabled: true },
                ].map(({ label, ...props }) => (
                    <View key={props.id} style={{ width: 185, gap: 8 }}>
                        <Text variant="labelMedium">{label}</Text>
                        {card({ ...props, photoWidth: 185, selected: selected === props.id })}
                    </View>
                ))}
            </Row>
            <Text variant="titleMedium">Horizontal (the component's 328 dp)</Text>
            <Row>
                {[
                    { id: 'h1', label: 'Selected' },
                    { id: 'h2', label: 'Enabled' },
                    { id: 'h3', label: 'No photo slot', withMedia: false },
                    { id: 'h4', label: 'Long title', title: LONG_TITLE },
                ].map(({ label, ...props }) => (
                    <View key={props.id} style={{ width: 328, gap: 8 }}>
                        <Text variant="labelMedium">{label}</Text>
                        {card({ ...props, orientation: 'horizontal', selected: selected === props.id })}
                    </View>
                ))}
            </Row>
        </Gallery>
    );
};

// The narrowest column of each orientation, in dp: the components' minimum (vertical, Figma 44:3323) and width
// (horizontal, 45:6006).
const COLUMN_MIN_WIDTH = Object.freeze({ vertical: 160, horizontal: 328 });

/** The adaptive media feed: the sections with sticky tabs (StickySectionList), each a feed of media cards. */
const MediaFeed = ({ sections = SECTIONS, orientation = 'vertical' }) => {
    const [selected, setSelected] = useState(null);
    return (
        <StickySectionList
            sections={sections}
            columnMinWidth={COLUMN_MIN_WIDTH[orientation]}
            keyExtractor={(item) => item.id}
            renderSectionHeader={({ section }) => <List.Subheader>{section.title}</List.Subheader>}
            renderItem={({ item, width }) => (
                <MediaCard
                    {...item}
                    orientation={orientation}
                    photoWidth={width}
                    selected={selected === item.id}
                    onPress={() => setSelected(item.id)}
                />
            )}
        />
    );
};

/** The feed in each window class's content width (window less its margins), vertical and horizontal cards. */
export const AdaptiveMediaFeed = () => {
    const windows = [[SIZE_CLASS.COMPACT, 412], ...SIZE_CLASS_BREAKPOINTS.map(([min, name]) => [name, min]).reverse()];
    return (
        <Gallery>
            {windows.map(([sizeClass, window]) => {
                const width = window - 2 * paneMetrics(appTheme, sizeClass).margin;
                return (
                    <Row key={sizeClass}>
                        <WidthFrame label={`${sizeClass} ${window} · vertical`} width={width}>
                            <MediaFeed />
                        </WidthFrame>
                        <WidthFrame label={`${sizeClass} ${window} · horizontal`} width={width}>
                            <MediaFeed orientation="horizontal" />
                        </WidthFrame>
                    </Row>
                );
            })}
        </Gallery>
    );
};

/** The feed at the browser window's own width: resize the window to see the columns follow. */
export const ResizableMediaFeed = () => (
    <View style={{ height: '100vh', minHeight: 640 }}>
        <MediaFeed />
    </View>
);

/** A large collection, 15 categories. */
export const LargeMediaFeed = () => (
    <View style={{ height: '100vh', minHeight: 640 }}>
        <MediaFeed sections={LARGE} />
    </View>
);

/** The feed in the dark theme. */
export const DarkMediaFeed = () => (
    <PaperProvider theme={appDarkTheme}>
        <View style={{ height: '100vh', minHeight: 640, backgroundColor: appDarkTheme.colors.background }}>
            <MediaFeed />
        </View>
    </PaperProvider>
);

// The feed takes the whole window, as in an app: Storybook's default padding would make the window narrower than the
// width the feed reads.
ResizableMediaFeed.parameters = { layout: 'fullscreen' };
LargeMediaFeed.parameters = { layout: 'fullscreen' };
DarkMediaFeed.parameters = { layout: 'fullscreen' };
