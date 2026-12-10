/**
 * Layout fixtures (layout audit Rev 6, §16.3; owner D15, 2026-12-03): the audit's fixtures, brought into the repo for
 * the program's visual checks and the audit bench's re-runs (Rev 6 §19), under their audit title so the story ids the
 * bench reads stay the same. Each composes the published layout pieces the way their documented contracts ask, with
 * neutral content, and adds no behaviour of its own. `Probe` reports what the layout tells a subtree (its
 * LayoutContext width and side inset) in a testID, so the drawn width can be compared with the told one; probes appear
 * only in the geometry fixtures, never in the ones timed or counted. The surface fixtures paint the seven SurfaceConfig
 * presets (`surfaces.js`) through PaneLayout's `surfaces` prop.
 */
import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Provider, Text } from 'react-native-paper';

import {
    AdaptiveNavigationContent,
    Feed,
    LAYOUT,
    NAVIGATION_PRESENTATION,
    PANE,
    Pane,
    PaneFooter,
    PaneHeader,
    PaneLayout,
    useAdaptiveNavigation,
    usePaneContext,
} from '.';
import Body from './Body';
import { useAvailableWidth, useLayoutContext, useSideInset } from './LayoutContext';
import { SURFACES } from './surfaces';
import ScreenWrapper from '../ScreenWrapper';
import SideNav from '../SideNav/SideNav';
import { appTheme, useAppTheme } from '../Theme/appTheme';

export default {
    title: 'audit/LayoutAudit',
    parameters: { layout: 'fullscreen' },
};

const rows = (count, prefix = 'Row') => Array.from({ length: count }, (_, i) => `${prefix} ${i + 1}`);
const TextRows = ({ count = 24, prefix }) =>
    rows(count, prefix).map((title) => (
        <Text key={title} style={{ paddingVertical: 12 }}>
            {title}
        </Text>
    ));

// The window the fixtures stand in, exactly the frame's height. No `flex: 1`: inside Storybook's fullscreen column its
// 0% basis would override the height and let the window grow to its content, so no pane would ever scroll (Rev 6 §0).
// PaneLayout paints its own window by its SurfaceConfig; this color, Layout.stories' Window's, shows only beside it.
const Window = ({ children }) => {
    const { colors } = useAppTheme();
    return (
        <View style={{ height: '100vh', flexDirection: 'row', backgroundColor: colors.elevation.level3 }}>
            {children}
        </View>
    );
};

const Probe = ({ id }) => {
    const width = useAvailableWidth();
    const inset = useSideInset();
    const { inPane, inBody } = useLayoutContext();
    return (
        <View
            testID={`probe|${id}|${width}|${inset}|${inPane ? 1 : 0}${inBody ? 1 : 0}`}
            style={{ alignSelf: 'stretch', height: 1 }}
        />
    );
};

// ---- Single pane (F-60, F-52) ----

// A single-pane screen's content: a scrolling ScreenWrapper whose Container takes the side inset.
const ScreenContent = () => (
    <ScreenWrapper>
        <ScreenWrapper.Container>
            <TextRows />
        </ScreenWrapper.Container>
    </ScreenWrapper>
);

// A pane that draws no surface while it is the whole screen, as PaneLayout's `flush` contract asks of its panes.
const ScreenPane = ({ children }) => {
    const { fullBleed } = usePaneContext();
    return <Pane surface={!fullBleed}>{children}</Pane>;
};

/** A single-pane layout (PaneLayout L1) beside a rail: not flush. */
export const L1Current = () => (
    <Window>
        <PaneLayout
            layout={LAYOUT.L1}
            primary={
                <ScreenPane>
                    <ScreenContent />
                </ScreenPane>
            }
            flush={false}
            testID="single-pane"
        />
    </Window>
);

/** The same layout with no rail on screen (a phone): flush. */
export const L1Flush = () => (
    <Window>
        <PaneLayout
            layout={LAYOUT.L1}
            primary={
                <ScreenPane>
                    <ScreenContent />
                </ScreenPane>
            }
            flush
            testID="single-pane"
        />
    </Window>
);

/** The same screen content outside any layout (what PaneLayout + Pane add is L1Current minus this). */
export const L1Content = () => (
    <Window>
        <ScreenContent />
    </Window>
);

// ---- Adaptive navigation host (the rail view + AdaptiveNavigationContent, as `useAdaptiveNavigation` documents) ----

const ITEMS = ['Queue', 'Partners', 'Rules', 'Audit'].map((label) => ({
    key: label,
    title: label,
    icon: 'circle-outline',
}));

const Host = ({ children }) => {
    const adaptive = useAdaptiveNavigation();
    const railOnScreen = adaptive.presentation === NAVIGATION_PRESENTATION.RAIL;
    return (
        <Window>
            {railOnScreen ? (
                <View style={adaptive.railStyle} testID="host-rail">
                    <SideNav
                        variant="expressiveRail"
                        isExpanded={adaptive.railExpanded}
                        onToggle={adaptive.toggleRail}
                        menuItems={ITEMS}
                        selectedKey="Queue"
                        onPress={() => {}}
                        accessibilityRole="navigation"
                        accessibilityLabel="Sections"
                    />
                </View>
            ) : null}
            <View style={{ flex: 1, minWidth: 0 }} testID="host-content">
                <AdaptiveNavigationContent adaptive={adaptive}>{children}</AdaptiveNavigationContent>
            </View>
        </Window>
    );
};

// A single pane is flush while no rail is on screen.
const HostSinglePane = ({ surfaces }) => {
    const adaptive = useAdaptiveNavigation();
    return (
        <PaneLayout
            layout={LAYOUT.L1}
            primary={
                <ScreenPane>
                    <ScreenContent />
                </ScreenPane>
            }
            flush={adaptive.presentation !== NAVIGATION_PRESENTATION.RAIL}
            surfaces={surfaces}
            testID="single-pane"
        />
    );
};

/** A single-pane destination inside the navigation host. */
export const HostL1 = () => (
    <Host>
        <HostSinglePane />
    </Host>
);

const ListPane = ({ probes }) => (
    <Pane accessibilityLabel="Queue">
        {probes ? <Probe id="list" /> : null}
        <PaneHeader title="Queue" subtitle="3 open" />
        <ScreenWrapper.Container>
            {probes ? <Probe id="list-container" /> : null}
            <TextRows count={6} prefix="Task" />
        </ScreenWrapper.Container>
    </Pane>
);

const DetailPane = ({ probes, children }) => (
    <Pane accessibilityLabel="Task">
        {probes ? <Probe id="detail" /> : null}
        <PaneHeader title="Task" />
        {children ?? (
            <Body>
                {probes ? <Probe id="detail-body" /> : null}
                <Text>The task's details.</Text>
            </Body>
        )}
    </Pane>
);

/** List-detail inside the navigation host. */
export const HostL2A = () => (
    <Host>
        <PaneLayout layout={LAYOUT.L2A} list={<ListPane />} detail={<DetailPane />} activePane={PANE.LIST} />
    </Host>
);

/** Geometry: the same with probes. */
export const GeoHostL2A = () => (
    <Host>
        <PaneLayout
            layout={LAYOUT.L2A}
            list={<ListPane probes />}
            detail={<DetailPane probes />}
            activePane={PANE.LIST}
        />
    </Host>
);

// ---- Nested layouts (F-67) ----

const NestedDetail = ({ probes }) => (
    <DetailPane probes={probes}>
        <PaneLayout
            layout={LAYOUT.L2A}
            testID="inner"
            list={
                <Pane accessibilityLabel="Inner list">
                    {probes ? <Probe id="inner-list" /> : null}
                    <TextRows count={4} prefix="Inner" />
                </Pane>
            }
            detail={
                <Pane accessibilityLabel="Inner detail">
                    {probes ? <Probe id="inner-detail" /> : null}
                    <ScreenWrapper.Container>
                        {probes ? <Probe id="inner-detail-container" /> : null}
                        <Text>Nested content.</Text>
                    </ScreenWrapper.Container>
                </Pane>
            }
            activePane={PANE.LIST}
        />
    </DetailPane>
);

/** A PaneLayout inside a pane of another. */
export const NestedL2A = () => (
    <Window>
        <PaneLayout layout={LAYOUT.L2A} list={<ListPane />} detail={<NestedDetail />} activePane={PANE.LIST} />
    </Window>
);

/** Geometry: the same with probes. */
export const GeoNested = () => (
    <Window>
        <PaneLayout
            layout={LAYOUT.L2A}
            list={<ListPane probes />}
            detail={<NestedDetail probes />}
            activePane={PANE.LIST}
        />
    </Window>
);

// ---- Supporting pane and three pane geometry (F-03, F-66) ----

const SupportingPane = ({ probes, tall }) => (
    <Pane accessibilityLabel="Case">
        {probes ? <Probe id="supporting" /> : null}
        <PaneHeader title="Case" />
        {tall ? (
            <ScrollView testID="audit-supporting-scroll" style={{ flex: 1 }}>
                <View style={{ paddingHorizontal: 16 }}>
                    <TextRows count={60} prefix="Evidence" />
                </View>
            </ScrollView>
        ) : (
            <ScreenWrapper.Container>
                {probes ? <Probe id="supporting-container" /> : null}
                <Text>Supporting information.</Text>
            </ScreenWrapper.Container>
        )}
        {tall ? (
            <PaneFooter
                caption="Decision"
                actions={[
                    { key: 'reject', label: 'Reject', tone: 'danger', onPress: () => {} },
                    { key: 'approve', label: 'Approve', onPress: () => {} },
                ]}
            />
        ) : null}
    </Pane>
);

/** Geometry: L2B with probes (stacked on medium, bottom sheet on compact). */
export const GeoL2B = () => (
    <Window>
        <PaneLayout layout={LAYOUT.L2B} primary={<DetailPane probes />} supporting={<SupportingPane probes />} />
    </Window>
);

/** Geometry: L3 with probes, the supporting pane's sheet held open (large: side sheet; XL: inline). */
export const GeoL3 = () => (
    <Window>
        <PaneLayout
            layout={LAYOUT.L3}
            list={<ListPane probes />}
            detail={<DetailPane probes />}
            supporting={<SupportingPane probes />}
            activePane={PANE.LIST}
            supportingOpen
            onToggleSupporting={() => {}}
            supportingLabel="Case"
        />
    </Window>
);

/** F-07: L3 whose supporting pane is tall (a header, its own scroll, a footer that stays). */
export const L3Tall = () => (
    <Window>
        <PaneLayout
            layout={LAYOUT.L3}
            list={<ListPane />}
            detail={<DetailPane />}
            supporting={<SupportingPane tall />}
            activePane={PANE.LIST}
            supportingOpen
            onToggleSupporting={() => {}}
            supportingLabel="Case"
        />
    </Window>
);

// ---- Scroll retention on compact list-detail (F-21) and focus on the swap (F-10) ----

const ScrollList = ({ onOpen }) => (
    <Pane accessibilityLabel="List">
        <PaneHeader title="List" />
        <ScrollView testID="audit-list-scroll" style={{ flex: 1 }}>
            {rows(80, 'Item').map((title) => (
                <Text
                    key={title}
                    accessibilityRole="button"
                    focusable
                    onPress={() => onOpen(title)}
                    style={{ paddingVertical: 12, paddingHorizontal: 16 }}
                >
                    {title}
                </Text>
            ))}
        </ScrollView>
    </Pane>
);

const SwapLayout = ({ keepMounted }) => {
    const [task, setTask] = useState();
    // The bench's handle for opening and closing a row (Rev 6 §0, `f21`).
    useEffect(() => {
        window.__audit = { setTask };
        return () => {
            delete window.__audit;
        };
    }, []);
    return (
        <Window>
            <PaneLayout
                layout={LAYOUT.L2A}
                list={<ScrollList onOpen={setTask} />}
                detail={
                    <Pane accessibilityLabel="Detail">
                        <PaneHeader title={task ?? 'None'} />
                        <Text>Detail of {task ?? 'nothing'}.</Text>
                    </Pane>
                }
                activePane={task ? PANE.DETAIL : PANE.LIST}
                onBack={() => setTask(undefined)}
                keepMounted={keepMounted}
            />
        </Window>
    );
};

export const KeepMountedList = () => <SwapLayout keepMounted />;
export const NotKeptList = () => <SwapLayout keepMounted={false} />;

// ---- Feed geometry ----

// Feed lays out its direct children, so the cards are passed as an array, never wrapped in one component.
const cards = (count, color) =>
    rows(count, 'Card').map((title) => (
        <View key={title} style={{ height: 80, backgroundColor: color }}>
            <Text>{title}</Text>
        </View>
    ));

/** Feed in a single pane and in a Body, with probes (columns told vs drawn). */
export const GeoFeed = () => {
    const { colors } = useAppTheme();
    return (
        <Window>
            <PaneLayout
                layout={LAYOUT.L2A}
                list={
                    <Pane accessibilityLabel="Feed pane">
                        <Probe id="feed-pane" />
                        <Feed testID="feed-pane">{cards(6, colors.surfaceContainerHighest)}</Feed>
                    </Pane>
                }
                detail={
                    <Pane accessibilityLabel="Feed body">
                        <Body>
                            <Probe id="feed-body" />
                            <Feed testID="feed-body">{cards(6, colors.surfaceContainerHighest)}</Feed>
                        </Body>
                    </Pane>
                }
                activePane={PANE.LIST}
            />
        </Window>
    );
};

// ---- Surfaces (final review revision of the surface supplement, §2.4): the seven presets ----

// The navigation's color is the host's alone (`theme.surfaces`, §2.2), which a layout's prop cannot reach; each fixture
// hands its preset to the host through the theme and to the layout through its `surfaces` prop. Module constants, so
// every theme and preset keeps its identity across renders.
const SURFACE_THEMES = Object.freeze(
    Object.fromEntries(Object.entries(SURFACES).map(([preset, surfaces]) => [preset, { ...appTheme, surfaces }]))
);

const SurfacesFixture = ({ preset, layout }) => {
    const surfaces = SURFACES[preset];
    let content;
    if (layout === LAYOUT.L1) {
        content = <HostSinglePane surfaces={surfaces} />;
    } else if (layout === LAYOUT.L2B) {
        content = (
            <PaneLayout layout={layout} surfaces={surfaces} primary={<DetailPane />} supporting={<SupportingPane />} />
        );
    } else {
        content = (
            <PaneLayout
                layout={layout}
                surfaces={surfaces}
                list={<ListPane />}
                detail={<DetailPane />}
                supporting={layout === LAYOUT.L3 ? <SupportingPane /> : undefined}
                activePane={PANE.LIST}
                supportingLabel="Case"
            />
        );
    }
    return (
        <Provider theme={SURFACE_THEMES[preset]}>
            <Host>{content}</Host>
        </Provider>
    );
};

const SURFACE_ARGS = Object.freeze({ layout: LAYOUT.L3 });
const SURFACE_ARG_TYPES = Object.freeze({
    layout: { control: 'select', options: [LAYOUT.L1, LAYOUT.L2A, LAYOUT.L2B, LAYOUT.L3] },
});

export const SurfacesV1 = ({ layout }) => <SurfacesFixture preset="V1" layout={layout} />;
SurfacesV1.args = SURFACE_ARGS;
SurfacesV1.argTypes = SURFACE_ARG_TYPES;

export const SurfacesV2 = ({ layout }) => <SurfacesFixture preset="V2" layout={layout} />;
SurfacesV2.args = SURFACE_ARGS;
SurfacesV2.argTypes = SURFACE_ARG_TYPES;

export const SurfacesV3 = ({ layout }) => <SurfacesFixture preset="V3" layout={layout} />;
SurfacesV3.args = SURFACE_ARGS;
SurfacesV3.argTypes = SURFACE_ARG_TYPES;

export const SurfacesV4 = ({ layout }) => <SurfacesFixture preset="V4" layout={layout} />;
SurfacesV4.args = SURFACE_ARGS;
SurfacesV4.argTypes = SURFACE_ARG_TYPES;

export const SurfacesV5 = ({ layout }) => <SurfacesFixture preset="V5" layout={layout} />;
SurfacesV5.args = SURFACE_ARGS;
SurfacesV5.argTypes = SURFACE_ARG_TYPES;

export const SurfacesOC1 = ({ layout }) => <SurfacesFixture preset="OC1" layout={layout} />;
SurfacesOC1.args = SURFACE_ARGS;
SurfacesOC1.argTypes = SURFACE_ARG_TYPES;

export const SurfacesOC2 = ({ layout }) => <SurfacesFixture preset="OC2" layout={layout} />;
SurfacesOC2.args = SURFACE_ARGS;
SurfacesOC2.argTypes = SURFACE_ARG_TYPES;
