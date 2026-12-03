import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { List, Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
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

        expect(tree.root.findByType(List.Section).props.title).toBe('Destination suggestions');
    });
});
