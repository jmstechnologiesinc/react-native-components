// Form.EmailOrPhoneSwitcher's parts in FirebaseUI's order (owner, 2026-12-22): the form, the way to the sign-up, «or»,
// the host's providers and the other form, in both of its views.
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
import OrDivider from '../OrDivider';

// The host's providers' buttons.
const Providers = 'Providers';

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

// What the page reads from top to bottom: each form, button (its words and emphasis), «or» and the host's providers.
const partsOf = (tree) =>
    tree.root
        .findAll(({ type }) => [Button, OrDivider, 'FormPhoneNumber', 'FormEmailPassword', 'Providers'].includes(type))
        .map(({ type, props }) => {
            if (type === Button) return [props.children, props.mode];
            return type === OrDivider ? 'or' : type;
        });

describe('Form.EmailOrPhoneSwitcher', () => {
    it.each([
        [LOGIN_OPTIONS.PHONE, 'FormPhoneNumber', 'continueEmail'],
        [LOGIN_OPTIONS.EMAIL, 'FormEmailPassword', 'continuePhoneNumber'],
    ])('the %s view: its form, the sign-up, «or», the providers, the other form', (option, form, other) => {
        const onSignupPress = jest.fn();
        const tree = rendered({ onSignupPress, initialLoginOption: option, children: <Providers /> });

        expect(partsOf(tree)).toEqual([
            form,
            [localized('createAccount'), 'text'],
            'or',
            'Providers',
            [localized(other), 'outlined'],
        ]);

        act(() => tree.root.findAllByType(Button)[0].props.onPress());
        expect(onSignupPress).toHaveBeenCalledTimes(1);
        act(() => tree.unmount());
    });

    // The host's gap falls between its children, so each group reaches it as one (owner, 2027-01-01).
    it.each([
        ['every way in', { children: <Providers /> }, 2],
        ['no other way in', { isSwitcherEnable: false }, 1],
    ])('with %s, its groups reach the host as one child each', (_, props, groups) => {
        const tree = rendered(props);

        expect(tree.root.findByType(EmailOrPhoneSwitcher).children).toHaveLength(groups);
        act(() => tree.unmount());
    });

    // m3.material.io: Buttons › Specs (40 dp) and Accessibility designing › Target sizes (48 dp).
    it.each([
        ['the way to the sign-up', 0, 0],
        ['the other form’s button, its outline included,', 1, 1],
    ])('%s is 40 dp tall and pressed in 48', (_, index, outline) => {
        const tree = rendered();

        const { contentStyle, hitSlop } = tree.root.findAllByType(Button)[index].props;
        const height = contentStyle.height + 2 * outline;
        expect(height).toBe(40);
        expect(hitSlop.top + height + hitSlop.bottom).toBe(48);
        act(() => tree.unmount());
    });

    it('with no other way in, no «or»', () => {
        const tree = rendered({ isSwitcherEnable: false });

        expect(partsOf(tree)).toEqual(['FormPhoneNumber', [localized('createAccount'), 'text']]);
        act(() => tree.unmount());
    });
});
