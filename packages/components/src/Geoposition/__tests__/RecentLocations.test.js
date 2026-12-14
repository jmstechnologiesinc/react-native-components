import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { ActivityIndicator, List, Provider } from 'react-native-paper';

import ListSection from '../../List/ListSection';
import { appTheme } from '../../Theme/appTheme';
import { INSTANT_WAIT_MS } from '../../useInstantWait';
import RecentLocations from '../RecentLocations';

const location = (id) => ({ id, formattedAddress: `${id} Main St`, vicinity: 'Boston' });

describe('RecentLocations', () => {
    // The title arrives translated and already plural: it was suffixed with an English 's' («suggestionss»).
    it('shows its title as given, whatever the number of locations', () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <RecentLocations
                        title="Destination suggestions"
                        locations={[location('1'), location('2'), location('3')]}
                    />
                </Provider>
            );
        });

        expect(tree.root.findByType(ListSection).props.title).toBe('Destination suggestions');
        // Drawn as the group's title, Paper's subheader.
        expect(tree.root.findByType(List.Subheader).props.children).toBe('Destination suggestions');
    });

    // MD3's list leading icon: the colour Paper's List.Item hands it, never one of the row's (owner, 2026-12-14).
    it('draws each address icon in the list icon colour', () => {
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <RecentLocations locations={[location('1')]} variant="locationHistory" />
                </Provider>
            );
        });
        const [icon] = tree.root.findAllByType(List.Icon);
        expect(icon.props.icon).toBe('map-clock-outline');
        expect(icon.props.color).toBe(appTheme.colors.onSurfaceVariant);
        act(() => tree.unmount());
    });

    // The pressed address's save waits in its own row (its leading slot), never over the screen.
    it('draws the pending address’s wait in its row and keeps every row unpressable meanwhile', () => {
        // The wait is drawn past MD3's instant wait.
        jest.useFakeTimers();
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={appTheme}>
                    <RecentLocations
                        locations={[location('1'), location('2')]}
                        pendingLocationId="2"
                        pendingLabel="Saving location"
                    />
                </Provider>
            );
        });
        act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS));

        const spinners = tree.root.findAllByType(ActivityIndicator);
        expect(spinners).toHaveLength(1);
        expect(spinners[0].props.accessibilityLabel).toBe('Saving location');
        expect(tree.root.findAllByType(List.Item).every((row) => row.props.disabled)).toBe(true);
        act(() => tree.unmount());
        jest.useRealTimers();
    });
});
