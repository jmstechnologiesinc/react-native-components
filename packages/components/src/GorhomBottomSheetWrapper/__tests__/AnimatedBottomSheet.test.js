// The sheet is @gorhom/bottom-sheet's (its own test double: the sheet renders its children). The double is CommonJS
// with a `default` key: marked as an ES module so `import BottomSheet from` gets that key.
jest.mock('@jmstechnologiesinc/bottom-sheet', () => ({
    __esModule: true,
    ...require('@jmstechnologiesinc/bottom-sheet/mock'),
}));

import React, { useContext } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import BottomSheet from '@jmstechnologiesinc/bottom-sheet';
import { Provider } from 'react-native-paper';

import { restoreWindow, setWindow } from '../../Layout/__tests__/__fixtures__/window';
import { LayoutContext, NO_LAYOUT } from '../../Layout/LayoutContext';
import { PaneSurfaceContext } from '../../Layout/Pane';
import ScreenWrapper from '../../ScreenWrapper';
import ScreenWrapperContainer from '../../ScreenWrapper/ScreenWrapperContainer';
import { appTheme } from '../../Theme/appTheme';
import { AnimatedBottomSheet } from '../AnimatedBottomSheet';

// The map sheets' container is MD3's bottom sheet role from the theme in use (owner D-F4, CH-67).

const render = (theme, props = {}) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={theme}>
                <AnimatedBottomSheet {...props}>
                    <Text>Trip</Text>
                </AnimatedBottomSheet>
            </Provider>
        );
    });
    return tree;
};

describe('AnimatedBottomSheet', () => {
    it('paints its container surfaceContainerLow from the provider’s theme', () => {
        const theme = { ...appTheme, colors: { ...appTheme.colors, surfaceContainerLow: 'rgb(1, 2, 3)' } };
        const tree = render(theme);
        expect(tree.root.findByType(BottomSheet).props.backgroundStyle).toEqual({ backgroundColor: 'rgb(1, 2, 3)' });
        act(() => tree.unmount());
    });

    it('keeps a background style its caller gives', () => {
        const tree = render(appTheme, { backgroundStyle: { backgroundColor: 'red' } });
        expect(tree.root.findByType(BottomSheet).props.backgroundStyle).toEqual({ backgroundColor: 'red' });
        act(() => tree.unmount());
    });

    // Final review revision §2.3 rule 5 and owner D3: what the sheet renders stands on its container and is a sheet's
    // content. The fork's sheet renders its children, footer and handle in its own tree, inside these providers (the
    // double renders the children only; the footer is passed through as given).
    it('gives what it renders its container color and a pane’s layout, the parent’s width kept', () => {
        const theme = { ...appTheme, colors: { ...appTheme.colors, surfaceContainerLow: 'rgb(1, 2, 3)' } };
        const footerComponent = () => null;
        let surface;
        let layout;
        const Probe = () => {
            surface = useContext(PaneSurfaceContext);
            layout = useContext(LayoutContext);
            return null;
        };
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={theme}>
                    <LayoutContext.Provider value={{ ...NO_LAYOUT, width: 412 }}>
                        <AnimatedBottomSheet footerComponent={footerComponent}>
                            <Probe />
                        </AnimatedBottomSheet>
                    </LayoutContext.Provider>
                </Provider>
            );
        });
        expect(surface).toBe('rgb(1, 2, 3)');
        // Every field of the layout is set (useLayoutValue); `unpaintedPane` (b7fd032) is the parent's, kept.
        expect(layout).toEqual({ width: 412, inBody: false, inPane: true, unpaintedPane: false, paneSlot: false });
        expect(Object.isFrozen(layout)).toBe(true);
        expect(tree.root.findByType(BottomSheet).props.footerComponent).toBe(footerComponent);
        act(() => tree.unmount());
    });

    // F-63 analogue (StandardBottomSheet, CH-37): no slider wrapper, no «Bottom Sheet» label, no grouping on native.
    it('turns off the library’s accessible wrapper through its documented props', () => {
        const tree = render(appTheme);
        expect(tree.root.findByType(BottomSheet).props).toMatchObject({
            accessible: false,
            accessibilityLabel: null,
            accessibilityRole: null,
        });
        act(() => tree.unmount());
    });

    describe('a screen in the sheet', () => {
        afterEach(restoreWindow);

        const renderInSheet = (content) => {
            let tree;
            act(() => {
                tree = renderer.create(
                    <Provider theme={appTheme}>
                        <AnimatedBottomSheet>{content}</AnimatedBottomSheet>
                    </Provider>
                );
            });
            return tree;
        };

        it('paints the sheet’s container, not the one-column window', () => {
            const tree = renderInSheet(<ScreenWrapper withScrollView={false} />);
            const frame = tree.root.findByType(ScreenWrapper).findByType(View);
            expect(StyleSheet.flatten(frame.props.style).backgroundColor).toBe(appTheme.colors.surfaceContainerLow);
            expect(appTheme.colors.surfaceContainerLow).not.toBe(appTheme.colors.surfaceContainerLowest);
            act(() => tree.unmount());
        });

        it('pads its container by the pane’s 16, not the medium window’s 24 margin', () => {
            setWindow(700);
            const tree = renderInSheet(<ScreenWrapperContainer />);
            const { paddingLeft, paddingRight } = StyleSheet.flatten(
                tree.root.findByType(ScreenWrapperContainer).findByType(View).props.style
            );
            expect({ paddingLeft, paddingRight }).toEqual({ paddingLeft: 16, paddingRight: 16 });
            act(() => tree.unmount());
        });
    });
});
