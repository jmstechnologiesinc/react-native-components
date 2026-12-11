// Form.EmailPassword places the host's line under the email (the app's profile says why a social sign-in's address
// cannot be changed there), inside the email's own section, as the business form places its helper texts.
jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));
// The section frame alone: the package's ScreenWrapper entry also loads the camera's native modules.
jest.mock('../../ScreenWrapper', () => ({ __esModule: true, default: { Section: 'ScreenWrapper.Section' } }));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Button, HelperText, Provider, TextInput } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import FormEmailPassword from '../FormEmailPassword';

// Paper's HelperText animates its entrance: its timers run inside the test, as the inputs' own suite runs them.
jest.useFakeTimers();

const LINE = "This email comes from your Google account and can't be changed here.";

const emailSectionOf = (props) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <FormEmailPassword
                    email="ada@example.com"
                    showPasswordInput={false}
                    showConfirmPasswordInput={false}
                    inputActionHandler={() => {}}
                    {...props}
                />
            </Provider>
        );
    });
    const [section] = tree.root.findAllByType('ScreenWrapper.Section');
    const helperTexts = section.findAllByType(HelperText).map((helperText) => helperText.props.children);
    const { disabled } = section.findByType(TextInput).props;
    act(() => {
        tree.unmount();
        jest.runOnlyPendingTimers();
    });
    return { helperTexts, disabled };
};

describe('Form.EmailPassword', () => {
    it('shows no line under the email by default', () => {
        expect(emailSectionOf().helperTexts).toEqual([]);
    });

    it('shows the host’s line under the email, in its section', () => {
        const { helperTexts, disabled } = emailSectionOf({ isEmailDisabled: true, emailHelperText: LINE });

        expect(helperTexts).toEqual([LINE]);
        expect(disabled).toBe(true);
    });

    // The partner doors' pages are after sign-ups (owner, 2026-12-11): the host moves the filled button, every other
    // form keeps it on the sign-in.
    it.each([
        [undefined, ['contained', 'outlined']],
        [true, ['outlined', 'contained']],
    ])('its sign-in and sign-up buttons, the sign-up emphasized %s: %p', (isSignupEmphasized, modes) => {
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <FormEmailPassword
                        loginTitle="logIn"
                        signUpTitle="createAccount"
                        showPasswordInput={false}
                        showConfirmPasswordInput={false}
                        showLoginButton
                        showSignupButton
                        isSignupEmphasized={isSignupEmphasized}
                        inputActionHandler={() => {}}
                    />
                </Provider>
            );
        });
        expect(tree.root.findAllByType(Button).map((button) => button.props.mode)).toEqual(modes);
        act(() => {
            tree.unmount();
            jest.runOnlyPendingTimers();
        });
    });
});
