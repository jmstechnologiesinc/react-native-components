import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Button, HelperText, Icon, Provider, Text } from 'react-native-paper';

import { appTheme } from '../../../Theme/appTheme';
import TNEmptyStateView from '../TNEmptyStateView';

// Paper animates on timers; fake ones, and unmounting after each test, keep them from firing after teardown.
jest.useFakeTimers();

const mounted = [];
const view = (config, props) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <TNEmptyStateView
                    {...props}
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
    // With an icon, at MD3's largest icon optical size (48 dp), in onSurfaceVariant, above the title and description
    // (owner, 2026-12-05), hidden from assistive technology: the title names the page.
    it("draws its icon, at MD3's largest icon size, above its title and description", () => {
        const tree = view({}, { icon: 'cog-outline' });
        const holder = tree.root.find((node) => node.props.testID === 'empty-state-icon');
        expect(holder.props).toMatchObject({
            'aria-hidden': true,
            importantForAccessibility: 'no-hide-descendants',
            style: { marginBottom: appTheme.spacing.x4 },
        });
        expect(tree.root.findByType(Icon).props).toMatchObject({
            source: 'cog-outline',
            size: 48,
            color: appTheme.colors.onSurfaceVariant,
        });
        expect(tree.root.findAllByType(Text).map((node) => node.props.children)).toEqual([
            'Background check',
            'Nothing is due.',
        ]);
    });

    it('draws its title and description without an icon', () => {
        const tree = view({});
        expect(tree.root.findAllByType(Icon)).toHaveLength(0);
        expect(tree.root.findAllByType(Text).map((node) => node.props.children)).toEqual([
            'Background check',
            'Nothing is due.',
        ]);
    });

    it('draws its action as an outlined button, as every empty state does (owner, 2026-12-14)', () => {
        const tree = view({ buttonName: 'Start shopping', onPress: jest.fn() });
        expect(tree.root.findByType(Button).props.mode).toBe('outlined');
    });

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
