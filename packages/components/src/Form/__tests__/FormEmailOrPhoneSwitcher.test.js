// Form.EmailOrPhoneSwitcher offers the sign-up in both of its views (owner, 2026-12-22): it was only the e-mail's.
jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));
jest.mock('../FormPhoneNumber', () => 'FormPhoneNumber');
jest.mock('../FormEmailPassword', () => 'FormEmailPassword');
// The section frame alone: the package's ScreenWrapper entry also loads the camera's native modules.
jest.mock('../../ScreenWrapper', () => ({ __esModule: true, default: { Section: 'ScreenWrapper.Section' } }));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Button, Provider } from 'react-native-paper';

import { localized } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import EmailOrPhoneSwitcher, { LOGIN_OPTIONS } from '../FormEmailOrPhoneSwitcher';

const rendered = (props) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <EmailOrPhoneSwitcher signUpTitle="createAccount" {...props} />
            </Provider>
        );
    });
    return tree;
};

const buttonsOf = (tree) => tree.root.findAllByType(Button).map(({ props }) => [props.children, props.mode]);

describe('Form.EmailOrPhoneSwitcher', () => {
    it('the phone view offers the sign-up, outlined, over the switch to the e-mail', () => {
        const onSignupPress = jest.fn();
        const tree = rendered({ onSignupPress });

        expect(tree.root.findAllByType('FormPhoneNumber')).toHaveLength(1);
        expect(buttonsOf(tree)).toEqual([
            [localized('createAccount'), 'outlined'],
            [localized('continueEmail'), 'outlined'],
        ]);

        act(() => tree.root.findAllByType(Button)[0].props.onPress());
        expect(onSignupPress).toHaveBeenCalledTimes(1);
        act(() => tree.unmount());
    });

    it('the e-mail view keeps its own sign-up, and no second one', () => {
        const onSignupPress = jest.fn();
        const tree = rendered({ onSignupPress, initialLoginOption: LOGIN_OPTIONS.EMAIL });

        const form = tree.root.findByType('FormEmailPassword');
        expect(form.props).toMatchObject({ showSignupButton: true, signUpTitle: 'createAccount', onSignupPress });
        expect(buttonsOf(tree)).toEqual([[localized('continuePhoneNumber'), 'outlined']]);
        act(() => tree.unmount());
    });
});
