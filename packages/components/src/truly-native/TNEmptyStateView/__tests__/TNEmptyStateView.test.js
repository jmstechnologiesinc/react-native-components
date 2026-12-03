import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Button, HelperText, Provider } from 'react-native-paper';

import { appTheme } from '../../../Theme/appTheme';
import TNEmptyStateView from '../TNEmptyStateView';

// Paper animates on timers; fake ones, and unmounting after each test, keep them from firing after teardown.
jest.useFakeTimers();

const mounted = [];
const view = (config) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <TNEmptyStateView
                    emptyStateConfig={{ title: 'Background check', description: 'Nothing is due.', ...config }}
                />
            </Provider>
        );
    });
    mounted.push(tree);
    return tree;
};

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
        jest.runOnlyPendingTimers();
    });
});

describe('TNEmptyStateView', () => {
    it('disables its action while one is on its way', () => {
        const tree = view({ buttonName: 'Start', onPress: jest.fn(), buttonDisabled: true });
        expect(tree.root.findByType(Button).props.disabled).toBe(true);
    });

    it("says what the action met as Paper's error helper text, announced at once", () => {
        const helper = view({ buttonName: 'Start', error: 'Not allowed now' }).root.findByType(HelperText);
        expect(helper.props).toMatchObject({ type: 'error', visible: true, role: 'alert' });
        expect(helper.props.children).toBe('Not allowed now');
    });

    it('draws no error without one, and no action without a name', () => {
        const tree = view({});
        expect(tree.root.findAllByType(HelperText)).toHaveLength(0);
        expect(tree.root.findAllByType(Button)).toHaveLength(0);
    });
});
