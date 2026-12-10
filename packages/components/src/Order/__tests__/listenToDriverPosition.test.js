// The driver's live position as a listener (Order/listenToDriverPosition.js): its first answer is the channel
// history's, so a read opened again over a position a host still shows never blanks it with `null` first.
import { listenToDriverPosition } from '../listenToDriverPosition';

jest.mock('react-native-config', () => ({}));
jest.mock('@jmstechnologiesinc/commons', () => ({ pubnubEtaChannelName: (id) => `eta.${id}` }));

let mockHistory;
let mockSubscription;
jest.mock('centrifuge', () => {
    const emitter = () => {
        const handlers = {};
        const self = {
            on: (event, handler) => {
                handlers[event] = handler;
                return self;
            },
            emit: (event, ctx) => handlers[event]?.(ctx),
            removeAllListeners: jest.fn(),
        };
        return self;
    };
    return {
        Centrifuge: jest.fn(() => {
            const client = emitter();
            client.getSubscription = () => null;
            client.newSubscription = () => {
                mockSubscription = emitter();
                mockSubscription.subscribe = jest.fn();
                mockSubscription.unsubscribe = jest.fn();
                mockSubscription.history = () => mockHistory;
                return mockSubscription;
            };
            client.connect = jest.fn();
            client.disconnect = jest.fn();
            return client;
        }),
    };
});

const FIX = { latitude: 18.47, longitude: -69.9, heading: 90, formattedEta: '5 min' };
const POSITION = { latitude: 18.47, longitude: -69.9, heading: 90, formattedAddress: '5 min' };
const flush = () => new Promise((resolve) => setImmediate(resolve));

const subscribe = () => {
    const onNext = jest.fn();
    const report = jest.fn();
    const unsubscribe = listenToDriverPosition({ orderId: 'ord-1', report })(onNext, jest.fn());
    return { onNext, report, unsubscribe };
};

describe('listenToDriverPosition', () => {
    test("answers first with the history's last fix, never null before it", async () => {
        mockHistory = Promise.resolve({ publications: [{ data: FIX }] });
        const { onNext } = subscribe();

        mockSubscription.emit('subscribed');
        await flush();

        expect(onNext.mock.calls).toEqual([[POSITION]]);
    });

    test('answers null when the history has no fix, or cannot be read (reported)', async () => {
        mockHistory = Promise.resolve({ publications: [] });
        const empty = subscribe();
        mockSubscription.emit('subscribed');
        await flush();
        expect(empty.onNext.mock.calls).toEqual([[null]]);

        const failure = new Error('103: permission denied');
        mockHistory = Promise.reject(failure);
        const refused = subscribe();
        mockSubscription.emit('subscribed');
        await flush();
        expect(refused.onNext.mock.calls).toEqual([[null]]);
        expect(refused.report).toHaveBeenCalledWith(failure, { source: 'centrifugo.history' });
    });

    test('a live fix ahead of the history wins, and a reconnect answers nothing new', async () => {
        mockHistory = Promise.resolve({ publications: [{ data: { ...FIX, latitude: 1 } }] });
        const { onNext } = subscribe();

        mockSubscription.emit('subscribed');
        mockSubscription.emit('publication', { data: FIX });
        await flush();
        mockSubscription.emit('subscribed');
        await flush();

        expect(onNext.mock.calls).toEqual([[POSITION]]);
    });
});
