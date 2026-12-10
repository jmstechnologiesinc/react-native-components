import React from 'react';

import ListItem from '../List/ListItem';
import ListSection from '../List/ListSection';
import { localized } from '../Localization/Localization';
// import RNLocalize from 'react-native-localize';
import * as RNLocalize from 'react-native-localize';
import { translateUnit } from '@jmstechnologiesinc/commons';

const { languageCode: locale } = RNLocalize.getLocales()[0];

const OrderTripTelemetry = ({ trajectory }) => {
    if (!trajectory) return null;

    return (
        <>
            <ListSection title={localized('trip.originLocation')}>
                <ListItem
                    title={translateUnit(trajectory.formattedPickupDistance, locale)}
                    description={localized('trip.pickupDistance.description')} // "Distance from your current location to pickup point"
                />
                <ListItem
                    title={translateUnit(trajectory.formattedPickupDuration, locale)}
                    description={localized('trip.pickupDuration.description')} // "Estimated time to reach pickup location"
                />
            </ListSection>

            <ListSection title={localized('trip.dropoffLocation')}>
                <ListItem
                    title={translateUnit(trajectory.formattedDropoffDistance, locale)}
                    description={localized('trip.dropoffDistance.description')} // "Distance from pickup to delivery destination"
                />
                <ListItem
                    title={translateUnit(trajectory.formattedDropoffDuration, locale)}
                    description={localized('trip.dropoffDuration.description')} // "Estimated delivery time from pickup to destination"
                />
            </ListSection>

            <ListSection title={localized('trip.totalTrip')}>
                <ListItem
                    title={translateUnit(trajectory.formattedTotalDistance, locale)}
                    description={localized('trip.totalDistance.description')} // "Total distance including pickup and delivery"
                />
                <ListItem
                    title={translateUnit(trajectory.formattedTotalDuration, locale)}
                    description={localized('trip.totalDuration.description')} // "Total estimated trip time including pickup and delivery"
                />
            </ListSection>
        </>
    );
};

export default OrderTripTelemetry;
