import React from 'react';

import { List } from 'react-native-paper';
import { LOCATION_LIST_ITEM, LocationListItem } from '../LocationListItem/LocationListItem';
import { localized } from '../Localization/Localization';

const RecentLocations = ({
    title = localized('savedAddresses'),
    locations,
    limit,
    variant = LOCATION_LIST_ITEM.locationHistory,
    onPress,
}) => {
    if (!locations?.length) {
        return null;
    }

    const recentLocations = limit > 0 ? locations.slice(0, 2) : locations;

    return (
        // The title arrives translated and already plural ('Saved Addresses', 'Destination suggestions'): an English
        // suffix on it misspelled every language ('suggestionss', 'Direcciones Guardadass').
        <List.Section title={title}>
            {/* An address is a simple row: no dividers between them (MD3 limits dividers to uncontained or complex
                lists, m3.material.io/components/lists/guidelines). */}
            {recentLocations.map((location) => (
                <LocationListItem
                    key={location?.id}
                    title={location?.formattedAddress}
                    description={location.vicinity}
                    variant={variant}
                    iconColor={null}
                    onPress={() => onPress?.(location)}
                />
            ))}
        </List.Section>
    );
};

export default RecentLocations;
