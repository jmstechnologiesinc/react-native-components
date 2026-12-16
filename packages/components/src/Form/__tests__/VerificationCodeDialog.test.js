jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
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

// Paper's ProgressBar: the innermost component carrying the indicator's testID and `visible` (LinearProgress hands both
// down; its own `visible` is whether the wait is on, the bar's whether it is drawn).
const barOf = (tree) =>
    tree.root.findAll((node) => node.props.testID === 'verification-code-progress' && 'visible' in node.props).pop();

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

    it("says why the code was refused with the form's own error line, which exists only while there is one", () => {
        const { tree, update } = render();
        expect(nodeOf(tree, 'error.code')).toBeUndefined();
        update({ error: 'That code is not right' });
        expect(nodeOf(tree, 'error.code').props.children).toBe('That code is not right');
        expect(nodeOf(tree, 'verification-code-field', 'error').props.error).toBe(true);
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
            expect(barOf(tree).props.visible).toBe(false);
            past(INSTANT_WAIT_MS);
            expect(barOf(tree).props.visible).toBe(true);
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
        expect(barOf(tree).props.visible).toBe(true);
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
