import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Provider } from 'react-native-paper';
import renderer, { act } from 'react-test-renderer';

import { SafeArea } from '../../Layout/__tests__/__fixtures__/window';
import { LayoutContext, NO_LAYOUT, useAvailableWidth } from '../../Layout/LayoutContext';
import { PaneSurfaceContext } from '../../Layout/Pane';
import { NO_PANE, PaneContext } from '../../Layout/PaneContext';
import { appTheme } from '../../Theme/appTheme';
import ScreenWrapper from '../ScreenWrapper';
import ScreenWrapperContainer from '../ScreenWrapperContainer';

// The insets come from react-native-safe-area-context's own Provider, as an app's SafeAreaProvider gives them.
const SIDE_INSETS = { top: 0, bottom: 0, left: 47, right: 21 };

// The colour of a screen's frame (owner, 2026-12-01): inside a pane the container owns it.
const backgroundOf = (pane) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <SafeArea>
                <PaneContext.Provider value={pane}>
                    <ScreenWrapper withScrollView={false} />
                </PaneContext.Provider>
            </SafeArea>
        );
    });
    const { backgroundColor } = StyleSheet.flatten(tree.root.findByType('View').props.style);
    act(() => tree.unmount());
    return backgroundColor;
};

describe('ScreenWrapper', () => {
    it('paints the light single column on its own, and none in a pane that is the whole screen', () => {
        // Outside a layout a screen is one column: light (owner, 2026-12-03).
        expect(backgroundOf(NO_PANE)).toBe(appTheme.colors.surfaceContainerLowest);
        // The layout's light window shows under one column (owner, 2026-12-03).
        expect(backgroundOf({ ...NO_PANE, role: 'list', single: true, fullBleed: true })).toBeUndefined();
    });

    it("clears each side's own inset, never the left one on the right", () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <SafeArea insets={SIDE_INSETS}>
                    <ScreenWrapper withScrollView={false} />
                </SafeArea>
            );
        });
        const { paddingLeft, paddingRight } = StyleSheet.flatten(tree.root.findByType('View').props.style);
        act(() => tree.unmount());
        expect({ paddingLeft, paddingRight }).toEqual({ paddingLeft: 47, paddingRight: 21 });
    });

    it('paints none inside a pane: its surface, or the window under a list beside its detail, shows', () => {
        expect(backgroundOf({ ...NO_PANE, role: 'list' })).toBeUndefined();
        expect(backgroundOf({ ...NO_PANE, role: 'detail' })).toBeUndefined();
    });

    // Final review revision §2.3 rule 5: outside a layout, in a sheet (a map sheet's content or footer), it paints the
    // sheet's container; in a PaneLayout pane or sheet the layout keeps the colour, whatever the sheet provides.
    it("paints a sheet's container outside a layout, and still none in a layout's pane or sheet", () => {
        const backgroundOn = (pane) => {
            let tree;
            act(() => {
                tree = renderer.create(
                    <SafeArea>
                        <PaneSurfaceContext.Provider value="rgb(1, 2, 3)">
                            <PaneContext.Provider value={pane}>
                                <ScreenWrapper withScrollView={false} />
                            </PaneContext.Provider>
                        </PaneSurfaceContext.Provider>
                    </SafeArea>
                );
            });
            const { backgroundColor } = StyleSheet.flatten(tree.root.findByType('View').props.style);
            act(() => tree.unmount());
            return backgroundColor;
        };
        expect(backgroundOn(NO_PANE)).toBe('rgb(1, 2, 3)');
        expect(backgroundOn({ ...NO_PANE, role: 'supporting', inSheet: true })).toBeUndefined();
        expect(backgroundOn({ ...NO_PANE, role: 'list', single: true, fullBleed: true })).toBeUndefined();
    });

    it('gives its content the width it was given less the side insets it clears, before the first frame', () => {
        let given;
        const Probe = () => {
            given = useAvailableWidth();
            return null;
        };
        let tree;
        act(() => {
            tree = renderer.create(
                <SafeArea insets={SIDE_INSETS}>
                    <LayoutContext.Provider value={{ ...NO_LAYOUT, width: 900 }}>
                        <ScreenWrapper withScrollView={false}>
                            <Probe />
                        </ScreenWrapper>
                    </LayoutContext.Provider>
                </SafeArea>
            );
        });
        act(() => tree.unmount());
        expect(given).toBe(900 - 47 - 21);
    });

    // Rev 6 CH-05 (F-05): its value comes from the one constructor, so a slot of `Panes` it stands in is not passed on.
    it('passes on every field it stands in but `paneSlot`, which was its own', () => {
        let given;
        const Probe = () => {
            given = React.useContext(LayoutContext);
            return null;
        };
        let tree;
        act(() => {
            tree = renderer.create(
                <SafeArea insets={SIDE_INSETS}>
                    <LayoutContext.Provider value={{ width: 900, inBody: true, inPane: true, paneSlot: true }}>
                        <ScreenWrapper withScrollView={false}>
                            <Probe />
                        </ScreenWrapper>
                    </LayoutContext.Provider>
                </SafeArea>
            );
        });
        act(() => tree.unmount());
        expect(given).toEqual({ width: 832, inBody: true, inPane: true, paneSlot: false });
    });

    // Rev 6 CH-05 (F-05/F-26): the container's value comes from the same constructor, so a `Pane` under a container
    // that stands in a slot of `Panes` is not taken for the slot's own child.
    it('Container: passes on every field it stands in but `paneSlot`, frozen', () => {
        let given;
        const Probe = () => {
            given = React.useContext(LayoutContext);
            return null;
        };
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <LayoutContext.Provider value={{ width: 900, inBody: false, inPane: true, paneSlot: true }}>
                        <ScreenWrapperContainer>
                            <Probe />
                        </ScreenWrapperContainer>
                    </LayoutContext.Provider>
                </Provider>
            );
        });
        act(() => tree.unmount());
        // The pane's own 16 on each side (`useSideInset`).
        expect(given).toEqual({ width: 868, inBody: false, inPane: true, paneSlot: false });
        expect(Object.isFrozen(given)).toBe(true);
    });

    // Rev 6 CH-47 (F-36): the same props reach the frame in both branches.
    it("adds `style` to the frame with or without the scroll view, the caller's scroll props winning", () => {
        const style = { borderWidth: 2 };
        const onScroll = jest.fn();
        const frameOf = (props) => {
            let tree;
            act(() => {
                tree = renderer.create(
                    <SafeArea>
                        <ScreenWrapper style={style} {...props} />
                    </SafeArea>
                );
            });
            const frame = StyleSheet.flatten(tree.root.findByType(View).props.style);
            const scroll = tree.root.findAllByType(ScrollView)[0]?.props;
            act(() => tree.unmount());
            return { frame, scroll };
        };
        expect(frameOf({ withScrollView: false }).frame.borderWidth).toBe(2);
        const { frame, scroll } = frameOf({ keyboardShouldPersistTaps: 'never', onScroll });
        expect(frame.borderWidth).toBe(2);
        expect(scroll).toMatchObject({
            keyboardShouldPersistTaps: 'never',
            onScroll,
            alwaysBounceVertical: false,
            showsVerticalScrollIndicator: false,
        });
    });

    // Mandate §11: outside a layout it paints the theme's oneColumnWindow; the generic V1 under a theme without one.
    it("paints the theme's one-column window, the generic V1's surface under a product theme that sets none", () => {
        const { surfaces: _surfaces, ...withoutSurfaces } = appTheme;
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={withoutSurfaces}>
                    <SafeArea>
                        <ScreenWrapper withScrollView={false} />
                    </SafeArea>
                </Provider>
            );
        });
        // The frame, not the provider's own views.
        const { backgroundColor } = StyleSheet.flatten(
            tree.root.findByType(ScreenWrapper).findByType(View).props.style
        );
        act(() => tree.unmount());
        expect(backgroundColor).toBe(appTheme.colors.surface);
    });
});
