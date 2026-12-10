import React from 'react';

import ListSection from '../List/ListSection';
import { LOCATION_LIST_ITEM, LocationListItem } from '../LocationListItem/LocationListItem';
import { localized } from '../Localization/Localization';

// `pendingLocationId` is the pressed address whose action is on its way: its row draws the wait, named
// `pendingLabel`, and every row stays unpressable until it ends (LocationListItem `isLoading`; owner, 2026-12-06).
const RecentLocations = ({
    title = localized('savedAddresses'),
    locations,
    limit,
    variant = LOCATION_LIST_ITEM.locationHistory,
    pendingLocationId = null,
    pendingLabel,
    onPress,
}) => {
    if (!locations?.length) {
        return null;
    }

    const recentLocations = limit > 0 ? locations.slice(0, 2) : locations;

    return (
        // The title arrives translated and already plural ('Saved Addresses', 'Destination suggestions'): an English
        // suffix on it misspelled every language ('suggestionss', 'Direcciones Guardadass').
        <ListSection title={title}>
            {/* An address is a simple row: no dividers between them (MD3 limits dividers to uncontained or complex
                lists, m3.material.io/components/lists/guidelines). */}
            {recentLocations.map((location) => (
                <LocationListItem
                    key={location?.id}
                    title={location?.formattedAddress}
                    description={location.vicinity}
                    variant={variant}
                    iconColor={null}
                    isLoading={pendingLocationId !== null && location?.id === pendingLocationId}
                    loadingLabel={pendingLabel}
                    disabled={pendingLocationId !== null}
                    onPress={() => onPress?.(location)}
                />
            ))}
        </ListSection>
    );
};

export default RecentLocations;
