import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { getMainPhoto } from '@jmstechnologiesinc/commons';
import {
    argbFromHex,
    argbFromRgb,
    blueFromArgb,
    CorePalette,
    greenFromArgb,
    Hct,
    redFromArgb,
    SchemeExpressive,
    SchemeNeutral,
    SchemeTonalSpot,
    TonalPalette,
} from '@material/material-color-utilities';
import { Appbar, Button, Card, Chip, List, MD3LightTheme, PaperProvider, Searchbar, Text } from 'react-native-paper';

import CardCoverImage from '../CardCoverImage/CardCoverImage';
import ChipList from '../ChipList/ChipList';
import { paneMetrics } from '../Layout/metrics';
import Pane from '../Layout/Pane';
import ListRow from '../ListRow/ListRow';
import SideNav from '../SideNav/SideNav';
import { SURFACE_TONES, surfaceToneColor } from '../tones';
import { imageKitCard, imageKitCardLqip } from '../utils';
import vendors from '../VendorList/mockData.json';
import VendorList from '../VendorList/VendorList';
import { appTheme } from './appTheme';

// A comparison for the owner's decision (2026-12-02): the color scheme the product could take, each drawn as the
// three canonical layouts with the surface roles m3 itself paints them with (measured in m3's light examples:
// Feed — window and rail surface container, pane surface; List-detail — window and rail surface, list pane surface
// container low, detail surface container lowest; Supporting pane — window, rail and supporting pane surface container,
// primary content surface container lowest, search bar surface container high). Paper's own components draw inside
// each option's theme. Nothing here is product code.
//
// Options: the Daxir theme as it is; the Daxir tokens built the way Compose builds M3 Expressive's scheme; Compose's
// M3 Expressive scheme itself; Material Color Utilities' Tonal spot, Expressive and Neutral schemes at the 2025
// (M3 Expressive) color spec, light, standard contrast, from the Daxir primary as source; Paper's MD3 default.
// Every option but the first and the last fills Paper's elevation level 1–3 with surface container low, container and
// high (m3 color roles: elevated card → low; top and bottom bar → container; FAB, dialog → high).
export default {
    title: 'packages/Theme/Color schemes',
    parameters: { layout: 'fullscreen' },
};

const SOURCE = appTheme.colors.primary;

const argbOf = (rgb) => argbFromRgb(...rgb.match(/\d+/g).map(Number));
const rgbOf = (argb) => `rgb(${redFromArgb(argb)}, ${greenFromArgb(argb)}, ${blueFromArgb(argb)})`;
const rgbaOf = (rgb, alpha) => rgb.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
const toneOf = (rgb) => Math.round(Hct.fromInt(argbOf(rgb)).tone);

// WCAG 2 relative luminance and contrast ratio.
const linear = (channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (rgb) => {
    const [r, g, b] = rgb.match(/\d+/g).map(Number);
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
};
const contrast = (a, b) => {
    const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return `${((high + 0.05) / (low + 0.05)).toFixed(2)}:1`;
};

const SCHEME_ROLES = Object.freeze([
    'primary',
    'onPrimary',
    'primaryContainer',
    'onPrimaryContainer',
    'secondary',
    'onSecondary',
    'secondaryContainer',
    'onSecondaryContainer',
    'tertiary',
    'onTertiary',
    'tertiaryContainer',
    'onTertiaryContainer',
    'error',
    'onError',
    'errorContainer',
    'onErrorContainer',
    'background',
    'onBackground',
    'surface',
    'onSurface',
    'surfaceVariant',
    'onSurfaceVariant',
    'outline',
    'outlineVariant',
    'shadow',
    'scrim',
    'inverseSurface',
    'inverseOnSurface',
    'inversePrimary',
    'surfaceDim',
    'surfaceBright',
    'surfaceContainerLowest',
    'surfaceContainerLow',
    'surfaceContainer',
    'surfaceContainerHigh',
    'surfaceContainerHighest',
]);

// A base Paper theme with a scheme's roles: Paper's disabled colors from its on-surface (Paper's own formula, 12 % and
// 38 %), and elevation level 1–3 on the surface containers. Level 4–5 and the base's custom roles stay.
const withRoles = (base, roles) => ({
    ...base,
    colors: {
        ...base.colors,
        ...roles,
        surfaceDisabled: rgbaOf(roles.onSurface, 0.12),
        onSurfaceDisabled: rgbaOf(roles.onSurface, 0.38),
        elevation: {
            ...base.colors.elevation,
            level1: roles.surfaceContainerLow,
            level2: roles.surfaceContainer,
            level3: roles.surfaceContainerHigh,
        },
    },
});

const sourceHct = Hct.fromInt(argbOf(SOURCE));
const generated = (Scheme) => {
    const scheme = new Scheme(sourceHct, false, 0, '2025');
    return withRoles(appTheme, Object.fromEntries(SCHEME_ROLES.map((role) => [role, rgbOf(scheme[role])])));
};

// Compose Material 3's M3 Expressive scheme, `expressiveLightColorScheme()` (ColorScheme.kt, androidx-main): the
// baseline `lightColorScheme()` (tokens/ColorLightTokens.kt v0_210 → tokens/PaletteTokens.kt) with on-primary,
// on-secondary, on-tertiary and on-error container at their palettes' tone 30 instead of 10. Paper's backdrop is its own
// formula (neutral variant 20 at 40 %); Compose has no shadow role, so Paper's stays.
const COMPOSE_EXPRESSIVE_LIGHT_HEX = Object.freeze({
    primary: '#6750A4', // Primary40
    onPrimary: '#FFFFFF', // Primary100
    primaryContainer: '#EADDFF', // Primary90
    onPrimaryContainer: '#4F378B', // Primary30 (expressive)
    secondary: '#625B71', // Secondary40
    onSecondary: '#FFFFFF', // Secondary100
    secondaryContainer: '#E8DEF8', // Secondary90
    onSecondaryContainer: '#4A4458', // Secondary30 (expressive)
    tertiary: '#7D5260', // Tertiary40
    onTertiary: '#FFFFFF', // Tertiary100
    tertiaryContainer: '#FFD8E4', // Tertiary90
    onTertiaryContainer: '#633B48', // Tertiary30 (expressive)
    error: '#B3261E', // Error40
    onError: '#FFFFFF', // Error100
    errorContainer: '#F9DEDC', // Error90
    onErrorContainer: '#8C1D18', // Error30 (expressive)
    background: '#FEF7FF', // Neutral98
    onBackground: '#1D1B20', // Neutral10
    surface: '#FEF7FF', // Neutral98
    onSurface: '#1D1B20', // Neutral10
    surfaceVariant: '#E7E0EC', // NeutralVariant90
    onSurfaceVariant: '#49454F', // NeutralVariant30
    outline: '#79747E', // NeutralVariant50
    outlineVariant: '#CAC4D0', // NeutralVariant80
    scrim: '#000000', // Neutral0
    inverseSurface: '#322F35', // Neutral20
    inverseOnSurface: '#F5EFF7', // Neutral95
    inversePrimary: '#D0BCFF', // Primary80
    surfaceDim: '#DED8E1', // Neutral87
    surfaceBright: '#FEF7FF', // Neutral98
    surfaceContainerLowest: '#FFFFFF', // Neutral100
    surfaceContainerLow: '#F7F2FA', // Neutral96
    surfaceContainer: '#F3EDF7', // Neutral94
    surfaceContainerHigh: '#ECE6F0', // Neutral92
    surfaceContainerHighest: '#E6E0E9', // Neutral90
});
const composeExpressive = withRoles(
    { ...MD3LightTheme, spacing: appTheme.spacing },
    {
        ...Object.fromEntries(
            Object.entries(COMPOSE_EXPRESSIVE_LIGHT_HEX).map(([role, hex]) => [role, rgbOf(argbFromHex(hex))])
        ),
        backdrop: rgbaOf(rgbOf(argbFromHex('#322F37')), 0.4), // NeutralVariant20
    }
);

// The Daxir tokens built as Compose builds the expressive scheme: `lightColorScheme`'s surface and background are the
// neutral palette's tone 98 (Daxir's `surfaceBright`, not the 2021 tone 99), and the four on-containers are tone 30 of
// Daxir's own palettes. Primary and error come from the Daxir primary as `surfaceContainers.js` rebuilds the neutral
// one; secondary and tertiary, which that does not reproduce, from their own tone-40 color. `paletteCheck` shows
// whether each palette's tone 10 is Daxir's on-container, i.e. whether it is the scheme's palette.
const daxirPalettes = CorePalette.of(argbOf(SOURCE));
const paletteOf = (role) => TonalPalette.fromInt(argbOf(appTheme.colors[role]));
const ON_CONTAINER_PALETTES = Object.freeze({
    onPrimaryContainer: daxirPalettes.a1,
    onSecondaryContainer: paletteOf('secondary'),
    onTertiaryContainer: paletteOf('tertiary'),
    onErrorContainer: daxirPalettes.error,
});
const paletteCheck = Object.entries(ON_CONTAINER_PALETTES)
    .map(([role, palette]) => {
        const tone10 = rgbOf(palette.tone(10));
        return tone10 === appTheme.colors[role]
            ? `${role} T10 = Daxir`
            : `${role} T10 ${tone10} ≠ Daxir ${appTheme.colors[role]}`;
    })
    .join(' · ');
const daxirExpressive = withRoles(appTheme, {
    ...appTheme.colors,
    surface: appTheme.colors.surfaceBright,
    background: appTheme.colors.surfaceBright,
    ...Object.fromEntries(
        Object.entries(ON_CONTAINER_PALETTES).map(([role, palette]) => [role, rgbOf(palette.tone(30))])
    ),
});

const OPTIONS = Object.freeze([
    { key: 'daxir', name: 'Daxir today (appTheme)', theme: appTheme },
    { key: 'daxirExpressive', name: 'Daxir · M3 Expressive construction', theme: daxirExpressive, note: paletteCheck },
    { key: 'composeExpressive', name: 'M3 Expressive (Compose expressiveLightColorScheme)', theme: composeExpressive },
    { key: 'tonalSpot', name: 'Tonal spot · spec 2025', theme: generated(SchemeTonalSpot) },
    { key: 'expressive', name: 'Expressive variant · spec 2025', theme: generated(SchemeExpressive) },
    { key: 'neutral', name: 'Neutral · spec 2025', theme: generated(SchemeNeutral) },
    { key: 'paper', name: 'Paper MD3LightTheme (default)', theme: { ...MD3LightTheme, spacing: appTheme.spacing } },
]);

// A surface role from a theme; Paper's default has no surface container roles, so its stand-in is marked: tones.js
// for low / container / high (elevation level 1–3), surface for lowest and bright, surface variant for highest.
const surfaceOf = (colors, role) => {
    if (colors[role]) return { color: colors[role], standIn: false };
    const standIns = {
        surfaceContainerLowest: colors.surface,
        surfaceBright: colors.surface,
        surfaceContainerHighest: colors.surfaceVariant,
    };
    const color = standIns[role] ?? surfaceToneColor({ colors }, SURFACE_TONES[role]);
    return { color, standIn: true };
};

const SWATCHES = Object.freeze([
    'primary',
    'primaryContainer',
    'onPrimaryContainer',
    'secondaryContainer',
    'onSecondaryContainer',
    'surface',
    'surfaceBright',
    'surfaceContainerLowest',
    'surfaceContainerLow',
    'surfaceContainer',
    'surfaceContainerHigh',
    'surfaceContainerHighest',
    'surfaceVariant',
    'outlineVariant',
]);

const Swatches = ({ colors }) => (
    <View style={styles.swatches}>
        {SWATCHES.map((role) => {
            const { color, standIn } = surfaceOf(colors, role);
            return (
                <View key={role} style={styles.swatchRow}>
                    <View style={[styles.swatch, { backgroundColor: color, borderColor: colors.outlineVariant }]} />
                    <Text variant="labelSmall" style={{ color: colors.onSurface }}>
                        {`${role}${standIn ? ' (absent: stand-in)' : ''}  ${color}  T${toneOf(color)}`}
                    </Text>
                </View>
            );
        })}
    </View>
);

const Caption = ({ colors, lines }) => (
    <View style={styles.caption}>
        {lines.map((line) => (
            <Text key={line} variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
                {line}
            </Text>
        ))}
    </View>
);

const Rail = ({ colors }) => (
    <View style={styles.rail}>
        {[0, 1, 2].map((index) => (
            <View
                key={index}
                style={[
                    styles.railItem,
                    { backgroundColor: index === 0 ? colors.secondaryContainer : colors.onSurfaceVariant },
                ]}
            />
        ))}
    </View>
);

const FeedMock = ({ colors }) => {
    const windowColor = surfaceOf(colors, 'surfaceContainer').color;
    return (
        <View>
            <View style={[styles.frame, { backgroundColor: windowColor }]}>
                <Rail colors={colors} />
                <View style={[styles.pane, { backgroundColor: colors.surface }]}>
                    <View style={styles.chips}>
                        <Chip compact mode="outlined">
                            Chip
                        </Chip>
                        <Chip compact mode="outlined" selected showSelectedOverlay>
                            Chip
                        </Chip>
                    </View>
                    <View style={styles.grid}>
                        {[0, 1, 2, 3].map((index) => (
                            <Card key={index} mode="contained" style={styles.card}>
                                <Card.Content>
                                    <Text variant="labelMedium">Card contained</Text>
                                </Card.Content>
                            </Card>
                        ))}
                    </View>
                </View>
            </View>
            <Caption
                colors={colors}
                lines={[
                    'Feed — window surfaceContainer · pane surface',
                    `window↔pane ${contrast(windowColor, colors.surface)} · pane↔card ${contrast(
                        colors.surface,
                        colors.surfaceVariant
                    )}`,
                ]}
            />
        </View>
    );
};

const ListDetailMock = ({ colors }) => {
    const list = surfaceOf(colors, 'surfaceContainerLow').color;
    const detail = surfaceOf(colors, 'surfaceContainerLowest').color;
    return (
        <View>
            <View style={[styles.frame, { backgroundColor: colors.surface }]}>
                <Rail colors={colors} />
                <View style={[styles.pane, styles.listPane, { backgroundColor: list }]}>
                    {[0, 1, 2].map((index) => (
                        <List.Item
                            key={index}
                            title="List.Item"
                            description="supporting"
                            style={index === 1 ? { backgroundColor: colors.secondaryContainer } : null}
                            titleStyle={index === 1 ? { color: colors.onSecondaryContainer } : null}
                            descriptionStyle={index === 1 ? { color: colors.onSecondaryContainer } : null}
                        />
                    ))}
                </View>
                <View style={[styles.pane, { backgroundColor: detail }]}>
                    <Text variant="titleMedium">Detail</Text>
                    <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
                        onSurfaceVariant
                    </Text>
                </View>
            </View>
            <Caption
                colors={colors}
                lines={[
                    'List-detail — window surface · list low · detail lowest',
                    `window↔list ${contrast(colors.surface, list)} · window↔detail ${contrast(
                        colors.surface,
                        detail
                    )} · list↔selected ${contrast(list, colors.secondaryContainer)}`,
                ]}
            />
        </View>
    );
};

const SupportingMock = ({ colors }) => {
    const windowColor = surfaceOf(colors, 'surfaceContainer').color;
    const primary = surfaceOf(colors, 'surfaceContainerLowest').color;
    return (
        <View>
            <View style={[styles.frame, { backgroundColor: windowColor }]}>
                <Rail colors={colors} />
                <View style={styles.column}>
                    <Searchbar value="" onChangeText={() => {}} placeholder="Searchbar" style={styles.search} />
                    <View style={styles.panes}>
                        <View style={[styles.pane, styles.primaryPane, { backgroundColor: primary }]}>
                            <Text variant="titleMedium">Primary</Text>
                        </View>
                        <View style={styles.supporting}>
                            <List.Item title="List.Item" />
                            <List.Item title="List.Item" />
                        </View>
                    </View>
                </View>
            </View>
            <Caption
                colors={colors}
                lines={[
                    'Supporting — window surfaceContainer · primary lowest',
                    `window↔primary ${contrast(windowColor, primary)} · window↔search ${contrast(
                        windowColor,
                        colors.elevation.level3
                    )}`,
                ]}
            />
        </View>
    );
};

const OptionRow = ({ option }) => {
    const { colors } = option.theme;
    return (
        <PaperProvider theme={option.theme}>
            <View style={[styles.option, { backgroundColor: colors.background }]}>
                <View>
                    <Text variant="titleMedium" style={{ color: colors.onSurface }}>
                        {option.name}
                    </Text>
                    {option.note ? (
                        <Text variant="labelSmall" style={[styles.note, { color: colors.onSurfaceVariant }]}>
                            {option.note}
                        </Text>
                    ) : null}
                    <Swatches colors={colors} />
                </View>
                <FeedMock colors={colors} />
                <ListDetailMock colors={colors} />
                <SupportingMock colors={colors} />
            </View>
        </PaperProvider>
    );
};

export const Comparison = () => (
    <ScrollView>
        <Text variant="labelMedium" style={styles.source}>
            {`Source ${SOURCE} · HCT hue ${sourceHct.hue.toFixed(1)}, chroma ${sourceHct.chroma.toFixed(
                1
            )}, tone ${sourceHct.tone.toFixed(1)}`}
        </Text>
        {OPTIONS.map((option) => (
            <OptionRow key={option.key} option={option} />
        ))}
    </ScrollView>
);

// The three canonical layouts at a desktop window's size, built from the library's own pieces (rail, panes, feed,
// list rows, chips, card photos) and Paper's, under the scheme chosen in the `scheme` control. The window and pane
// colors are m3's (as measured in its light examples), set on the panes through their `style`, not PaneLayout's
// current painting; a pane's bar takes its pane's color, as in those examples. Labels are placeholders.
const OPTION_KEYS = OPTIONS.map((option) => option.key);
const SCHEME_ARG_TYPES = Object.freeze({
    scheme: {
        control: {
            type: 'select',
            labels: Object.fromEntries(OPTIONS.map((option) => [option.key, option.name])),
        },
        options: OPTION_KEYS,
    },
});
const themeOf = (key) => (OPTIONS.find((option) => option.key === key) ?? OPTIONS[0]).theme;

const RAIL_ITEMS = Object.freeze([
    { key: 'home', title: 'Home', icon: 'home-outline' },
    { key: 'orders', title: 'Orders', icon: 'receipt' },
    { key: 'settings', title: 'Settings', icon: 'cog-outline' },
]);
const INDUSTRIES = Object.freeze(['All', 'Restaurants', 'Groceries', 'Pharmacy']);
const DETAIL_PHOTO_WIDTH = 480;

const photoSource = (vendor, width) => {
    const photo = getMainPhoto(vendor.photos);
    return photo ? { uri: imageKitCard(photo, width), lqipUri: imageKitCardLqip(photo, width) } : undefined;
};

// A desktop window: the navigation rail on the window's own color, and the panes 24 dp from its edges.
const DesktopWindow = ({ color, children }) => (
    <View style={[styles.window, { backgroundColor: color }]}>
        <SideNav
            variant="rail"
            menuItems={RAIL_ITEMS}
            selectedKey="home"
            onPress={() => {}}
            accessibilityRole="navigation"
            accessibilityLabel="Main"
        />
        <View style={styles.body}>{children}</View>
    </View>
);

// A pane's top app bar in its pane's color (Paper `Appbar`, as PaneHeader draws one).
const PaneBar = ({ title, color, actions = [] }) => (
    <Appbar style={{ backgroundColor: color }}>
        <Appbar.Content title={title} />
        {actions.map((action) => (
            <Appbar.Action key={action.icon} icon={action.icon} accessibilityLabel={action.label} onPress={() => {}} />
        ))}
    </Appbar>
);

// The vendor's photo, name, description and actions, as a detail or primary pane shows them.
const VendorBody = ({ vendor, colors }) => (
    <ScrollView contentContainerStyle={styles.vendorBody}>
        {photoSource(vendor, DETAIL_PHOTO_WIDTH) ? (
            <View style={styles.photo}>
                <CardCoverImage source={photoSource(vendor, DETAIL_PHOTO_WIDTH)} />
            </View>
        ) : null}
        <Text variant="headlineSmall">{vendor.title}</Text>
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {vendor.location?.formattedAddress}
        </Text>
        <Text variant="bodyLarge">{vendor.description}</Text>
        <View style={styles.actions}>
            <Button mode="contained" onPress={() => {}}>
                Order
            </Button>
            <Button mode="outlined" onPress={() => {}}>
                Call
            </Button>
        </View>
    </ScrollView>
);

// Feed: window and rail surface container, the pane surface, the vendor cards Paper's filled card.
export const Feed = ({ scheme }) => {
    const theme = themeOf(scheme);
    const { colors } = theme;
    const [industry, setIndustry] = useState(0);
    return (
        <PaperProvider theme={theme}>
            <DesktopWindow color={surfaceOf(colors, 'surfaceContainer').color}>
                <Pane accessibilityLabel="Vendors">
                    <PaneBar title="Vendors" color={colors.surface} actions={[{ icon: 'magnify', label: 'Search' }]} />
                    <VendorList
                        sections={[{ data: vendors }]}
                        onPress={() => {}}
                        withPaddingHorizontal
                        ListHeaderComponent={
                            <ChipList options={INDUSTRIES} currentIndex={industry} onPress={setIndustry} />
                        }
                    />
                </Pane>
            </DesktopWindow>
        </PaperProvider>
    );
};
Feed.args = { scheme: 'daxirExpressive' };
Feed.argTypes = SCHEME_ARG_TYPES;

// List-detail: window and rail surface, the list pane surface container low with the selected row secondary
// container, the detail pane surface container lowest.
export const ListDetail = ({ scheme }) => {
    const theme = themeOf(scheme);
    const { colors } = theme;
    const [selectedId, setSelectedId] = useState(vendors[0].id);
    const vendor = vendors.find((item) => item.id === selectedId) ?? vendors[0];
    const listColor = surfaceOf(colors, 'surfaceContainerLow').color;
    const detailColor = surfaceOf(colors, 'surfaceContainerLowest').color;
    return (
        <PaperProvider theme={theme}>
            <DesktopWindow color={colors.surface}>
                <Pane accessibilityLabel="Vendors" style={[styles.fixedPane, { backgroundColor: listColor }]}>
                    <PaneBar title="Vendors" color={listColor} />
                    <ScrollView>
                        {vendors.map((item) => (
                            <ListRow
                                key={item.id}
                                title={item.title}
                                description={item.location?.formattedAddress}
                                icon="storefront-outline"
                                selected={item.id === selectedId}
                                onPress={() => setSelectedId(item.id)}
                            />
                        ))}
                    </ScrollView>
                </Pane>
                <Pane accessibilityLabel={vendor.title} style={{ backgroundColor: detailColor }}>
                    <PaneBar
                        title={vendor.title}
                        color={detailColor}
                        actions={[
                            { icon: 'share-variant', label: 'Share' },
                            { icon: 'dots-vertical', label: 'More' },
                        ]}
                    />
                    <VendorBody vendor={vendor} colors={colors} />
                </Pane>
            </DesktopWindow>
        </PaperProvider>
    );
};
ListDetail.args = { scheme: 'daxirExpressive' };
ListDetail.argTypes = SCHEME_ARG_TYPES;

// Supporting pane: window, rail and supporting pane surface container, the search bar Paper's (elevation level 3:
// surface container high), the primary pane surface container lowest.
export const SupportingPane = ({ scheme }) => {
    const theme = themeOf(scheme);
    const { colors } = theme;
    const [query, setQuery] = useState('');
    const [primary, ...others] = vendors;
    const primaryColor = surfaceOf(colors, 'surfaceContainerLowest').color;
    return (
        <PaperProvider theme={theme}>
            <DesktopWindow color={surfaceOf(colors, 'surfaceContainer').color}>
                <View style={styles.supportingColumn}>
                    <Searchbar value={query} onChangeText={setQuery} placeholder="Search" style={styles.searchbar} />
                    <View style={styles.supportingRow}>
                        <Pane accessibilityLabel={primary.title} style={{ backgroundColor: primaryColor }}>
                            <VendorBody vendor={primary} colors={colors} />
                        </Pane>
                        <Pane accessibilityLabel="Nearby" surface={false} style={styles.fixedPane}>
                            <Text variant="titleMedium" style={styles.supportingTitle}>
                                Nearby
                            </Text>
                            <ScrollView>
                                {others.map((item) => (
                                    <ListRow
                                        key={item.id}
                                        title={item.title}
                                        description={item.location?.formattedAddress}
                                        icon="storefront-outline"
                                        onPress={() => {}}
                                    />
                                ))}
                            </ScrollView>
                        </Pane>
                    </View>
                </View>
            </DesktopWindow>
        </PaperProvider>
    );
};
SupportingPane.args = { scheme: 'daxirExpressive' };
SupportingPane.argTypes = SCHEME_ARG_TYPES;

// The mocks are scaled-down windows (fixed sizes on purpose); spacing and corners come from the theme's tokens.
const { spacing } = appTheme;
const { paneRadius } = paneMetrics(appTheme);

const styles = StyleSheet.create({
    source: {
        padding: spacing.x4,
    },
    option: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.x6,
        padding: spacing.x4,
    },
    note: {
        width: 300,
    },
    swatches: {
        marginTop: spacing.x2,
        gap: spacing.x1,
        width: 300,
    },
    swatchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.x2,
    },
    swatch: {
        width: spacing.x7,
        height: spacing.x5,
        borderRadius: appTheme.roundness,
        borderWidth: StyleSheet.hairlineWidth,
    },
    frame: {
        flexDirection: 'row',
        width: 340,
        height: 240,
        padding: spacing.x2,
        gap: spacing.x2,
        borderRadius: paneRadius,
    },
    rail: {
        width: spacing.x8,
        alignItems: 'center',
        gap: spacing.x3,
        paddingTop: spacing.x6,
    },
    railItem: {
        width: spacing.x6,
        height: spacing.x3,
        borderRadius: spacing.x3 / 2,
    },
    pane: {
        flex: 1,
        borderRadius: paneRadius,
        padding: spacing.x2,
        overflow: 'hidden',
    },
    listPane: {
        padding: 0,
    },
    chips: {
        flexDirection: 'row',
        gap: spacing.x2,
        marginBottom: spacing.x2,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.x2,
    },
    card: {
        width: 120,
        height: spacing.x18,
    },
    column: {
        flex: 1,
        gap: spacing.x2,
    },
    search: {
        height: spacing.x10,
    },
    panes: {
        flex: 1,
        flexDirection: 'row',
        gap: spacing.x2,
    },
    primaryPane: {
        flex: 2,
    },
    supporting: {
        flex: 1,
    },
    window: {
        flexDirection: 'row',
        width: 1280,
        height: 800,
    },
    body: {
        flex: 1,
        flexDirection: 'row',
        gap: spacing.x6,
        padding: spacing.x6,
        paddingLeft: 0,
    },
    // MD3's fixed pane, 360 dp (the layout's list and supporting width); Pane's own `flex: 1` would share the room.
    fixedPane: {
        flexGrow: 0,
        flexShrink: 0,
        flexBasis: 360,
    },
    // The detail's photo at about 40 % of its pane, as m3's product-detail reference sizes it.
    photo: {
        width: 480,
        maxWidth: '100%',
    },
    vendorBody: {
        gap: spacing.x4,
        padding: spacing.x6,
    },
    actions: {
        flexDirection: 'row',
        gap: spacing.x2,
    },
    supportingColumn: {
        flex: 1,
        gap: spacing.x4,
    },
    searchbar: {
        alignSelf: 'flex-start',
        width: 720,
    },
    supportingRow: {
        flex: 1,
        flexDirection: 'row',
        gap: spacing.x6,
    },
    supportingTitle: {
        paddingHorizontal: spacing.x4,
        paddingBottom: spacing.x2,
    },
    caption: {
        marginTop: spacing.x1,
        width: 340,
    },
});
