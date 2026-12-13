jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { ActivityIndicator, Button, Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import { INSTANT_WAIT_MS } from '../../truly-native/TNActivityIndicator/TNActivityIndicator';
import { EmptyState, ErrorState, LoadingState, LoadMoreFooter } from '../States';

jest.useFakeTimers();

const mounted = [];

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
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

beforeAll(() => setI18nConfig());

// The HOST node of a testID: what a screen reader reads.
const hostOf = (tree, testID) =>
    tree.root.findAll((node) => typeof node.type === 'string' && node.props.testID === testID)[0];

const textOf = (tree) => JSON.stringify(tree.toJSON());

describe('the pane states', () => {
    it('EmptyState shows its title and description and offers its next action', () => {
        const onAction = jest.fn();
        const tree = render(
            <EmptyState title="Nothing waiting" description="All caught up" actionLabel="Refresh" onAction={onAction} />
        );
        const json = textOf(tree);
        expect(json).toContain('Nothing waiting');
        expect(json).toContain('All caught up');
        const button = tree.root.findByType(Button);
        expect(button.props.mode).toBe('outlined');
        act(() => button.props.onPress());
        expect(onAction).toHaveBeenCalledTimes(1);
    });

    // Messaging program C7 (owner 2026-12-11): an action on its way blocks its button at once and draws its wait past
    // the instant wait; what it met is said under it, announced.
    it('EmptyState waits in its button while busy, and says the action’s error under it', () => {
        const tree = render(
            <EmptyState title="Check" actionLabel="Start" onAction={jest.fn()} busy error="Could not start" />
        );
        const button = tree.root.findByType(Button);
        expect(button.props.disabled).toBe(true);
        expect(button.props.loading).toBe(false);
        act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS));
        expect(tree.root.findByType(Button).props.loading).toBe(true);
        expect(textOf(tree)).toContain('Could not start');
        expect(tree.root.findAll((node) => node.props.role === 'alert').length).toBeGreaterThan(0);
    });

    it('EmptyState draws no button without an action', () => {
        const tree = render(<EmptyState title="Nothing" actionLabel="Go" />);
        expect(tree.root.findAllByType(Button)).toHaveLength(0);
    });

    it('LoadingState is a labelled, busy progressbar («Loading» by default)', () => {
        const loading = hostOf(render(<LoadingState />), 'loading-state');
        expect(loading.props.role).toBe('progressbar');
        expect(loading.props['aria-busy']).toBe(true);
        expect(loading.props['aria-label']).toBe('Loading');
        expect(hostOf(render(<LoadingState label="Cargando" />), 'loading-state').props['aria-label']).toBe('Cargando');
    });

    // MD3: no indicator under 200 ms; past it, Paper's spinner, hidden from assistive technology so the wait has one
    // progressbar (owner, 2026-12-05).
    it('LoadingState draws its spinner only past the instant wait, as its only progressbar', () => {
        const tree = render(<LoadingState label="Loading orders" />);
        expect(tree.root.findAllByType(ActivityIndicator)).toHaveLength(0);
        act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS - 1));
        expect(tree.root.findAllByType(ActivityIndicator)).toHaveLength(0);
        act(() => jest.advanceTimersByTime(1));
        const spinner = tree.root.findByType(ActivityIndicator);
        expect(spinner.parent.props).toMatchObject({
            'aria-hidden': true,
            importantForAccessibility: 'no-hide-descendants',
        });
        const progressbars = tree.root.findAll(
            (node) => typeof node.type === 'string' && node.props.role === 'progressbar'
        );
        expect(progressbars).toHaveLength(1);
        expect(progressbars[0].props['aria-label']).toBe('Loading orders');
    });

    it('ErrorState is an alert with a default title and retries with the host’s label', () => {
        const onRetry = jest.fn();
        const tree = render(<ErrorState onRetry={onRetry} />);
        expect(hostOf(tree, 'error-state').props.role).toBe('alert');
        expect(textOf(tree)).toContain('Something went wrong');
        expect(textOf(tree)).toContain('Retry');
        act(() => tree.root.findByType(Button).props.onPress());
        expect(onRetry).toHaveBeenCalledTimes(1);

        const custom = render(<ErrorState title="Offline" onRetry={onRetry} retryLabel="Reintentar" />);
        expect(textOf(custom)).toContain('Offline');
        expect(textOf(custom)).toContain('Reintentar');
        expect(render(<ErrorState />).root.findAllByType(Button)).toHaveLength(0);
    });

    // Messaging program C7: one footer for every paged list.
    it('LoadMoreFooter: the spinner past the instant wait, or the failure announced beside a Retry', () => {
        const loading = render(<LoadMoreFooter loadingMore testID="t" />);
        expect(hostOf(loading, 't-loading-more')).toBeTruthy();
        expect(loading.root.findAllByType(ActivityIndicator)).toHaveLength(0);
        act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS));
        expect(loading.root.findAllByType(ActivityIndicator)).toHaveLength(1);

        const onRetry = jest.fn();
        const failed = render(<LoadMoreFooter failed onRetry={onRetry} failedLabel="Couldn't load more" testID="t" />);
        expect(hostOf(failed, 't-load-more-failed')).toBeTruthy();
        expect(textOf(failed)).toContain("Couldn't load more");
        expect(
            failed.root.findAll((node) => typeof node.type === 'string' && node.props.role === 'alert')
        ).toHaveLength(1);
        act(() => failed.root.findByType(Button).props.onPress());
        expect(onRetry).toHaveBeenCalledTimes(1);

        // Nothing loading and nothing failed: no footer at all.
        expect(
            render(<LoadMoreFooter testID="t" />).root.findAll(
                (node) => typeof node.type === 'string' && /^t-/.test(node.props.testID ?? '')
            )
        ).toHaveLength(0);
    });
});
