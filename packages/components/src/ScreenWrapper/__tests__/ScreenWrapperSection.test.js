jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { List, Provider } from 'react-native-paper';

import Body from '../../Layout/Body';
import { LayoutContext, NO_LAYOUT, useAvailableWidth } from '../../Layout/LayoutContext';
import { paneMetrics, sizeClassOf } from '../../Layout/metrics';
import { setI18nConfig } from '../../Localization/Localization';
import MutedText from '../../MutedText/MutedText';
import { appTheme } from '../../Theme/appTheme';
import ScreenWrapperSection from '../ScreenWrapperSection';

// A section's description is MD3's supporting text under its subheader: the theme's muted body text, on the spacing
// grid, so it follows the theme instead of a hand-picked size and colour.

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

describe('ScreenWrapperSection', () => {
    it('writes its description as muted supporting text under its title', () => {
        const tree = render(<ScreenWrapperSection title="Payouts" description="Where your earnings go" />);
        expect(tree.root.findByType(List.Subheader).props.children).toBe('Payouts');
        const description = tree.root.findByType(MutedText);
        expect(description.props.children).toBe('Where your earnings go');
        expect(description.props.style).toEqual({ paddingBottom: appTheme.spacing.x3 });
    });

    it('pads its sides with the one side inset: the window margin, a pane 16, none inside a Body', () => {
        const section = <ScreenWrapperSection withPaddingHorizontal />;
        // The section's own view: the last View drawn (inside a Body, the body's comes first).
        const sidePadding = (tree) => {
            const style = StyleSheet.flatten(tree.root.findAll((node) => node.type === View).pop().props.style);
            return [style.paddingLeft, style.paddingRight];
        };
        // On a screen, the window's MD3 margin for the test window's class.
        const { margin, paneInset } = paneMetrics(appTheme, sizeClassOf(Dimensions.get('window').width));
        expect(sidePadding(render(section))).toEqual([margin, margin]);
        // In a pane within the window's margins (PaneLayout has the margin): the pane's own 16.
        const inPane = render(
            <LayoutContext.Provider value={{ ...NO_LAYOUT, inPane: true }}>{section}</LayoutContext.Provider>
        );
        expect(sidePadding(inPane)).toEqual([paneInset, paneInset]);
        expect(paneInset).toBe(16);
        expect(sidePadding(render(<Body>{section}</Body>))).toEqual([undefined, undefined]);
    });

    it("keeps the space above and below of Paper's List.Section, with a title and without one", () => {
        // The section's own view: the last View drawn.
        const styleOf = (section) =>
            StyleSheet.flatten(
                render(section)
                    .root.findAll((node) => node.type === View)
                    .pop().props.style
            );
        expect(styleOf(<ScreenWrapperSection />)).toMatchObject({ paddingTop: 8, paddingBottom: 8 });
        expect(styleOf(<ScreenWrapperSection title="Payouts" />)).toMatchObject({ paddingTop: 8, paddingBottom: 8 });
    });

    it('has no supporting text without a description', () => {
        const tree = render(<ScreenWrapperSection title="Payouts" />);
        expect(tree.root.findAllByType(MutedText)).toHaveLength(0);
    });

    it('gives its content its width less the side padding it adds, and the whole width inside a Body', () => {
        const widths = {};
        const Probe = ({ name }) => {
            widths[name] = useAvailableWidth();
            return null;
        };
        render(
            <LayoutContext.Provider value={{ ...NO_LAYOUT, width: 800 }}>
                <ScreenWrapperSection withPaddingHorizontal>
                    <Probe name="screen" />
                </ScreenWrapperSection>
            </LayoutContext.Provider>
        );
        const { margin } = paneMetrics(appTheme, sizeClassOf(Dimensions.get('window').width));
        expect(widths.screen).toBe(800 - 2 * margin);

        render(
            <Body>
                <Probe name="body" />
                <ScreenWrapperSection withPaddingHorizontal>
                    <Probe name="sectionInBody" />
                </ScreenWrapperSection>
            </Body>
        );
        expect(widths.sectionInBody).toBe(widths.body);
    });
});
