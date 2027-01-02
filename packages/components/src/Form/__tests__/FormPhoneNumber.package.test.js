// Form.PhoneNumber with the published phone input itself (@jmstechnologiesinc/react-native-phone-input 2.0.0), not a
// stand-in: what the form is told follows what the package does on screen.
jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
    // The package reads the device's locales.
    getLocales: jest.fn(() => [{ languageCode: 'en', languageTag: 'en', isRTL: false }]),
}));
// The country list is a sheet; here it records the choice it is handed, through the same ref the form uses.
jest.mock('../CountryPicker', () => {
    const React = require('react');
    const Picker = React.forwardRef((props, ref) => {
        React.useImperativeHandle(ref, () => ({ show: () => {}, hide: () => {} }));
        return React.createElement('CountryPicker', props);
    });
    return { __esModule: true, default: Picker };
});
// The section frame alone: the package's ScreenWrapper entry also loads the camera's native modules.
jest.mock('../../ScreenWrapper', () => ({ __esModule: true, default: { Section: 'ScreenWrapper.Section' } }));

import React from 'react';
import { Platform, TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Button, HelperText, TextInput as PaperTextInput, Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import { FormFieldRefsContext } from '../FormField';
import FormPhoneNumber from '../FormPhoneNumber';

jest.useFakeTimers();

describe('Form.PhoneNumber with the package', () => {
    // daxir-qa #167: the field's helper text says the code goes «to this phone number» (phoneVerificationCodeAgreement):
    // the number the form holds is the one on screen. Choosing another country empties what the package shows, so the
    // form must be told, or the code goes to the number no longer there.
    it('#167: choosing another country tells the form the number is empty', () => {
        const onChangeText = jest.fn();
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <FormPhoneNumber value="" showSubmitButton={false} onChangeText={onChangeText} />
                </Provider>
            );
        });

        act(() => tree.root.findByType(TextInput).props.onChangeText('5555550100'));
        expect(onChangeText.mock.calls.at(-1)[0]).toBe('+15555550100');

        act(() => tree.root.findByType('CountryPicker').props.onSelect({ iso2: 'do' }));

        expect(onChangeText.mock.calls.at(-1)[0]).toBe('');
        act(() => tree.unmount());
    });

    // The host takes the focus to the first refused field by what registers here (FormFieldRefsContext); the package's
    // own `focus` takes it to the number (owner, 2027-01-01).
    it('registers the number with its host, which can take the focus to it', () => {
        const fieldRefs = {};
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <FormFieldRefsContext.Provider value={fieldRefs}>
                        <FormPhoneNumber value="" showSubmitButton={false} onChangeText={() => {}} />
                    </FormFieldRefsContext.Provider>
                </Provider>
            );
        });
        const input = jest.spyOn(fieldRefs.phoneNumber.inputPhone, 'focus').mockImplementation(() => {});
        fieldRefs.phoneNumber.focus();
        expect(input).toHaveBeenCalledTimes(1);
        act(() => tree.unmount());
        expect(fieldRefs).toEqual({});
    });

    // MD3, Text fields › Error; WCAG technique ARIA21: the field itself is in error, not only the line under it.
    it('marks the field in error with the server’s error, and ties their text to it on the web', () => {
        jest.replaceProperty(Platform, 'OS', 'web');
        const mountedWith = (errors) => {
            let tree;
            act(() => {
                tree = renderer.create(
                    <Provider theme={appTheme}>
                        <FormPhoneNumber value="" showSubmitButton={false} onChangeText={() => {}} errors={errors} />
                    </Provider>
                );
            });
            const found = {
                error: Boolean(tree.root.findByType(PaperTextInput).props.error),
                invalid: tree.root.findByType(TextInput).props['aria-invalid'],
                describedBy: tree.root.findByType(TextInput).props['aria-describedby'],
                lineId: tree.root.findByType(HelperText).props.nativeID,
            };
            act(() => tree.unmount());
            return found;
        };
        const fine = mountedWith([{ field: 'email', message: 'Not found' }]);
        const refused = mountedWith([{ field: 'phoneNumber', message: 'Already in use' }]);
        jest.restoreAllMocks();

        expect(fine).toMatchObject({ error: false, invalid: undefined });
        expect(refused).toMatchObject({ error: true, invalid: true });
        for (const { describedBy, lineId } of [fine, refused]) {
            expect(lineId).toBeTruthy();
            expect(describedBy).toBe(lineId);
        }
    });

    // MD3, Icon buttons › Accessibility: the label names the action (owner, 2027-01-02).
    it('names the flag button by what it does', () => {
        setI18nConfig();
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <FormPhoneNumber value="" showSubmitButton={false} onChangeText={() => {}} />
                </Provider>
            );
        });
        expect(tree.root.findByType(PaperTextInput.Icon).props.accessibilityLabel).toBe('Change country');
        act(() => tree.unmount());
    });

    // The server compares the form's number with the one Firebase Auth verified, which is E.164: a national prefix
    // left in it («+1» + «1617…») was refused as another number (PHONE_VERIFICATION_MISMATCH).
    describe('E.164', () => {
        const mount = (props) => {
            let tree;
            act(() => {
                tree = renderer.create(
                    <Provider theme={appTheme}>
                        <FormPhoneNumber value="" {...props} />
                    </Provider>
                );
            });
            return tree;
        };
        const type = (tree, text) => act(() => tree.root.findByType(TextInput).props.onChangeText(text));

        it.each([
            ['with no prefix', 'us', '6175550101', '+16175550101'],
            ['formatted', 'us', '(617) 555-0101', '+16175550101'],
            ['with the national prefix', 'us', '16175550101', '+16175550101'],
            ['whole, as pasted', 'us', '+1 617 555 0101', '+16175550101'],
            ['with the national prefix, in another +1 country', 'do', '1 809 234 5678', '+18092345678'],
            ['in a country with no national prefix', 'pa', '6123-4567', '+50761234567'],
            // Not in the field's list, but a whole number pasted brings its own country.
            ['whole, its leading zero part of it', 'us', '+39 02 1234 5678', '+390212345678'],
        ])('hands the form a number typed %s in E.164', (_case, iso2, typed, expected) => {
            const onChangeText = jest.fn();
            const tree = mount({ showSubmitButton: false, onChangeText });
            act(() => tree.root.findByType('CountryPicker').props.onSelect({ iso2 }));

            type(tree, typed);

            expect(onChangeText.mock.calls.at(-1)[0]).toBe(expected);
            act(() => tree.unmount());
        });

        it('leaves a number still being typed as it is, on screen and in the form', () => {
            const onChangeText = jest.fn();
            const tree = mount({ showSubmitButton: false, onChangeText });

            type(tree, '1617');

            expect(onChangeText.mock.calls.at(-1)[0]).toBe('+11617');
            expect(tree.root.findByType(TextInput).props.value).toBe('1617');
            act(() => tree.unmount());
        });

        it('signs in with the number in E.164, and the field keeps what was typed', () => {
            const onPhoneNumberLoginPress = jest.fn();
            const tree = mount({ onPhoneNumberLoginPress });
            type(tree, '16175550101');

            act(() => tree.root.findByType(Button).props.onPress());

            expect(onPhoneNumberLoginPress).toHaveBeenCalledWith('+16175550101');
            expect(tree.root.findByType(TextInput).props.value).toBe('16175550101');
            act(() => tree.unmount());
        });
    });
});
