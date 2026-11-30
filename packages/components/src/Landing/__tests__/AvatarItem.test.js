import React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { MD3LightTheme, Provider } from '@jmstechnologiesinc/react-native-paper';

import { tokenScale } from '../../Layout';
import Body from '../../Layout/Body';
import AvatarItem from '../AvatarItem';
import { MEDIA_ASPECT_RATIO } from '../landingLayout';
import { sectionPhotoHeight } from '../SectionPhoto';
import SectionPhotoAvatar from '../SectionPhotoAvatar';

// AvatarItem draws its avatar at the size it is given (Paper's default without one); SectionPhotoAvatar gives it two thirds
// of a section photograph's height for the width the page's Body gives (one geometry: Layout's panes and SectionPhoto's
// frame). Geometry on a theme
// that renders dp 1:1 (Paper scales its tokens under jest).

const IDENTITY = {
    ...MD3LightTheme,
    roundness: 4,
    spacing: Object.fromEntries(Array.from({ length: 20 }, (_, index) => [`x${index + 1}`, 4 * (index + 1)])),
};
const INITIAL_WINDOW = Dimensions.get('window');
const PICTURE = { source: { uri: 'picture' } };

const setWindow = (width) =>
    act(() => {
        Dimensions.set({ window: { ...INITIAL_WINDOW, width, height: 1000 } });
    });

const mounted = [];

const render = (element, theme = MD3LightTheme) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={theme}>{element}</Provider>);
    });
    mounted.push(tree);
    return tree;
};

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
    });
    act(() => {
        Dimensions.set({ window: INITIAL_WINDOW });
    });
});

const hostOf = (tree, testID) =>
    tree.root.findAll((node) => typeof node.type === 'string' && node.props.testID === testID)[0];

const avatarWidth = (tree) => StyleSheet.flatten(hostOf(tree, 'avatar').props.style).width;

describe('sectionPhotoHeight', () => {
    it('is a 16:9 frame across the whole pane (the body owns the margin)', () => {
        expect(sectionPhotoHeight(464)).toBeCloseTo(464 / MEDIA_ASPECT_RATIO);
    });
});

describe('AvatarItem', () => {
    it.each([
        ['an icon', { icon: 'store' }],
        ['a picture', { image: PICTURE }],
    ])('draws %s at the size given', (_, avatar) => {
        const tree = render(<AvatarItem {...avatar} size={120} title="Title" testID="avatar" />);
        expect(avatarWidth(tree)).toBe(120);
    });

    it.each([
        ['an icon', { icon: 'store' }],
        ['a picture', { image: PICTURE }],
    ])("draws %s at Paper's default size (64 dp, in the theme's scale) without one", (_, avatar) => {
        const tree = render(<AvatarItem {...avatar} title="Title" testID="avatar" />);
        expect(avatarWidth(tree)).toBeCloseTo(64 * tokenScale(MD3LightTheme));
    });
});

describe('SectionPhotoAvatar', () => {
    const section = () => (
        <Body width="contained">
            <SectionPhotoAvatar photo={PICTURE} title="Payments" text="Clear receipts." />
        </Body>
    );
    const avatarSize = (tree) => tree.root.findByType(AvatarItem).props.size;

    // Two thirds of a section photograph's height (owner, 2026-11-30).
    it('side by side: two thirds as tall as a photograph in the trailing half, from the first frame', () => {
        // A 1000 window: the body's 952 less the 24 spacer, halved.
        setWindow(1000);
        expect(avatarSize(render(section(), IDENTITY))).toBeCloseTo((sectionPhotoHeight(464) * 2) / 3);
    });

    it('stacked: two thirds as tall as a photograph across the section', () => {
        // A 500 window: the body's 468 (16 margins).
        setWindow(500);
        expect(avatarSize(render(section(), IDENTITY))).toBeCloseTo((sectionPhotoHeight(468) * 2) / 3);
    });
});
