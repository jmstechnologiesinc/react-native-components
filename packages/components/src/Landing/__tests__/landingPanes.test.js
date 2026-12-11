jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { HeaderHeightContext } from '@react-navigation/elements';
import { Divider, Provider } from 'react-native-paper';

import Body from '../../Layout/Body';
import Pane from '../../Layout/Pane';
import Panes from '../../Layout/Panes';
import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import ClosingInvitation from '../ClosingInvitation';
import FaqAccordion from '../FaqAccordion';
import LandingHero from '../LandingHero';
import LandingPage from '../LandingPage';
import SectionStack from '../SectionStack';
import SiteFooter from '../SiteFooter';

// The Landing parts on Layout's Body and Panes: the page's frame, the hero's 2 : 3 panes and its form, a section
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

const setWindow = (width, height = 1000) =>
    act(() => {
        Dimensions.set({ window: { ...INITIAL_WINDOW, width, height } });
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
                {logo ? <LandingHero.Logo>{logo}</LandingHero.Logo> : null}
                <LandingHero.Main>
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
    ])('at %i: two panes 2 : 3 side by side %s, the form across its column either way', (window, sideBySide) => {
        setWindow(window);
        const tree = render(hero());
        const panes = hostOf(tree, 'landing-hero');
        expect(styleOf(panes).flexDirection).toBe(sideBySide ? 'row' : undefined);
        // Owner, 2026-12-11: the sign-in takes the column's whole width on every window.
        expect(styleOf(formBox(tree)).maxWidth).toBeUndefined();
        expect(headline(tree)).toBe(sideBySide ? 'displayMedium' : 'displaySmall');
        expect(contains(hostOf(tree, 'landing-hero-0'), hostOf(tree, 'form'))).toBe(true);
        if (sideBySide) {
            expect(styleOf(panes).alignItems).toBe('stretch');
            expect(styleOf(hostOf(tree, 'landing-hero-0')).flexGrow).toBe(2);
            expect(styleOf(hostOf(tree, 'landing-hero-1')).flexGrow).toBe(3);
        }
    });

    it.each([400, 599, 600])('at %i: one column, the form across its whole width', (window) => {
        setWindow(window);
        const tree = render(hero());
        expect(styleOf(hostOf(tree, 'landing-hero')).flexDirection).toBeUndefined();
        expect(styleOf(formBox(tree)).maxWidth).toBeUndefined();
    });

    // The host's logo, drawn at the size the hero gives it.
    const logo = ({ size }) => <View testID="logo" style={{ width: size }} />;

    it("shows the host's logo over the panes, on the leading side at the app icon's 48 dp", () => {
        // Owner, 2026-12-11.
        setWindow(1440);
        const tree = render(hero({ logo }));
        expect(contains(hostOf(tree, 'landing-hero'), hostOf(tree, 'logo'))).toBe(false);
        expect(styleOf(hostOf(tree, 'logo')).width).toBe(48);
        expect(styleOf(hostParent(hostOf(tree, 'logo'))).alignSelf).toBe('flex-start');
        // 32 dp to the headline (owner, 2026-11-30).
        expect(styleOf(hostParent(hostOf(tree, 'logo'))).paddingBottom).toBe(32);
    });

    it('in one column centres the logo at the welcome’s 88 dp', () => {
        // Owner, 2026-11-30: stacked, the logo as the app's main branch drew it.
        setWindow(400);
        const tree = render(hero({ logo }));
        expect(styleOf(hostOf(tree, 'logo')).width).toBe(88);
        expect(styleOf(hostParent(hostOf(tree, 'logo'))).alignSelf).toBe('center');
    });

    // The photograph's pane is 820.8 wide at 1440 and 570 at 1024; the hero keeps 24 above it and below it.
    it.each([
        ['the square its photographs are taken in', 1440, 1000, 64, 1],
        ['never taller, however tall the window', 1024, 1366, 64, 1],
        ['4:3 where the square would not show whole', 1440, 900, 64, 4 / 3],
        ['the square again with no header over it', 1440, 900, 0, 1],
        ['3:2 on a shorter window', 1440, 660, 64, 3 / 2],
        ['16:9 on a window too short for any', 1440, 400, 64, 16 / 9],
    ])('beside the sign-in the photograph is Material’s tallest frame that shows whole: %s', (...args) => {
        // Owner, 2026-12-11: nothing of it under the fold and nobody cut by the frame.
        const [, width, height, header, aspectRatio] = args;
        setWindow(width, height);
        const tree = render(
            <HeaderHeightContext.Provider value={header}>{hero({ fill: true })}</HeaderHeightContext.Provider>
        );
        const image = tree.root.findAll((node) => isHost(node) && node.props.source === PHOTO.source)[0];
        expect(styleOf(hostParent(image)).aspectRatio).toBe(aspectRatio);
    });

    it('stacked the photograph keeps the 16:9 media frame', () => {
        setWindow(400);
        const tree = render(hero({ fill: true }));
        const image = tree.root.findAll((node) => isHost(node) && node.props.source === PHOTO.source)[0];
        expect(styleOf(hostParent(image)).aspectRatio).toBe(16 / 9);
    });

    it('without an aside: one column, no panes', () => {
        setWindow(1440);
        const tree = render(hero({ aside: null }));
        expect(hostOf(tree, 'landing-hero')).toBeUndefined();
        expect(styleOf(formBox(tree)).maxWidth).toBeUndefined();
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

describe('FaqAccordion', () => {
    const QUESTIONS = [{ key: 'where', question: 'Where?', answer: 'Here.' }];

    // Owner, 2026-12-10: the rows side to side, their text in line with the page's. Paper keeps 16 before the text.
    it.each([
        [360, 16],
        [1440, 24],
    ])("outside the page's frame, at %i: its text and chevron keep the window's margin, %i", (window, margin) => {
        setWindow(window);
        const tree = render(<FaqAccordion items={QUESTIONS} testID="faq" />);
        expect(styleOf(hostOf(tree, 'faq-where'))).toMatchObject({ paddingLeft: margin - 16, paddingRight: margin });
    });

    it("its rows are MD3's one-line list item: 56 tall, 8 above and below with Paper's own 6", () => {
        const tree = render(<FaqAccordion items={QUESTIONS} testID="faq" />);
        expect(styleOf(hostOf(tree, 'faq-where'))).toMatchObject({ minHeight: 56, paddingVertical: 2 });
    });

    it("inside the page's frame, which has the margin: Paper's own space", () => {
        setWindow(1440);
        const tree = render(
            <LandingPage>
                <FaqAccordion items={QUESTIONS} testID="faq" />
            </LandingPage>
        );
        expect(styleOf(hostOf(tree, 'faq-where')).paddingLeft).toBeUndefined();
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
