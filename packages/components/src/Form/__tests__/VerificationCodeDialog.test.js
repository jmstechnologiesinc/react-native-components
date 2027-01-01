jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Platform } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { INSTANT_WAIT_MS } from '../../useInstantWait';
import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import VerificationCodeDialog, { VERIFICATION_CODE_STATUS } from '../VerificationCodeDialog';

// Paper animates on timers: fake ones, and unmounting after each test, keep them from firing after teardown.
jest.useFakeTimers();

const mounted = [];

const render = (initial = {}) => {
    let props = { visible: true, onComplete: jest.fn(), onResend: jest.fn(), onDismiss: jest.fn(), ...initial };
    const build = () => (
        <Provider theme={appTheme}>
            <VerificationCodeDialog {...props} />
        </Provider>
    );
    let tree;
    act(() => {
        tree = renderer.create(build());
    });
    mounted.push(tree);
    return {
        tree,
        update: (next) => {
            props = { ...props, ...next };
            act(() => tree.update(build()));
        },
    };
};

beforeAll(() => setI18nConfig());

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
        jest.runOnlyPendingTimers();
    });
});

const nodeOf = (tree, testID, prop) =>
    tree.root.findAll((node) => node.props.testID === testID && (!prop || prop in node.props))[0];

// Paper's ProgressBar, which the dialog draws only past MD3's instant wait.
const barOf = (tree) => nodeOf(tree, 'verification-code-progress');

const type = (tree, text) =>
    act(() => nodeOf(tree, 'verification-code-field', 'onChangeText').props.onChangeText(text));

const past = (ms) => act(() => jest.advanceTimersByTime(ms));

describe('VerificationCodeDialog', () => {
    it('is the basic dialog with Cancel as its one action, and Resend a button in its body', () => {
        const { tree } = render();
        expect(nodeOf(tree, 'verification-code-cancel')).toBeDefined();
        expect(nodeOf(tree, 'verification-code-confirm')).toBeUndefined();
        expect(nodeOf(tree, 'verification-code-resend')).toBeDefined();
        expect(nodeOf(tree, 'verification-code-title')).toBeDefined();
    });

    it('hands the code over as soon as it has all its digits, once', () => {
        const onComplete = jest.fn();
        const { tree } = render({ onComplete });
        type(tree, '12345');
        expect(onComplete).not.toHaveBeenCalled();
        type(tree, '123456');
        type(tree, '123456');
        expect(onComplete).toHaveBeenCalledTimes(1);
        expect(onComplete).toHaveBeenCalledWith('123456');
    });

    it('keeps only digits, and no more than the code has', () => {
        const onComplete = jest.fn();
        const { tree } = render({ onComplete });
        type(tree, '12 34-56789');
        expect(onComplete).toHaveBeenCalledWith('123456');
    });

    it('takes the code again once its refusal gives the field back', () => {
        const onComplete = jest.fn();
        const { tree, update } = render({ onComplete });
        type(tree, '123456');
        update({ status: VERIFICATION_CODE_STATUS.checking });
        update({ status: VERIFICATION_CODE_STATUS.idle, error: 'wrong' });
        expect(nodeOf(tree, 'verification-code-field').props.value).toBe('');
        type(tree, '123456');
        expect(onComplete).toHaveBeenCalledTimes(2);
    });

    // daxir-qa #161: WCAG 2.2 SC 4.1.3 / 3.3.1 (owner decision 12-19: unmarked cards are
    // errors) — on the web the refusal is announced (a live region, `role="alert"`, as the
    // app's own HelperText does in Core/MapSelector/BottomActionSheetSelector.js) and tied
    // to the code input (`aria-describedby` = the error line's id).
    it('#161 announces the refusal and ties it to the code input on the web', () => {
        jest.replaceProperty(Platform, 'OS', 'web');
        const { tree } = render({ error: 'That code is not right' });
        const line = tree.root.findAll(
            (node) => node.props.testID === 'error.code' && node.props.children === 'That code is not right'
        )[0];
        expect(line.props.role ?? line.props.accessibilityRole).toBe('alert');
        // The input itself (the drawn host), not the FormField that wraps it and carries the same testID.
        const input = tree.root.findAll(
            (node) => typeof node.type === 'string' && node.props.testID === 'verification-code-field'
        )[0];
        expect(input.props['aria-describedby']).toEqual(expect.any(String));
        expect(input.props['aria-describedby']).toBe(line.props.nativeID ?? line.props.id);
        jest.restoreAllMocks();
    });

    // daxir-qa #175: WCAG 2.2 SC 2.4.3 (Focus Order) and the WAI-ARIA APG modal dialog pattern («when a dialog opens,
    // focus moves to an element inside the dialog»), owner decision 2026-12-19 (the card counts as an error): the
    // dialog asks for one thing, so the focus goes to the code input as it opens.
    it('#175: the code input takes the focus when the dialog opens', () => {
        const { tree } = render();
        expect(nodeOf(tree, 'verification-code-field', 'onChangeText').props.autoFocus).toBe(true);
    });

    it("says why the code was refused with the form's own error line, which exists only while there is one", () => {
        const { tree, update } = render();
        expect(nodeOf(tree, 'error.code')).toBeUndefined();
        update({ error: 'That code is not right' });
        expect(nodeOf(tree, 'error.code').props.children).toBe('That code is not right');
        expect(nodeOf(tree, 'verification-code-field', 'error').props.error).toBeTruthy();
    });

    describe('while the code is checked', () => {
        const checking = { status: VERIFICATION_CODE_STATUS.checking };

        it('locks the field and both actions from the first frame', () => {
            const { tree } = render(checking);
            expect(nodeOf(tree, 'verification-code-field').props.disabled).toBe(true);
            expect(nodeOf(tree, 'verification-code-cancel').props.disabled).toBe(true);
            expect(nodeOf(tree, 'verification-code-resend').props.disabled).toBe(true);
        });

        it('waits in a linear indicator where the field was, drawn only past the instant wait, not in the resend button', () => {
            const { tree } = render(checking);
            expect(barOf(tree)).toBeUndefined();
            past(INSTANT_WAIT_MS);
            expect(barOf(tree)).toBeDefined();
            expect(nodeOf(tree, 'verification-code-resend').props.loading).toBeFalsy();
        });
    });

    it('waits for a resent code in the resend button, the control that started it', () => {
        const { tree } = render({ status: VERIFICATION_CODE_STATUS.resending });
        past(INSTANT_WAIT_MS);
        expect(nodeOf(tree, 'verification-code-resend').props.loading).toBe(true);
        expect(barOf(tree)).toBeUndefined();
    });

    it('removes the field only once the indicator is drawn in its place, and gives it back with its digits', () => {
        const { tree, update } = render();
        type(tree, '12');
        update({ status: VERIFICATION_CODE_STATUS.checking });
        expect(nodeOf(tree, 'verification-code-field')).toBeDefined();
        past(INSTANT_WAIT_MS);
        expect(nodeOf(tree, 'verification-code-field')).toBeUndefined();
        expect(barOf(tree)).toBeDefined();
        update({ status: VERIFICATION_CODE_STATUS.idle });
        expect(nodeOf(tree, 'verification-code-field', 'value').props.value).toBe('12');
    });

    it('draws no indicator, and so keeps no room for one, while it waits for nothing', () => {
        const { tree } = render();
        expect(barOf(tree)).toBeUndefined();
    });

    it('holds the resend back when its host says so, and says what it waits for in its label', () => {
        const { tree } = render({ resendDisabled: true, resendLabel: 'Resend in 30 s' });
        expect(nodeOf(tree, 'verification-code-resend').props.disabled).toBe(true);
        expect(nodeOf(tree, 'verification-code-resend').props.children).toBe('Resend in 30 s');
    });

    it('keeps the face it had while it animates out', () => {
        const { tree, update } = render({ status: VERIFICATION_CODE_STATUS.checking });
        update({ visible: false, status: VERIFICATION_CODE_STATUS.idle });
        expect(nodeOf(tree, 'verification-code-cancel').props.disabled).toBe(true);
    });

    it('speaks its flow’s own words when the host has them, and names the field', () => {
        const { tree } = render({
            title: 'Confirm it is you',
            description: 'Sent to •••• 0100',
            codeLabel: '6-digit code',
        });
        expect(nodeOf(tree, 'verification-code-title').props.children).toBe('Confirm it is you');
        expect(nodeOf(tree, 'verification-code-field').props.accessibilityLabel).toBe('6-digit code');
    });

    it('tells its host to resend and to leave, and nothing else', () => {
        const onResend = jest.fn();
        const onDismiss = jest.fn();
        const { tree } = render({ onResend, onDismiss });
        act(() => nodeOf(tree, 'verification-code-resend', 'onPress').props.onPress());
        act(() => nodeOf(tree, 'verification-code-cancel', 'onPress').props.onPress());
        expect(onResend).toHaveBeenCalledTimes(1);
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });
});
