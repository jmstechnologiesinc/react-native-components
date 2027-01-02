// Form.EmailPassword places the host's line under the email (the app's profile says why a social sign-in's address
// cannot be changed there), inside the email's own section, as the business form places its helper texts.
jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));
// The section frame alone: the package's ScreenWrapper entry also loads the camera's native modules.
jest.mock('../../ScreenWrapper', () => ({ __esModule: true, default: { Section: 'ScreenWrapper.Section' } }));

import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Button, HelperText, Provider, TextInput } from 'react-native-paper';

import { localized } from '../../Localization/Localization';
import ScreenWrapper from '../../ScreenWrapper';
import { appTheme } from '../../Theme/appTheme';
import EmailPasswordFields from '../EmailPasswordFields';
import FormEmailPassword from '../FormEmailPassword';
import FormField, { FormFieldRefsContext } from '../FormField';

// Paper's HelperText animates its entrance: its timers run inside the test, as the inputs' own suite runs them.
jest.useFakeTimers();

const LINE = "This email comes from your Google account and can't be changed here.";

const linesOf = (node) => node.findAllByType(HelperText).map(({ props }) => props.children);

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
    const helperTexts = linesOf(section);
    const { disabled } = section.findByType(TextInput).props;
    act(() => {
        tree.unmount();
        jest.runOnlyPendingTimers();
    });
    return { helperTexts, disabled };
};

// As Form.PhoneNumberField is the phone's: the host places them in the group they belong to (the app's login details).
describe('Form.EmailPasswordFields', () => {
    it('are the form’s own fields and reset, with no section and no sign-in', () => {
        const fieldsOf = (element) => {
            let tree;
            act(() => {
                tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
            });
            const drawn = {
                fields: tree.root.findAllByType(FormField).map(({ props }) => props.field),
                buttons: tree.root.findAllByType(Button).map(({ props }) => props.children),
                sections: tree.root.findAllByType(ScreenWrapper.Section).length,
            };
            act(() => {
                tree.unmount();
                jest.runOnlyPendingTimers();
            });
            return drawn;
        };
        const drawn = {
            fields: ['email', 'password', 'passwordConfirm'],
            buttons: [localized('resetPassword')],
        };

        expect(fieldsOf(<EmailPasswordFields showResetPassword inputActionHandler={() => {}} />)).toEqual({
            ...drawn,
            sections: 0,
        });
        expect(fieldsOf(<FormEmailPassword showResetPassword inputActionHandler={() => {}} />)).toEqual({
            ...drawn,
            sections: 1,
        });
    });

    // Owner, 2027-01-02: the profile's e-mail is contact data and has its icon; the sign-in's and the sign-up's do not.
    it('draws the e-mail’s icon only for the host that asks for it, and on no other field', () => {
        const iconsOf = (props) => {
            let tree;
            act(() => {
                tree = renderer.create(
                    <Provider theme={appTheme}>
                        <EmailPasswordFields inputActionHandler={() => {}} {...props} />
                    </Provider>
                );
            });
            const icons = Object.fromEntries(
                tree.root
                    .findAllByType(FormField)
                    .map((node) => [
                        node.props.field,
                        node.findAllByType(TextInput.Icon).filter((icon) => icon.props['aria-hidden']),
                    ])
                    .filter(([, drawn]) => drawn.length > 0)
                    .map(([field, [icon]]) => [field, icon.props.icon])
            );
            act(() => {
                tree.unmount();
                jest.runOnlyPendingTimers();
            });
            return icons;
        };

        expect(iconsOf()).toEqual({});
        expect(iconsOf({ emailLeadingIcon: 'email-outline' })).toEqual({ email: 'email-outline' });
    });
});

describe('Form.EmailPassword', () => {
    it('shows no line under the email by default', () => {
        expect(emailSectionOf().helperTexts).toEqual([]);
    });

    it('shows the host’s line under the email, in its section', () => {
        const { helperTexts, disabled } = emailSectionOf({ isEmailDisabled: true, emailHelperText: LINE });

        expect(helperTexts).toEqual([LINE]);
        expect(disabled).toBe(true);
    });

    // C-25 as on the other forms (messaging program D3, 2026-12-11): each server field error under its own input,
    // that input in error; the others untouched.
    it('puts each server field error under its input', () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <FormEmailPassword
                        email="ada@example"
                        password="a"
                        passwordConfirm="b"
                        errors={[
                            { field: 'email', code: 'INVALID_FORMAT', message: 'Write a valid email.' },
                            { field: 'passwordConfirm', code: 'PASSWORDS_DO_NOT_MATCH', message: 'They differ.' },
                        ]}
                        inputActionHandler={() => {}}
                    />
                </Provider>
            );
        });
        const fields = tree.root.findAllByType(FormField);
        const errorOf = (field) => field.findAllByType(TextInput)[0].props.error === true;
        expect(fields.map(linesOf)).toEqual([['Write a valid email.'], [], ['They differ.']]);
        expect(fields.map(errorOf)).toEqual([true, false, true]);
        act(() => {
            tree.unmount();
            jest.runOnlyPendingTimers();
        });
    });

    // Messaging program C5: every field registers its input with the host's FormFieldRefsContext, in the form's order,
    // so the host can take the focus to the first field the server refused; unmounted, it leaves.
    it('registers its inputs, in order, with the host', () => {
        const fieldRefs = {};
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <FormFieldRefsContext.Provider value={fieldRefs}>
                        <FormEmailPassword inputActionHandler={() => {}} />
                    </FormFieldRefsContext.Provider>
                </Provider>
            );
        });
        expect(Object.keys(fieldRefs)).toEqual(['email', 'password', 'passwordConfirm']);
        expect(typeof fieldRefs.email.focus).toBe('function');
        act(() => {
            tree.unmount();
            jest.runOnlyPendingTimers();
        });
        expect(Object.keys(fieldRefs)).toEqual([]);
    });

    // Owner, 2026-12-31: the form's one filled button by its password, then the reset.
    it('the reset, a text button, stands after the sign-in, the filled one', () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <FormEmailPassword
                        loginTitle="logIn"
                        showConfirmPasswordInput={false}
                        showLoginButton
                        showResetPassword
                        inputActionHandler={() => {}}
                    />
                </Provider>
            );
        });
        expect(tree.root.findAllByType(Button).map(({ props }) => [props.children, props.mode])).toEqual([
            [localized('logIn'), 'contained'],
            [localized('resetPassword'), 'text'],
        ]);
        // As wide as the sign-in it stands under (owner, 2026-12-31).
        const [, reset] = tree.root.findAllByType(Button);
        expect(reset.props.style).toBeUndefined();
        act(() => {
            tree.unmount();
            jest.runOnlyPendingTimers();
        });
    });

    // The profile: no sign-in there, the reset stands under the password (owner, 2026-12-31).
    it('with no sign-in button, the reset stands at the start of the line', () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <FormEmailPassword
                        showConfirmPasswordInput={false}
                        showResetPassword
                        inputActionHandler={() => {}}
                    />
                </Provider>
            );
        });
        const reset = tree.root.findByType(Button);
        expect(StyleSheet.flatten(reset.props.style).alignSelf).toBe('flex-start');
        // In the password's own section: no section's space between the field and its action.
        const sections = tree.root.findAllByType(ScreenWrapper.Section);
        expect(sections).toHaveLength(1);
        expect(sections[0].findAllByType(Button)).toHaveLength(1);
        act(() => {
            tree.unmount();
            jest.runOnlyPendingTimers();
        });
    });

    // daxir-qa #112: WCAG 2.2 SC 4.1.2 (Name, Role, Value) and SC 1.3.5 (Identify Input Purpose), through Paper's own
    // `autoComplete` (owner 2026-12-15), and owner decision 2026-12-19 (the card counts as an error): the e-mail and
    // the passwords are named for a screen reader and tell the browser what they hold.
    it('#112: the e-mail and the passwords carry an accessible name and their autocomplete purpose', () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <FormEmailPassword inputActionHandler={() => {}} />
                </Provider>
            );
        });
        const inputs = tree.root
            .findAll((node) => node.type === 'TextInput')
            .map(({ props }) => ({
                name: props.accessibilityLabel ?? props['aria-label'] ?? null,
                autoComplete: props.autoComplete ?? null,
            }));
        act(() => {
            tree.unmount();
            jest.runOnlyPendingTimers();
        });

        expect(inputs).toEqual([
            { name: expect.any(String), autoComplete: 'email' },
            { name: expect.any(String), autoComplete: expect.stringMatching(/^(current|new)-password$/) },
            { name: expect.any(String), autoComplete: 'new-password' },
        ]);
    });

    // daxir-qa #112: a password asked once (the sign-in) is the account's own, `current-password`.
    it('#112: a password asked once is the current one', () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <FormEmailPassword showConfirmPasswordInput={false} inputActionHandler={() => {}} />
                </Provider>
            );
        });
        const autoCompletes = tree.root
            .findAll((node) => node.type === 'TextInput')
            .map(({ props }) => props.autoComplete);
        act(() => {
            tree.unmount();
            jest.runOnlyPendingTimers();
        });

        expect(autoCompletes).toEqual(['email', 'current-password']);
    });

    // daxir-qa #112 (with #143's rule): on the web the host's line under the e-mail describes the e-mail input.
    it('#112: the line under the e-mail describes its input on the web', () => {
        jest.replaceProperty(Platform, 'OS', 'web');
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <FormEmailPassword emailHelperText="Managed by Google" inputActionHandler={() => {}} />
                </Provider>
            );
        });
        const [input] = tree.root.findAll((node) => node.type === 'TextInput');
        const describedBy = input.props['aria-describedby'];
        const helperId = tree.root.findAllByType(HelperText)[0].props.nativeID;
        act(() => {
            tree.unmount();
            jest.runOnlyPendingTimers();
        });
        jest.restoreAllMocks();

        expect(describedBy).toEqual(expect.any(String));
        expect(describedBy).toBe(helperId);
    });
});
