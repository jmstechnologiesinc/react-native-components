import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Button, FAB, Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import { INSTANT_WAIT_MS } from '../../useInstantWait';
import ActionGroupButtons from '../ActionGroupButtons';

// Paper animates on timers; fake ones, and unmounting after each test, keep them from firing after teardown.
jest.useFakeTimers();

const mounted = [];
const render = (props) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <ActionGroupButtons {...props} />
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

// MD3: a wait has one indicator, in the button whose action is on its way; the group is disabled meanwhile
// (owner, 2026-12-05).
describe('ActionGroupButtons', () => {
    const buttons = [{ title: 'Decline' }, { title: 'Accept', isLoading: true }];

    it('draws the indicator only in the button whose action is on its way, and disables the group', () => {
        const tree = render({ buttons, isLoading: true });
        act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS));
        const [decline, accept] = tree.root.findAllByType(Button);
        expect(decline.props).toMatchObject({ loading: undefined, disabled: true });
        expect(accept.props).toMatchObject({ loading: true, disabled: true });
    });

    it('does the same for floating action buttons', () => {
        const tree = render({ buttons, isLoading: true, variant: 'fab' });
        act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS));
        const [decline, accept] = tree.root.findAllByType(FAB);
        expect(decline.props).toMatchObject({ loading: undefined, disabled: true });
        expect(accept.props).toMatchObject({ loading: true, disabled: true });
    });

    it('leaves the buttons enabled when nothing is on its way', () => {
        const [decline, accept] = render({ buttons: [{ title: 'Decline' }, { title: 'Accept' }] }).root.findAllByType(
            Button
        );
        expect(decline.props.disabled).toBeFalsy();
        expect(accept.props.disabled).toBeFalsy();
    });
});
