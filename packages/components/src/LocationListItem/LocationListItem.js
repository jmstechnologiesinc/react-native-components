import React from 'react';

import { ActivityIndicator, List } from 'react-native-paper';
import ListItem from '../List/ListItem';
import { iconSlot } from '../ListRow/listSlots';
import { useInstantWait } from '../useInstantWait';
import { interpunct } from '@jmstechnologiesinc/commons';
import { MATERIAL_ICONS } from '@jmstechnologiesinc/commons';

export const LOCATION_LIST_ITEM = {
    fulfillmentAddress: 'fulfillmentAddress',
    pickupAddress: 'pickupAddress',
    currentLocation: 'currentLocation',
    locationHistory: 'locationHistory',
    destinationSuggestion: 'destinationSuggestion',
    hailLocation: 'hailLocation',
    mapMarkerCheckOutline: 'mapMarkerCheckOutline',
};

export const LOCATION_LIST_ITEM_MAPPING = {
    [LOCATION_LIST_ITEM.fulfillmentAddress]: 'home-map-marker',
    [LOCATION_LIST_ITEM.pickupAddress]: 'store-marker',
    [LOCATION_LIST_ITEM.currentLocation]: 'crosshairs-gps',
    [LOCATION_LIST_ITEM.locationHistory]: 'map-clock-outline',
    [LOCATION_LIST_ITEM.destinationSuggestion]: 'map-marker-star-outline',
    [LOCATION_LIST_ITEM.hailLocation]: 'hail',
    [LOCATION_LIST_ITEM.mapMarkerCheckOutline]: 'map-marker-outline',
};

export const interpunctLocationListItemDescription = ({ floorNumber, buildingName, note }) =>
    interpunct([floorNumber, buildingName, note]);

/**
 * An address row. `isLoading` is the row's action on its way: its wait is drawn in the pressed row's leading slot,
 * named `loadingLabel`, not over the screen (m3.material.io, Loading indicator › Placement; Progress indicators ›
 * Accessibility; owner, 2026-12-06), as the partner hub's pending row (Paper's small ActivityIndicator in a List.Item's
 * left slot). `disabled` keeps the row from being pressed again while a row's action is on its way. Its leading icon
 * takes the colour Paper's List.Item hands it, MD3's list leading icon (`list-item-leading-icon-color`,
 * on-surface-variant; owner, 2026-12-14): a row has no colour of its own to give it.
 */
export const LocationListItem = ({
    title,
    description,
    variant,
    titleNumberOfLines = 0,
    descriptionNumberOfLines = 1,
    isLoading = false,
    loadingLabel,
    disabled,
    onPress,
}) => {
    // The wait is drawn only past MD3's instant wait (m3.material.io, Loading indicator › Usage: «Instant (under 200ms)
    // No indicator»): until then the row keeps its leading icon, unpressable from the wait's first frame.
    const isPastInstant = useInstantWait(isLoading);
    let left = null;
    if (isPastInstant) {
        left = (props) => <ActivityIndicator style={props.style} accessibilityLabel={loadingLabel} />;
    } else if (variant) {
        left = iconSlot(LOCATION_LIST_ITEM_MAPPING[variant]);
    }

    return (
        <ListItem
            title={title}
            description={description}
            left={left}
            right={onPress ? (props) => <List.Icon {...props} icon={MATERIAL_ICONS.chevron} /> : null}
            titleNumberOfLines={titleNumberOfLines}
            descriptionNumberOfLines={descriptionNumberOfLines}
            disabled={disabled || isLoading}
            onPress={onPress}
        />
    );
};
