// The providers' sign-in buttons: Google's is Paper's outlined button with Google's logo (owner, 2027-01-01); Apple's
// keeps its brand's colours, whatever the theme's (owner, 2026-12-22).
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
        ['Google', GoogleButton, 'continueGoogle', undefined, appTheme.colors.primary, 18, 14],
        [
            'Apple',
            AppleButton,
            'continueApple',
            { backgroundColor: '#FFFFFF', borderColor: '#000000' },
            '#000000',
            40,
            17,
        ],
    ])('%s: its colours, title and untinted logo', (_, ProviderButton, title, colors, text, logo, fontSize) => {
        const onPress = jest.fn();
        const tree = rendered(<ProviderButton onPress={onPress} />);

        const button = tree.root.findByType(Button);
        expect(button.props.mode).toBe('outlined');
        expect(styleOf(button)).toEqual(colors);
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

    it('Google: leaves every colour and measure to Paper’s button', () => {
        const tree = rendered(<GoogleButton onPress={() => {}} />);
        const { textColor, buttonColor, style, labelStyle } = tree.root.findByType(Button).props;
        expect({ textColor, buttonColor, style, labelStyle }).toEqual({});
        act(() => tree.unmount());
    });

    it('on its way, takes no other press and keeps its brand’s fill', () => {
        const tree = rendered(<AppleButton isLoading onPress={() => {}} />);
        const button = tree.root.findByType(Button);
        expect(button.props.disabled).toBe(true);
        expect(styleOf(button).backgroundColor).toBe('#FFFFFF');
        act(() => {
            tree.unmount();
            jest.runOnlyPendingTimers();
        });
    });
});
