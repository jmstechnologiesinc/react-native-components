// Form.PhoneNumber asks for a number by default; `readOnly` shows the one it is given (the app's step-up sends its
// code to the account's own phone): no typing, and the flag opens no country list.
jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));
// The input is a stand-in; its countries' data is the package's own (the module its `PhoneNumber` export is).
jest.mock('@jmstechnologiesinc/react-native-phone-input', () => ({
    PhoneInput: 'PhoneInput',
    PhoneNumber: jest.requireActual('@jmstechnologiesinc/react-native-phone-input/dist/PhoneNumber').default,
}));
jest.mock('../CountryPicker', () => 'CountryPicker');
// The section frame alone: the package's ScreenWrapper entry also loads the camera's native modules.
jest.mock('../../ScreenWrapper', () => ({ __esModule: true, default: { Section: 'ScreenWrapper.Section' } }));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { HelperText, Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import FormPhoneNumber from '../FormPhoneNumber';

const phoneInputOf = (props) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <FormPhoneNumber value="+15555550100" showSubmitButton={false} onChangeText={() => {}} {...props} />
            </Provider>
        );
    });
    const { props: phoneInput } = tree.root.findByType('PhoneInput');
    act(() => tree.unmount());
    return phoneInput;
};

describe('Form.PhoneNumber', () => {
    it('asks for the number by default: it can be typed and its country chosen', () => {
        const phoneInput = phoneInputOf();

        expect(phoneInput.disabled).toBe(false);
        expect(typeof phoneInput.onPressFlag).toBe('function');
    });

    it('only shows the number when read-only', () => {
        const phoneInput = phoneInputOf({ readOnly: true });

        expect(phoneInput.disabled).toBe(true);
        expect(phoneInput.onPressFlag).toBeUndefined();
        expect(phoneInput.initialValue).toBe('+15555550100');
    });

    it("keeps the code agreement as the input's helper text, in the number's own section", () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <FormPhoneNumber value="+15555550100" onChangeText={() => {}} />
                </Provider>
            );
        });
        const [numberSection] = tree.root.findAllByType('ScreenWrapper.Section');
        const texts = numberSection.findAll((node) => typeof node.props.children === 'string');
        // The catalogue is not loaded under jest: localized() gives the key.
        expect(texts.map((node) => node.props.children)).toContain('phoneVerificationCodeAgreement');
        act(() => tree.unmount());
    });

    // C-25; MD3, Text fields › Guidelines › Error text: the error takes the helper text's place.
    it("puts the server's error on the number in place of the agreement", () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <FormPhoneNumber
                        value="+15555550100"
                        errors={[{ field: 'phoneNumber', message: 'Already in use' }]}
                        onChangeText={() => {}}
                    />
                </Provider>
            );
        });
        const lines = tree.root.findAllByType(HelperText).map(({ props }) => props.children);
        act(() => tree.unmount());
        expect(lines).toEqual(['Already in use']);
    });

    // daxir-qa #426: the input reports its dial code alone ('+1') once the number is erased (`dialCode + number`). A
    // dial code alone is no E.164 number, so the form is told the field is empty, or an erased field reads as an edit
    // (owner rule 2026-12-19: a field back to how it opened is not a change).
    it('#426: an erased number reaches the form as empty, not as its dial code', () => {
        const onChangeText = jest.fn();
        const phoneInput = phoneInputOf({ value: '', onChangeText });

        act(() => phoneInput.onChangePhoneNumber('+1', 'us'));
        expect(onChangeText.mock.calls.at(-1)[0]).toBe('');

        act(() => phoneInput.onChangePhoneNumber('+507', 'pa'));
        expect(onChangeText.mock.calls.at(-1)[0]).toBe('');
    });

    it('#426: a typed number reaches the form whole', () => {
        const onChangeText = jest.fn();
        const phoneInput = phoneInputOf({ value: '', onChangeText });

        act(() => phoneInput.onChangePhoneNumber('+15555550100', 'us'));

        expect(onChangeText.mock.calls.at(-1)[0]).toBe('+15555550100');
    });
});
