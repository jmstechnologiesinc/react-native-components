import React from 'react';
import { Image, Linking, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { IconButton, Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import SiteFooter from '../SiteFooter';

// What a site's footer tells a browser and assistive technology (jest renders the native tree): its landmark, its
// named navigation, each section's title as a heading over a list of links, every link Material's 48 dp target with its
// name, the languages in the bottom row, and a link with only an address opened with Linking on a phone.

const { spacing, fonts } = appTheme;
const TARGET = spacing.x12;

const SECTIONS = [
    {
        key: 'legal',
        title: 'Legal',
        links: [
            { key: 'privacy', label: 'Privacy Policy', href: '/privacy', onPress: jest.fn() },
            { key: 'terms', label: 'Terms of Service', href: '/terms', onPress: jest.fn() },
        ],
    },
    {
        key: 'social',
        title: 'Follow us',
        links: [{ key: 'instagram', icon: 'instagram', label: 'Daxir on Instagram', href: 'https://instagram.com' }],
    },
    {
        key: 'apps',
        title: 'Get the app',
        links: [
            {
                key: 'appStore',
                label: 'Download on the App Store',
                href: 'https://apps.apple.com',
                image: { source: { uri: 'badge' }, aspectRatio: 3 },
            },
        ],
    },
];

const LANGUAGES = [{ key: 'es', label: 'Español', lang: 'es', onPress: jest.fn() }];

const mounted = [];

const render = (props) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <SiteFooter sections={SECTIONS} navigationLabel="Footer" testID="footer" {...props} />
            </Provider>
        );
    });
    mounted.push(tree);
    return tree;
};

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
    });
});

const isHost = (node) => typeof node.type === 'string';
const textOf = (node) => node.children.map((child) => (typeof child === 'string' ? child : textOf(child))).join('');
const hosts = (tree, predicate) => tree.root.findAll((node) => isHost(node) && predicate(node.props));
const linkNamed = (tree, name) =>
    hosts(tree, (props) => props.accessibilityRole === 'link').find(
        (node) => node.props.accessibilityLabel === name || textOf(node) === name
    );
const style = (node) => StyleSheet.flatten(node.props.style);
// The element that takes a link's press (a Pressable's handler is on the component, not on its host view).
// It returns nothing: Linking's promise would make `act` an async one.
const press = (tree, name) => {
    const [pressable] = tree.root.findAll(
        (node) =>
            typeof node.props.onPress === 'function' &&
            node.props.accessibilityRole === 'link' &&
            (node.props.accessibilityLabel === name || textOf(node) === name)
    );
    act(() => {
        pressable.props.onPress();
    });
};

describe('SiteFooter', () => {
    it('is the contentinfo landmark with a named navigation', () => {
        const tree = render({});
        expect(hosts(tree, (props) => props.role === 'contentinfo')).toHaveLength(1);
        expect(hosts(tree, (props) => props.role === 'navigation')[0].props['aria-label']).toBe('Footer');
    });

    it('titles each section with a heading over a list of its links', () => {
        const tree = render({});
        expect(hosts(tree, (props) => props.accessibilityRole === 'header').map(textOf)).toEqual([
            'Legal',
            'Follow us',
            'Get the app',
        ]);
        expect(hosts(tree, (props) => props.role === 'list')).toHaveLength(3);
        expect(hosts(tree, (props) => props.role === 'listitem')).toHaveLength(4);
    });

    it('makes every text and badge link at least the 48 dp target, named', () => {
        const tree = render({});
        const text = style(linkNamed(tree, 'Privacy Policy'));
        expect(text.paddingVertical * 2 + fonts.titleMedium.lineHeight).toBeCloseTo(TARGET);
        expect(text.textDecorationLine).toBe('underline');

        expect(style(linkNamed(tree, 'Download on the App Store')).minHeight).toBe(TARGET);
        expect(tree.root.findByType(Image).props.accessible).toBe(false);
    });

    // Google Play's two files, measured: each keeps its own space around its badge (owner, 2026-12-22: the Spanish
    // badge was drawn 31 dp tall beside the App Store's 40).
    it.each([
        ['English', { top: 41 / 250, left: 41 / 250, height: 168 / 250 }],
        ['Spanish', { top: 29 / 250, left: 0, height: 192 / 250 }],
    ])('draws Google Play’s %s badge as tall as the others, in line with the title', (_, artwork) => {
        const PLAY = {
            key: 'play',
            label: 'Get it on Google Play',
            href: 'https://play.google.com',
            image: { source: { uri: 'play' }, aspectRatio: 646 / 250, artwork },
        };
        const tree = render({ sections: [{ key: 'apps', title: 'Get the app', links: [SECTIONS[2].links[0], PLAY] }] });
        const clearSpace = spacing.x10 / 4;

        const [appStore, play] = tree.root.findAllByType(Image).map(style);
        expect(appStore.height).toBe(spacing.x10);
        expect(play.height * artwork.height).toBeCloseTo(spacing.x10);
        expect(play.width / play.height).toBeCloseTo(646 / 250);
        const link = style(linkNamed(tree, 'Get it on Google Play'));
        expect(link.marginLeft + play.height * artwork.left).toBeCloseTo(0);
        expect(link.marginTop + play.height * artwork.top).toBeCloseTo(clearSpace);
        expect(style(linkNamed(tree, 'Download on the App Store')).marginTop).toBe(clearSpace);
    });

    it("makes each profile Paper's icon button, the link itself, its icon in line with the title", () => {
        const tree = render({});
        const button = tree.root.findByType(IconButton);
        expect(button.props.accessibilityRole).toBe('link');
        expect(style(button).margin).toBe(0);
        // The row is set back by the space Paper keeps around the icon (its spacing.x2 padding).
        const profiles = hosts(tree, (props) => props.role === 'list').find(
            (node) => node.findAllByType(IconButton).length > 0
        );
        expect(style(profiles).marginLeft).toBe(-spacing.x2);
        const named = hosts(tree, (props) => props.accessibilityLabel === 'Daxir on Instagram');
        expect(named.map((node) => node.props.accessibilityRole)).toEqual(['link']);
        // Paper's own reach beyond its 40 dp container, on a phone.
        expect(named[0].props.hitSlop).toBeDefined();
        expect(hosts(tree, (props) => props.accessibilityRole === 'button')).toHaveLength(0);
    });

    it('opens a link that has only an address with Linking on a phone, and keeps a given onPress', () => {
        const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
        const tree = render({});
        press(tree, 'Daxir on Instagram');
        expect(openURL).toHaveBeenCalledWith('https://instagram.com');

        press(tree, 'Privacy Policy');
        expect(SECTIONS[0].links[0].onPress).toHaveBeenCalled();
        expect(openURL).toHaveBeenCalledTimes(1);
        openURL.mockRestore();
    });

    it("takes a link to a place in the host's app (`to`) from the host's LinkComponent, any other from itself", () => {
        const navigate = jest.fn();
        // A host's router link: the address and the press from the link's target, as React Navigation's useLinkProps.
        const HostLink = ({ link, children }) =>
            children({ href: `/app/${link.to}`, role: 'link', onPress: () => navigate(link.to) });
        const tree = render({
            LinkComponent: HostLink,
            sections: [
                {
                    key: 'legal',
                    title: 'Legal',
                    links: [{ key: 'privacy', label: 'Privacy Policy', to: 'privacy' }],
                },
                SECTIONS[1],
            ],
            languageLinks: [{ key: 'es', label: 'Español', lang: 'es', to: 'home-es' }],
            languageLabel: 'Language',
        });

        expect(linkNamed(tree, 'Privacy Policy').props.href).toBe('/app/privacy');
        press(tree, 'Privacy Policy');
        expect(navigate).toHaveBeenCalledWith('privacy');
        const spanish = linkNamed(tree, 'Español');
        expect(spanish.props.href).toBe('/app/home-es');
        expect(spanish.props.lang).toBe('es');
        expect(linkNamed(tree, 'Daxir on Instagram').props.href).toBe('https://instagram.com');
    });

    it('puts the copyright (body small) and the languages (a named list) in the bottom row, only when given', () => {
        const without = render({});
        expect(hosts(without, (props) => props['aria-label'] === 'Language')).toHaveLength(0);

        const tree = render({ languageLinks: LANGUAGES, languageLabel: 'Language', copyright: '© 2026 Daxir.' });
        const languages = hosts(tree, (props) => props['aria-label'] === 'Language')[0];
        expect(languages.props.role).toBe('list');
        expect(textOf(languages)).toBe('Español');
        const copyright = hosts(tree, (props) => props.children === '© 2026 Daxir.')[0];
        expect(style(copyright).fontSize).toBe(fonts.bodySmall.fontSize);
        expect(style(copyright).color).toBe(appTheme.colors.onSurfaceVariant);
    });

    it('spreads the bottom row on a wider window: the copyright at the start, the languages at the end', () => {
        const tree = render({ languageLinks: LANGUAGES, languageLabel: 'Language', copyright: '© 2026 Daxir.' });
        const [row] = hosts(tree, (props) => StyleSheet.flatten(props.style)?.justifyContent === 'space-between');
        expect(style(row).flexDirection).toBe('row');
        expect(textOf(row).startsWith('© 2026 Daxir.')).toBe(true);
        expect(textOf(row).endsWith('Español')).toBe(true);
    });
});
