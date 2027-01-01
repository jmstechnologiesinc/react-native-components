// The providers' sign-in buttons keep their brand's colours and logo, whatever the theme's (owner, 2026-12-22).
jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Image, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Button, Provider, Text } from 'react-native-paper';

import { localized } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import { AppleButton, GoogleButton } from '../ProviderButtons';

jest.useFakeTimers();

const rendered = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    return tree;
};

const styleOf = (node) => StyleSheet.flatten(node.props.style);

describe('the providers’ sign-in buttons', () => {
    it.each([
        ['Google', GoogleButton, 'continueGoogle', '#747775', '#1F1F1F', 20, 14],
        ['Apple', AppleButton, 'continueApple', '#000000', '#000000', 40, 17],
    ])('%s: its fill, stroke, title and untinted logo', (_, ProviderButton, title, stroke, text, logo, fontSize) => {
        const onPress = jest.fn();
        const tree = rendered(<ProviderButton onPress={onPress} />);

        const button = tree.root.findByType(Button);
        expect(button.props.mode).toBe('outlined');
        expect(styleOf(button)).toEqual({ backgroundColor: '#FFFFFF', borderColor: stroke });
        // MD3's 40 dp, its 1 dp outline included (owner, 2027-01-01).
        expect(button.props.contentStyle.height + 2).toBe(40);
        const label = tree.root.findByType(Text);
        expect(label.props.children).toBe(localized(title));
        expect(styleOf(label)).toMatchObject({ color: text, fontSize });
        const image = styleOf(tree.root.findByType(Image));
        expect(image).toEqual({ width: logo, height: logo });

        act(() => button.props.onPress());
        expect(onPress).toHaveBeenCalledTimes(1);
        act(() => tree.unmount());
    });

    // Google's guidelines › Padding: 12 from the «G» to the title on iOS, the platform these tests run as.
    it('Google: its logo stands off its title as Google asks', () => {
        const tree = rendered(<GoogleButton onPress={() => {}} />);
        const { marginRight } = styleOf(tree.root.findByProps({ testID: 'button-icon-container' }));
        const { marginLeft } = styleOf(tree.root.findByType(Text));
        expect(marginLeft + marginRight).toBe(12);
        act(() => tree.unmount());
    });

    it('on its way, takes no other press and keeps its brand’s fill', () => {
        const tree = rendered(<GoogleButton isLoading onPress={() => {}} />);
        const button = tree.root.findByType(Button);
        expect(button.props.disabled).toBe(true);
        expect(styleOf(button).backgroundColor).toBe('#FFFFFF');
        act(() => {
            tree.unmount();
            jest.runOnlyPendingTimers();
        });
    });
});
