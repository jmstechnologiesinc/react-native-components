jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React, { useEffect, useSyncExternalStore } from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider, Snackbar } from 'react-native-paper';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import { MessagesProvider, SNACKBAR_OBSTACLE, useMessages } from '../MessageCenter';
import MessageDialogHost from '../MessageDialogHost';
import SnackbarHost from '../SnackbarHost';
import { SNACKBAR_MAX_WIDTH, snackbarFrame } from '../snackbarFrame';

// Paper animates on timers; fake ones, and unmounting after each test, keep those animations from firing after the
// environment is torn down.
jest.useFakeTimers();

beforeAll(() => setI18nConfig('en'));

const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };
const mounted = [];

const render = (element, useScreenFocus) => {
    let tree;
    act(() => {
        tree = renderer.create(
            <Provider theme={appTheme}>
                <SafeAreaInsetsContext.Provider value={NO_INSETS}>
                    <MessagesProvider useScreenFocus={useScreenFocus}>
                        {element}
                        <SnackbarHost />
                        <MessageDialogHost />
                    </MessagesProvider>
                </SafeAreaInsetsContext.Provider>
            </Provider>
        );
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

// A screen's focus as the app's hook would tell it (the app reads React Navigation's), given to the provider.
const createFocus = (focused) => {
    const listeners = new Set();
    const focus = {
        focused,
        set: (next) => {
            focus.focused = next;
            listeners.forEach((listener) => listener());
        },
        useScreenFocus: () =>
            useSyncExternalStore(
                (listener) => {
                    listeners.add(listener);
                    return () => listeners.delete(listener);
                },
                () => focus.focused
            ),
    };
    return focus;
};

// A screen that shows what it is given once it mounts, and hands out its `useMessages`.
const Screen = ({ snackbars = [], dialog, onMessages }) => {
    const messages = useMessages();
    useEffect(() => {
        onMessages?.(messages);
        snackbars.forEach((snackbar) => messages.showSnackbar(snackbar));
        if (dialog) messages.showDialog(dialog);
        // Shown once, as a screen shows what happened.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return null;
};

// Paper's own Snackbar instances: what the host asked Paper to draw.
const snackbarsOf = (tree) => tree.root.findAllByType(Snackbar);
const textOf = (tree) => snackbarsOf(tree).map((node) => node.props.children);
const snackbarProps = (tree) => snackbarsOf(tree)[0].props;
const pressableOf = (tree, testID) =>
    tree.root.findAll((node) => node.props.testID === testID && typeof node.props.onPress === 'function')[0];

describe('snackbarFrame', () => {
    const window = { width: 1280, height: 800 };
    const margin = 8;

    it('keeps out of a rail on screen and centres the snackbar in the content, up to 600 dp', () => {
        const frame = snackbarFrame({
            window,
            obstacles: [{ kind: SNACKBAR_OBSTACLE.SIDE, x: 0, y: 0, width: 96, height: 800 }],
            insets: NO_INSETS,
            margin,
        });
        expect(frame.left).toBe(96);
        expect(frame.width).toBe(1280 - 96);
        expect(frame.snackbarWidth).toBe(SNACKBAR_MAX_WIDTH);
        expect(frame.bottom).toBe(0);
    });

    it('fills a phone but its margins', () => {
        const frame = snackbarFrame({ window: { width: 360, height: 800 }, obstacles: [], insets: NO_INSETS, margin });
        expect(frame.snackbarWidth).toBe(360 - 2 * margin);
    });

    it('is nudged above what sits at the bottom under it, and drops the bottom inset that already covers', () => {
        const frame = snackbarFrame({
            window: { width: 360, height: 800 },
            obstacles: [{ kind: SNACKBAR_OBSTACLE.BOTTOM, x: 0, y: 720, width: 360, height: 80 }],
            insets: { ...NO_INSETS, bottom: 24 },
            margin,
        });
        expect(frame.bottom).toBe(80);
        expect(frame.insets.bottom).toBe(0);
    });

    it('is not nudged by a footer beside it that it does not stand over', () => {
        const frame = snackbarFrame({
            window,
            obstacles: [{ kind: SNACKBAR_OBSTACLE.BOTTOM, x: 1000, y: 700, width: 280, height: 100 }],
            insets: NO_INSETS,
            margin,
        });
        // Centred at 600 dp, it spans 340–940 and the footer starts at 1000.
        expect(frame.bottom).toBe(0);
    });
});

describe('the message center', () => {
    it('shows one snackbar at a time, the next when the first leaves', () => {
        const tree = render(<Screen snackbars={[{ message: 'First' }, { message: 'Second' }]} />);
        expect(textOf(tree)).toEqual(['First']);
        act(() => snackbarProps(tree).onDismiss());
        expect(textOf(tree)).toEqual(['Second']);
    });

    it('keeps a snackbar with an action until it is acted on, with a close icon; one without leaves by itself', () => {
        const undo = jest.fn();
        const tree = render(
            <Screen snackbars={[{ message: 'Item removed', action: { label: 'Undo', onPress: undo } }]} />
        );
        expect(snackbarProps(tree).duration).toBe(Number.POSITIVE_INFINITY);
        expect(typeof snackbarProps(tree).onIconPress).toBe('function');

        const plain = render(<Screen snackbars={[{ message: 'Saved' }]} />);
        const plainProps = snackbarProps(plain);
        expect(plainProps.duration).toBe(7000);
        expect(plainProps.onIconPress).toBeUndefined();
    });

    it('replaces a queued snackbar of the same screen given the same key', () => {
        const tree = render(
            <Screen
                snackbars={[
                    { message: 'Old', key: 'refresh' },
                    { message: 'New', key: 'refresh' },
                ]}
            />
        );
        expect(textOf(tree)).toEqual(['New']);
        act(() => snackbarProps(tree).onDismiss());
        expect(snackbarsOf(tree)).toHaveLength(0);
    });

    // daxir-qa #100 (owner B22/D14): «You're offline» stays until the network returns, then leaves by the key it was
    // shown with; nothing else in the queue moves.
    const OFFLINE = { message: 'You are offline', key: 'offline', action: { label: 'Retry', onPress: () => {} } };

    it('#100: a snackbar shown with a key leaves when its screen withdraws that key', () => {
        let messages;
        const tree = render(<Screen snackbars={[OFFLINE]} onMessages={(given) => (messages = given)} />);
        expect(textOf(tree)).toEqual(['You are offline']);

        act(() => messages.withdrawSnackbar('offline'));

        expect(snackbarsOf(tree)).toHaveLength(0);
    });

    it('#100: withdrawing a key not shown, or no key, changes nothing', () => {
        let messages;
        const tree = render(<Screen snackbars={[OFFLINE]} onMessages={(given) => (messages = given)} />);

        act(() => messages.withdrawSnackbar('refresh'));
        act(() => messages.withdrawSnackbar(undefined));

        expect(textOf(tree)).toEqual(['You are offline']);
    });

    it('#100: withdrawing a key leaves the other snackbars, and the same key of another screen, as they are', () => {
        let messages;
        const tree = render(
            <>
                <Screen snackbars={[{ ...OFFLINE, message: 'Another screen' }]} />
                <Screen snackbars={[OFFLINE, { message: 'Saved' }]} onMessages={(given) => (messages = given)} />
            </>
        );
        expect(textOf(tree)).toEqual(['Another screen']);

        act(() => messages.withdrawSnackbar('offline'));
        expect(textOf(tree)).toEqual(['Another screen']);

        act(() => snackbarProps(tree).onDismiss());
        expect(textOf(tree)).toEqual(['Saved']);
    });

    it('shows a screen’s snackbar only while that screen is in front', () => {
        const focus = createFocus(false);
        const tree = render(<Screen snackbars={[{ message: 'Behind' }]} />, focus.useScreenFocus);
        expect(snackbarsOf(tree)).toHaveLength(0);
        act(() => focus.set(true));
        expect(textOf(tree)).toEqual(['Behind']);
    });

    // A screen that may close: its parent's state, flipped by `close()`.
    const ClosingScreen = ({ message, onClose }) => {
        const [open, setOpen] = React.useState(true);
        useEffect(() => onClose(() => setOpen(false)), [onClose]);
        return open ? <Screen snackbars={[{ message }]} /> : null;
    };

    it('keeps a snackbar asked for in front when its screen closes right after («Link sent», then back)', () => {
        let close;
        const tree = render(<ClosingScreen message="Link sent" onClose={(given) => (close = given)} />);
        act(() => close());
        expect(textOf(tree)).toEqual(['Link sent']);
    });

    it('drops a snackbar asked for behind when its screen closes before coming to the front', () => {
        let close;
        const focus = createFocus(false);
        const tree = render(
            <ClosingScreen message="Out of sight" onClose={(given) => (close = given)} />,
            focus.useScreenFocus
        );
        act(() => close());
        act(() => focus.set(true));
        expect(snackbarsOf(tree)).toHaveLength(0);
    });

    it('draws an acknowledgement with its one button, and a decision with the chosen option', () => {
        const confirm = jest.fn();
        const dismiss = jest.fn();
        const tree = render(
            <Screen
                dialog={{
                    title: 'Accept order?',
                    choices: [{ label: '15 min', value: 15 }],
                    confirm: { label: 'Accept', onPress: confirm },
                    dismiss: { label: 'Not now', onPress: dismiss },
                }}
            />
        );
        // No option is required unless the dialog says so: confirming with none chosen sends `null`.
        act(() => pressableOf(tree, 'message-dialog-confirm').props.onPress());
        expect(confirm).toHaveBeenCalledWith(null);

        const acknowledgement = render(<Screen dialog={{ description: 'Your email is verified.' }} />);
        expect(pressableOf(acknowledgement, 'message-dialog-confirm')).toBeUndefined();
        expect(pressableOf(acknowledgement, 'message-dialog-cancel')).toBeDefined();
    });

    it('shows the next dialog only once the one shown is answered', () => {
        let messages;
        const tree = render(<Screen onMessages={(given) => (messages = given)} />);
        act(() => {
            messages.showDialog({ title: 'First', confirm: { label: 'OK first' } });
            messages.showDialog({ title: 'Second', confirm: { label: 'OK second' } });
        });
        const titles = () =>
            tree.root
                .findAll(
                    (node) => node.props.testID === 'message-dialog-title' && typeof node.props.children === 'string'
                )
                .map((node) => node.props.children);
        expect(titles()).toContain('First');
        act(() => pressableOf(tree, 'message-dialog-confirm').props.onPress());
        expect(titles()).toContain('Second');
    });
});
