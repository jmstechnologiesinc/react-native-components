import React, { useEffect, useEffectEvent, useRef, useState } from 'react';

import MapboxGLWrapper from '../MapboxGLWrapper';
import { localized } from '../Localization/Localization';
import { appTheme } from '../Theme/appTheme';

import { listenToDriverPosition } from './listenToDriverPosition';
import { useSmoothDriverLocation } from './useSmoothDriverLocation';

/**
 * The order's live map: the destination, the driver's position on its way and the route between them.
 *
 * Where the position comes from:
 * - `driverPosition`, the host's live read of `listenToDriverPosition` (CustomerApp's `useLive`: `{ status, data,
 *   error, isStalled, refetch }`). The host owns the read, so it draws its connecting / live / failed state and its
 *   Retry (`refetch`) like every other live read (react.dev, «Sharing State Between Components»: the state lives in
 *   the component that needs it); the map draws `driverPosition.data`.
 * - without it, the map opens the same read itself (`orderId`, `getToken`, `getSubscriptionToken`; see
 *   `listenToDriverPosition`), as before, with no state to show.
 *
 * `onError(error, { source })` receives every failure (the connection, the subscription, the history seed, the
 * route), for the host's error log.
 */
const OrderMapboxGLMonitoring = ({ orderId, destination, getToken, getSubscriptionToken, driverPosition, onError }) => {
    const routeMonitoringRef = useRef(null);
    const ownsRead = driverPosition === undefined;

    // Raw target from Centrifugo (updates ~every 4s). The animator glides the
    // rendered position between targets so the marker never teleports.
    const [ownTarget, setOwnTarget] = useState();
    const driverTarget = ownsRead ? ownTarget : driverPosition.data;
    const driverLocation = useSmoothDriverLocation(driverTarget);

    // The host's callbacks are read when called, never reacted to: the callers pass a new `getSubscriptionToken`
    // and `onError` on every render, which must not reconnect (react.dev, «Separating Events from Effects»).
    const reportError = useEffectEvent((error, context) => onError?.(error, context));
    // centrifuge-js calls both with its context (`{ channel }` for a subscription); it is passed on.
    const connectionToken = useEffectEvent((ctx) => getToken(ctx));
    const subscriptionToken = useEffectEvent((ctx) => getSubscriptionToken(ctx));
    const hasConnectionToken = Boolean(getToken);
    const hasSubscriptionToken = Boolean(getSubscriptionToken);

    useEffect(() => {
        if (!ownsRead || !orderId) return undefined;
        const listen = listenToDriverPosition({
            orderId,
            getToken: hasConnectionToken ? (ctx) => connectionToken(ctx) : undefined,
            getSubscriptionToken: hasSubscriptionToken ? (ctx) => subscriptionToken(ctx) : undefined,
            report: (error, context) => reportError(error, context),
        });
        // A read that ends is already reported; without a host's read the map has no failed state to draw.
        return listen(setOwnTarget, () => {});
    }, [ownsRead, orderId, hasConnectionToken, hasSubscriptionToken]);

    // Uber/DoorDash-style waiting state: the map shows real context (the
    // destination pin) from the first frame, no spinner. DriverRouteMonitoring
    // stays mounted the whole time so ONE camera instance frames the
    // destination alone and then grows its bounds to include the driver on the
    // first fix -- a declarative prop update. (Swapping in a separate
    // waiting-state camera and remounting on the first fix loses the Mapbox
    // camera hand-off and left the driver off-screen until follow mode kicked
    // in.) Until that first fix the destination tooltip reads "locating
    // driver" instead of the address; the history seed makes that window
    // near-instant when the server allows history reads.
    return (
        <MapboxGLWrapper
            style={{ height: 300 }}
            // The route monitor's overview->follow phases are event-driven; the
            // MapView lives here, so its lifecycle feeds the monitor through
            // its handle (events through the handle, state flows down).
            onMapIdle={() => routeMonitoringRef.current?.onMapIdle()}
            onCameraChanged={(state) => routeMonitoringRef.current?.onCameraChanged(state)}
        >
            <MapboxGLWrapper.DriverRouteMonitoring
                ref={routeMonitoringRef}
                originLocation={driverLocation}
                dropoffLocation={{
                    ...destination,
                    formattedAddress: driverLocation ? destination.formattedAddress : localized('trip.locatingDriver'),
                }}
                onError={onError}
            />
            {/* A pan hands the camera to the user and blocks auto-follow;
                this recentre is the deliberate way back to tracking. */}
            <MapboxGLWrapper.ResetToInitialPositionIcon
                altitude={appTheme.spacing.x2}
                onPress={() => routeMonitoringRef.current?.resetCamera()}
            />
        </MapboxGLWrapper>
    );
};

export default OrderMapboxGLMonitoring;
