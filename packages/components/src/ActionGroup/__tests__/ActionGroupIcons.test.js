import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { IconButton, Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import ActionGroupIcons from '../ActionGroupIcons';

// Paper animates on timers; fake ones, and unmounting after each test, keep them from firing after teardown.
jest.useFakeTimers();

const mounted = [];
const render = (props) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <ActionGroupIcons {...props} />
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

// A toggle says its state with Paper's `selected`, MD3's selected icon button (owner, 2026-12-14).
describe('ActionGroupIcons', () => {
    it("hands a toggle's state and name to Paper's icon button", () => {
        const tree = render({
            icons: [{ icon: 'fullscreen-exit', mode: 'contained-tonal', title: 'Full screen', selected: true }],
        });
        const button = tree.root.findByType(IconButton);
        expect(button.props.selected).toBe(true);
        expect(button.props.accessibilityLabel).toBe('Full screen');
    });

    it('leaves an icon that is no toggle unselected', () => {
        const tree = render({ icons: [{ icon: 'printer', title: 'Print' }] });
        expect(tree.root.findByType(IconButton).props.selected).toBeUndefined();
    });
});
