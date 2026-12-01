jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Divider, Provider } from 'react-native-paper';

import Body from '../../Layout/Body';
import Pane from '../../Layout/Pane';
import Panes from '../../Layout/Panes';
import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import ClosingInvitation from '../ClosingInvitation';
import LandingHero from '../LandingHero';
import LandingPage from '../LandingPage';
import SectionStack from '../SectionStack';
import SiteFooter from '../SiteFooter';

// The Landing parts on Layout's Body and Panes: the page's frame, the hero's 2 : 3 panes and its 412 form, a section
// composed from its pieces in the order written, and the closing invitation's wrapping row. Geometry on a theme that renders
// dp 1:1 (Paper scales its tokens under jest).

jest.useFakeTimers();

const IDENTITY = {
    ...appTheme,
    roundness: 4,
    spacing: Object.fromEntries(Array.from({ length: 20 }, (_, index) => [`x${index + 1}`, 4 * (index + 1)])),
};
const INITIAL_WINDOW = Dimensions.get('window');
const PHOTO = { source: { uri: 'photo' } };

const setWindow = (width) =>
    act(() => {
        Dimensions.set({ window: { ...INITIAL_WINDOW, width, height: 1000 } });
    });

const mounted = [];

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={IDENTITY}>{element}</Provider>);
    });
    mounted.push(tree);
    return tree;
};

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
        jest.runOnlyPendingTimers();
    });
    act(() => {
        Dimensions.set({ window: INITIAL_WINDOW });
    });
});

beforeAll(() => setI18nConfig());

const isHost = (node) => typeof node.type === 'string';
const hostOf = (tree, testID) => tree.root.findAll((node) => isHost(node) && node.props.testID === testID)[0];
const styleOf = (node) => StyleSheet.flatten(node.props.style) ?? {};
const hostParent = (node) => {
    let parent = node.parent;
    while (parent && !isHost(parent)) parent = parent.parent;
    return parent;
};
const contains = (ancestor, node) => {
    for (let parent = node.parent; parent; parent = parent.parent) if (parent === ancestor) return true;
    return false;
};

describe('LandingPage', () => {
    it.each([
        [360, 16],
        [1600, 24],
    ])("at %i stands in a contained body: 1440 at most, centred, the window's margin %i", (window, margin) => {
        setWindow(window);
        const tree = render(
            <LandingPage>
                <View testID="part" />
            </LandingPage>
        );
        expect(styleOf(hostParent(hostOf(tree, 'part')))).toMatchObject({
            maxWidth: 1440,
            alignSelf: 'center',
            paddingHorizontal: margin,
        });
    });
});

describe('a section composed from its pieces', () => {
    const marksOf = (tree) =>
        tree.root
            .findAll((node) => isHost(node) && ['photo', 'heading', 'list'].includes(node.props.testID))
            .map((node) => node.props.testID);

    it('SectionStack: its pieces in the order written, MD3’s 24 dp apart, at every width', () => {
        setWindow(1440);
        const tree = render(
            <Body>
                <SectionStack testID="section">
                    <View testID="heading" />
                    <View testID="list" />
                </SectionStack>
            </Body>
        );
        expect(styleOf(hostOf(tree, 'section')).gap).toBe(24);
        expect(marksOf(tree)).toEqual(['heading', 'list']);
    });

    // Owner, 2026-11-30 (D1): what is written is what is shown and read, at every width.
    it.each([1000, 839])('beside its photograph (Panes) at %i: the pieces in the order written', (window) => {
        setWindow(window);
        const tree = render(
            <Body width="contained">
                <Panes align="center" testID="section">
                    <Pane surface={false}>
                        <View testID="photo" />
                    </Pane>
                    <Pane surface={false}>
                        <SectionStack>
                            <View testID="heading" />
                            <View testID="list" />
                        </SectionStack>
                    </Pane>
                </Panes>
            </Body>
        );
        expect(marksOf(tree)).toEqual(['photo', 'heading', 'list']);
        expect(contains(hostOf(tree, 'section-0'), hostOf(tree, 'photo'))).toBe(true);
        expect(contains(hostOf(tree, 'section-1'), hostOf(tree, 'heading'))).toBe(true);
    });
});

describe('LandingHero', () => {
    // The hero as a host composes it: its main column (logo, headline, sign-in) and, unless `aside` is null, its aside
    // (the photograph by default).
    const hero = ({ logo, fill = false, aside = <LandingHero.Photo photo={PHOTO} fill={fill} /> } = {}) => (
        <LandingPage top="hero">
            <LandingHero>
                <LandingHero.Main>
                    {logo ? <LandingHero.Logo>{logo}</LandingHero.Logo> : null}

                    <LandingHero.Headline title="Headline" text="What we offer." />
                    <LandingHero.SignIn>
                        <View testID="form" />
                    </LandingHero.SignIn>
                </LandingHero.Main>
                {aside ? <LandingHero.Aside>{aside}</LandingHero.Aside> : null}
            </LandingHero>
        </LandingPage>
    );
    const formBox = (tree) => hostParent(hostOf(tree, 'form'));
    const headline = (tree) =>
        tree.root.findAll((node) => node.props.accessibilityRole === 'header' && node.props.variant)[0].props.variant;

    it.each([
        [840, false],
        [971, false],
        [972, true],
        [1024, true],
        [1440, true],
        [1920, true],
    ])('at %i: two panes 2 : 3 side by side %s, the form 412 at most either way', (window, sideBySide) => {
        setWindow(window);
        const tree = render(hero());
        const panes = hostOf(tree, 'landing-hero');
        expect(styleOf(panes).flexDirection).toBe(sideBySide ? 'row' : undefined);
        expect(styleOf(formBox(tree)).maxWidth).toBe(412);
        expect(headline(tree)).toBe(sideBySide ? 'displayMedium' : 'displaySmall');
        expect(contains(hostOf(tree, 'landing-hero-0'), hostOf(tree, 'form'))).toBe(true);
        if (sideBySide) {
            expect(styleOf(panes).alignItems).toBe('stretch');
            expect(styleOf(hostOf(tree, 'landing-hero-0')).flexGrow).toBe(2);
            expect(styleOf(hostOf(tree, 'landing-hero-1')).flexGrow).toBe(3);
        }
    });

    it.each([400, 599])('at %i (a phone, compact): one column, the form across its whole width', (window) => {
        // Owner, 2026-11-30: on a phone the sign-in takes the column's whole width.
        setWindow(window);
        const tree = render(hero());
        expect(styleOf(hostOf(tree, 'landing-hero')).flexDirection).toBeUndefined();
        expect(styleOf(formBox(tree)).maxWidth).toBeUndefined();
    });

    // The host's logo, drawn at the size the hero gives it.
    const logo = ({ size }) => <View testID="logo" style={{ width: size }} />;

    it("shows the host's logo in the text's column, over the headline, at the app icon's 48 dp", () => {
        // Owner, 2026-11-30: the logo on the leading side, over the hero's text and sign-in.
        setWindow(1440);
        const tree = render(hero({ logo }));
        expect(contains(hostOf(tree, 'landing-hero-0'), hostOf(tree, 'logo'))).toBe(true);
        expect(styleOf(hostOf(tree, 'logo')).width).toBe(48);
        expect(styleOf(hostParent(hostOf(tree, 'logo'))).alignSelf).toBe('flex-start');
        // 32 dp to the headline in all: the column's 16 and the logo's own 16 (owner, 2026-11-30).
        expect(styleOf(hostParent(hostOf(tree, 'logo'))).paddingBottom).toBe(16);
    });

    it('in one column centres the logo at the welcome’s 88 dp', () => {
        // Owner, 2026-11-30: stacked, the logo as the app's main branch drew it.
        setWindow(400);
        const tree = render(hero({ logo }));
        expect(styleOf(hostOf(tree, 'logo')).width).toBe(88);
        expect(styleOf(hostParent(hostOf(tree, 'logo'))).alignSelf).toBe('center');
    });

    it('at 600 (medium): the form 412 at most again', () => {
        setWindow(600);
        expect(styleOf(formBox(render(hero()))).maxWidth).toBe(412);
    });

    it('fills the photograph at the first screen’s height side by side; the sign-in never stretches it', () => {
        setWindow(1440);
        const tree = render(hero({ fill: true }));
        // The window's 1000 less the hero's 24 above and below (the window's margin).
        const frame = hostParent(tree.root.findAll((node) => isHost(node) && node.props.source === PHOTO.source)[0]);
        expect(styleOf(hostParent(frame)).height).toBe(952);
    });

    it('without an aside: one column, no panes', () => {
        setWindow(1440);
        const tree = render(hero({ aside: null }));
        expect(hostOf(tree, 'landing-hero')).toBeUndefined();
        expect(styleOf(formBox(tree)).maxWidth).toBe(412);
    });

    it('takes any aside the host composes (an avatar instead of the photograph) in the trailing pane', () => {
        // Owner, 2026-11-30: the driver and vendor heroes put the payments avatar beside the sign-in.
        setWindow(1440);
        const tree = render(hero({ aside: <View testID="avatar" /> }));
        expect(styleOf(hostOf(tree, 'landing-hero')).flexDirection).toBe('row');
        expect(contains(hostOf(tree, 'landing-hero-1'), hostOf(tree, 'avatar'))).toBe(true);
        expect(headline(tree)).toBe('displayMedium');
    });

    it('keeps the aside at the top of the row, or centres it when it asks to', () => {
        setWindow(1440);
        const asideStyle = (tree) => styleOf(hostParent(hostOf(tree, 'avatar')));
        const top = render(hero({ aside: <View testID="avatar" /> }));
        expect(asideStyle(top).justifyContent).toBeUndefined();
        const centred = render(
            <LandingPage top="hero">
                <LandingHero>
                    <LandingHero.Main>
                        <LandingHero.Headline title="Headline" text="What we offer." />
                    </LandingHero.Main>
                    <LandingHero.Aside align="center">
                        <View testID="avatar" />
                    </LandingHero.Aside>
                </LandingHero>
            </LandingPage>
        );
        expect(asideStyle(centred).justifyContent).toBe('center');
    });
});

describe('SiteFooter', () => {
    it('draws its divider across the window and its content in a contained body, about | sections as panes', () => {
        setWindow(1600);
        const tree = render(
            <SiteFooter
                about={{ text: 'Daxir.' }}
                sections={[{ key: 'legal', title: 'Legal', links: [{ key: 'terms', label: 'Terms', href: '/t' }] }]}
                navigationLabel="Footer"
                testID="footer"
            />
        );
        const footer = hostOf(tree, 'footer');
        const divider = tree.root.findAll((node) => node.type === Divider)[0];
        const top = hostOf(tree, 'footer-top');
        const body = hostParent(top);
        expect(contains(body, divider)).toBe(false);
        expect(hostParent(body)).toBe(footer);
        expect(styleOf(body)).toMatchObject({ maxWidth: 1440, paddingHorizontal: 24 });
        expect(styleOf(top).flexDirection).toBe('row');
    });
});

describe('ClosingInvitation', () => {
    it('is a wrapping row: the words grow from a fixed pane’s width, the action wraps under where they do not fit', () => {
        setWindow(1440);
        const tree = render(
            <Body>
                <ClosingInvitation title="Join" text="Now." action={{ label: 'Start', onPress: jest.fn() }} />
            </Body>
        );
        const words = hostParent(
            tree.root.findAll((node) => isHost(node) && node.props.accessibilityRole === 'header')[0]
        );
        expect(styleOf(hostParent(words))).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap' });
        expect(styleOf(words)).toMatchObject({ flexGrow: 1, flexBasis: 412 });
    });
});
