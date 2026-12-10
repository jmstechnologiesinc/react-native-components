import React, { useState } from 'react';
import { View } from 'react-native';

import { Provider, Text } from 'react-native-paper';

import { LAYOUT, PANE, Pane, PaneFooter, PaneHeader, PaneLayout, BottomSheet } from '.';
import Body from './Body';
import Panes from './Panes';
import SideSheet from './SideSheet';
import ListRow from '../ListRow/ListRow';
import SideNav from '../SideNav/SideNav';
import { appTheme, useAppTheme } from '../Theme/appTheme';

export default {
    title: 'packages/Layout',
    parameters: { layout: 'fullscreen' },
};

// The window the stories stand in, exactly the frame's height. No `flex: 1`: inside Storybook's fullscreen column its
// 0% basis would override the height and let the window grow to its content, so no pane would ever scroll (layout
// audit Rev 6 §0, F-52). PaneLayout paints its own window by its SurfaceConfig (`surfaces.js`); this color shows only
// beside it (the rail) and under the stories without one.
const Window = ({ children }) => {
    const { colors } = useAppTheme();
    return (
        <View style={{ height: '100vh', flexDirection: 'row', backgroundColor: colors.elevation.level3 }}>
            {children}
        </View>
    );
};

const ITEMS = ['Queue', 'Partners', 'Rules', 'Audit'].map((label) => ({ key: label, title: label, icon: 'circle-outline' }));

const ListPane = ({ onOpen }) => (
    <Pane accessibilityLabel="Queue">
        <PaneHeader title="Queue" subtitle="3 open" />
        <View role="list" aria-label="Tasks">
            {['Driver license', 'Vehicle insurance', 'Background check'].map((title) => (
                <ListRow key={title} title={title} description="Waiting for review" onPress={() => onOpen(title)} />
            ))}
        </View>
    </Pane>
);

const DetailPane = ({ title }) => (
    <Pane accessibilityLabel="Task">
        <PaneHeader title={title ?? 'No task'} actions={[{ icon: 'refresh', label: 'Refresh', onPress: () => {} }]} />
        <View style={{ flex: 1, padding: appTheme.spacing.x4 }}>
            <Text>The task's details.</Text>
        </View>
        <PaneFooter
            caption="Assigned to you"
            actions={[
                { key: 'reject', label: 'Reject', tone: 'danger', onPress: () => {} },
                { key: 'verify', label: 'Verify', onPress: () => {} },
            ]}
        />
    </Pane>
);

const SupportingPane = () => (
    <Pane accessibilityLabel="Partner">
        <PaneHeader title="Partner" />
        <View style={{ padding: appTheme.spacing.x4 }}>
            <Text>Supporting information.</Text>
        </View>
    </Pane>
);

// Resize the window: XL shows three panes; large and expanded move the supporting pane to a side sheet; medium
// and compact show one pane at a time with a back arrow.
export const L3 = () => {
    const [task, setTask] = useState();
    const [active, setActive] = useState('Queue');
    return (
        <Provider>
            <Window>
                <SideNav
                    variant="rail"
                    menuItems={ITEMS}
                    selectedKey={active}
                    onPress={(item) => setActive(item.key)}
                    accessibilityRole="navigation"
                    accessibilityLabel="Sections"
                />
                <PaneLayout
                    layout={LAYOUT.L3}
                    list={<ListPane onOpen={setTask} />}
                    detail={<DetailPane title={task} />}
                    supporting={<SupportingPane />}
                    activePane={task ? PANE.DETAIL : PANE.LIST}
                    onBack={() => setTask(undefined)}
                    supportingLabel="Partner"
                />
            </Window>
        </Provider>
    );
};

export const L2A = () => {
    const [task, setTask] = useState();
    return (
        <Provider>
            <Window>
                <PaneLayout
                    layout={LAYOUT.L2A}
                    list={<ListPane onOpen={setTask} />}
                    detail={<DetailPane title={task} />}
                    activePane={task ? PANE.DETAIL : PANE.LIST}
                    onBack={() => setTask(undefined)}
                />
            </Window>
        </Provider>
    );
};

// MD3's supporting pane: beside the primary pane from expanded (trailing by default; `supportingPlacement` puts it
// leading), below it on medium, and in a standard bottom sheet over it on compact.
export const L2B = () => (
    <Provider>
        <Window>
            <PaneLayout
                layout={LAYOUT.L2B}
                primary={<DetailPane title="Partner case" />}
                supporting={<SupportingPane />}
            />
        </Window>
    </Provider>
);

export const Sheets = () => {
    const [side, setSide] = useState(false);
    const [bottom, setBottom] = useState(false);
    return (
        <Provider>
            <Window>
                <Pane accessibilityLabel="Sheets">
                    <PaneFooter
                        actions={[
                            { key: 'side', label: 'Side sheet', onPress: () => setSide(true) },
                            { key: 'bottom', label: 'Bottom sheet', onPress: () => setBottom(true) },
                        ]}
                    />
                </Pane>
                <SideSheet visible={side} onDismiss={() => setSide(false)} title="Validation">
                    <Text style={{ padding: appTheme.spacing.x6 }}>
                        Esc, the scrim or the close button dismiss it.
                    </Text>
                </SideSheet>
                <BottomSheet visible={bottom} onDismiss={() => setBottom(false)} title="Checks">
                    <Text style={{ padding: appTheme.spacing.x6 }}>
                        Esc, the scrim or the close button dismiss it.
                    </Text>
                </BottomSheet>
            </Window>
        </Provider>
    );
};

// A contained body (1440 at most, centred, the window's MD3 margin inside) holding panes by weight and a fixed one.
// Resize the window: from expanded up the panes stand side by side while every flexible one is at least a fixed
// pane wide, else they stack in reading order.
export const BodyPanes = () => (
    <Provider>
        <Window>
            <Body width="contained">
                <Panes>
                    <Pane fixed accessibilityLabel="Fixed">
                        <PaneHeader title="Fixed" subtitle="MD3 fixed pane" />
                    </Pane>
                    <Pane weight={2} accessibilityLabel="Two shares">
                        <PaneHeader title="Weight 2" />
                    </Pane>
                    <Pane weight={3} accessibilityLabel="Three shares">
                        <PaneHeader title="Weight 3" />
                    </Pane>
                </Panes>
            </Body>
        </Window>
    </Provider>
);

// Transparent panes (`surface={false}`) with a nested body: the inner body adds no margins.
export const TransparentPanes = () => (
    <Provider>
        <Window>
            <Body width="contained">
                <Panes align="center">
                    <Pane weight={2} surface={false}>
                        <Body>
                            <Text variant="headlineMedium">Two fifths</Text>
                        </Body>
                    </Pane>
                    <Pane weight={3} surface={false}>
                        <Text variant="bodyLarge">Three fifths, centred against its neighbour.</Text>
                    </Pane>
                </Panes>
            </Body>
        </Window>
    </Provider>
);
