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
import { TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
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
});
