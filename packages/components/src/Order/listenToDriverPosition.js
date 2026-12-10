import Config from 'react-native-config';

import { pubnubEtaChannelName } from '@jmstechnologiesinc/commons';

import { Centrifuge } from 'centrifuge';

const positionOf = (data) => ({
    latitude: data.latitude,
    longitude: data.longitude,
    heading: data.heading,
    formattedAddress: data.formattedEta,
});

// A terminal centrifuge-js state as an Error the host can record and show: `disconnected` and `unsubscribed` carry
// `{ code, reason }` (centrifuge-js 5, `disconnectedCodes` / `unsubscribedCodes`).
const endedError = (ctx) => {
    const error = new Error(ctx?.reason);
    error.code = ctx?.code;
    return error;
};

/**
 * The driver's live position for an order, from Centrifugo's `eta.<orderId>` channel, as a listener:
 * `(onNext, onError) => unsubscribe`, the shape of a Firestore `onSnapshot` and of a host's live read (CustomerApp's
 * `useLive`, whose `{ status, data, error, isStalled, refetch }` the host then draws and passes to
 * `Order.MapboxGLMonitoring` as `driverPosition`).
 *
 * - `onNext(position)`: first the channel history's last fix once subscribed, or `null` when it has none (the read is
 *   live; the map says it is locating the driver), then each fix `{ latitude, longitude, heading, formattedAddress }`.
 * - `onError(error)`: the read ended for good. In centrifuge-js `disconnected` and `unsubscribed` are terminal states
 *   (a definitive token denial, a permission refusal); a dropped transport is `connecting` / `subscribing` again and
 *   reconnects by itself, so it is no failure of the read.
 * - `report(error, context)`: every failure, for the host's error log, including the ones the SDK retries by itself
 *   and the history seed's (`context.source`: `centrifugo.client`, `centrifugo.subscription`, `centrifugo.history`).
 *
 * `getToken` is an async () => string the host app must provide. fleet-management runs Centrifugo with
 * client.insecure=false, so a tokenless connection is rejected. The token is minted by the Firebase callable
 * `realtime-centrifugoConnectionToken`; the SDK also calls getToken again to refresh before expiry. This module stays
 * firebase-agnostic -- the app wires the actual call (see CustomerApp usage).
 *
 * `getSubscriptionToken` is an async () => string minting the PER-CHANNEL subscription token
 * (`realtime-centrifugoSubscriptionToken`): the server runs allow_subscribe_for_client=false, so the eta.<orderId>
 * subscribe is rejected (103 permission denied) without one. The SDK re-calls it on token expiry and after reconnect;
 * throwing centrifuge's UnauthorizedError from it (the app helper does this on a definitive denial) permanently
 * unsubscribes instead of retrying forever.
 */
export const listenToDriverPosition =
    ({ orderId, getToken, getSubscriptionToken, report }) =>
    (onNext, onError) => {
        // Events from this listener's own teardown (unsubscribe, disconnect) are no failure.
        let closed = false;
        // A live fix is always fresher than the history seed, which must never overwrite it.
        let hasFix = false;
        let hasAnswered = false;

        // Scheme comes from env so environments can differ: production/dev use
        // wss:// through the GKE Ingress front-door (rt.<env-domain>, port 443,
        // managed TLS cert); bare local stacks keep the ws:// default.
        const scheme = Config.FLEET_MANAGEMENT_CENTRIFUGO_SCHEME || 'ws';
        const client = new Centrifuge(
            `${scheme}://${Config.FLEET_MANAGEMENT_CENTRIFUGO_HOST}:${Config.FLEET_MANAGEMENT_CENTRIFUGO_PORT}/connection/websocket`,
            getToken ? { getToken } : undefined
        );

        const end = (error, source) => {
            if (closed) return;
            report?.(error, { source });
            onError(error);
        };

        client
            .on('disconnected', (ctx) => end(endedError(ctx), 'centrifugo.client'))
            .on('error', (ctx) => {
                if (!closed) report?.(ctx.error, { source: 'centrifugo.client', type: ctx.type });
            });

        let subscription = null;

        if (client.getSubscription(pubnubEtaChannelName(orderId)) === null) {
            // delta: 'fossil' -- fleet-management enables fossil delta
            // compression on eta.* channels, so successive near-identical GPS
            // updates arrive as diffs (~10x less bandwidth). The SDK falls back
            // to full payloads automatically if the server hasn't got it on.
            //
            // HARD DEPENDENCY: centrifuge-js decodes deltas in its JSON codec
            // via `new TextEncoder()` / `new TextDecoder()` (applyDeltaIfNeeded),
            // and React Native does NOT define those globals. Every host app
            // MUST import a polyfill before this listener starts -- CustomerApp
            // does it on the first line of index.js (`fast-text-encoding`).
            // Without it the subscription connects and then delivers NOTHING:
            // the publication handler throws, while the channel still shows a
            // subscriber and the server reports no publish errors. If the driver
            // marker ever stops moving on a healthy connection, check that
            // polyfill first.
            subscription = client.newSubscription(pubnubEtaChannelName(orderId), {
                delta: 'fossil',
                ...(getSubscriptionToken ? { getToken: getSubscriptionToken } : {}),
            });

            subscription
                .on('publication', (ctx) => {
                    if (closed) return;
                    hasFix = true;
                    hasAnswered = true;
                    onNext(positionOf(ctx.data));
                })
                .on('subscribed', () => {
                    if (closed) return;
                    // The read's first answer is the history's: the last-known fix, or `null` when there is none (or
                    // it cannot be read). Answering `null` before it would blank a position a host still shows, as
                    // when it opens this read again over its last data.
                    const answerNoFix = () => {
                        if (closed || hasAnswered) return;
                        hasAnswered = true;
                        onNext(null);
                    };
                    // Seed from channel history so the marker appears with the
                    // driver's last-known position immediately, instead of
                    // waiting up to one publish interval (~4s) for the next
                    // live fix. Requires history_size/history_ttl on the eta.*
                    // namespace AND history permission for the subscriber
                    // (allow_history_for_subscriber or a token capability) in
                    // fleet-management's Centrifugo config; without them the
                    // call rejects (reported) and the map waits for the live fix.
                    subscription
                        .history({ limit: 1, reverse: true })
                        .then((res) => {
                            const last = res.publications?.[0];
                            // A live publication can race ahead of this reply
                            // (and 'subscribed' re-fires on reconnect); live is
                            // always fresher, so never overwrite it with history.
                            if (closed || hasFix) return;
                            if (!last) {
                                answerNoFix();
                                return;
                            }
                            hasFix = true;
                            hasAnswered = true;
                            onNext(positionOf(last.data));
                        })
                        .catch((error) => {
                            if (closed) return;
                            report?.(error, { source: 'centrifugo.history' });
                            answerNoFix();
                        });
                })
                .on('unsubscribed', (ctx) => end(endedError(ctx), 'centrifugo.subscription'))
                .on('error', (ctx) => {
                    if (!closed) report?.(ctx.error, { source: 'centrifugo.subscription', type: ctx.type });
                })
                .subscribe();

            client.connect();
        }

        return () => {
            closed = true;
            subscription?.unsubscribe();
            subscription?.removeAllListeners();
            // Tear the connection down with the read. Without this the
            // WebSocket outlives the order view (battery + a zombie server
            // connection), and revisiting the screen stacks a second client.
            client.removeAllListeners();
            client.disconnect();
        };
    };
