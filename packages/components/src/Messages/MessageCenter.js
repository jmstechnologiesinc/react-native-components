import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useId,
    useMemo,
    useReducer,
    useRef,
    useState,
} from 'react';

import { useWindowSize } from '../Layout/useWindowSize';

/**
 * The app's one message center (owner, 2026-12-11, messaging program §8–§9): one snackbar at a time and one dialog at a
 * time for the whole window, whoever asks for them.
 *
 * MD3 decides the rules it keeps (m3.material.io, Snackbar › Guidelines; Dialogs › Guidelines):
 * - «Only one snackbar may be displayed at a time»: a queue, its head shown; a snackbar given the `key` of one already
 *   queued by the same screen takes its place («a snackbar with updated information can immediately replace an
 *   outdated snackbar»).
 * - A snackbar asked for by the screen in front is the window's from then on: it stays through the navigation that
 *   follows, as the confirmation of a screen that closes right after it («Link sent», then back), the way Google's own
 *   MD3 sample keeps one snackbar host for the whole app (Now in Android, `NiaApp`'s root `SnackbarHostState`). One
 *   asked for by a screen behind another (a tab's refresh that failed out of sight) waits until that screen is in
 *   front, and leaves with it if it closes first: a screen never speaks over another.
 * - Dialogs never stack («full-screen dialogs are the only dialogs over which other dialogs can appear»): the next one
 *   waits until the one shown is answered.
 *
 * Where the snackbar is drawn is the host's (`SnackbarHost`): one spot for every snackbar, the bottom of the content
 * beside the navigation (owner D9), clear of what `useSnackbarObstacle` reports.
 */

/** What a snackbar must not cover (m3 Snackbar › Placement): navigation beside the content, or what sits at its bottom. */
export const SNACKBAR_OBSTACLE = Object.freeze({
    /** A navigation rail or drawer on screen: the snackbar stays in the content beside it. */
    SIDE: 'side',
    /** A navigation bar, a docked toolbar, a pinned pane footer or a FAB: the snackbar is nudged up above it. */
    BOTTOM: 'bottom',
    /**
     * A modal navigation open over the content (the modal rail and its scrim): the snackbar waits behind it, as a
     * snackbar of the content stands under a modal drawer's scrim in MD3's own scaffold, and shows again when it closes.
     */
    MODAL: 'modal',
});

const SHOW_SNACKBAR = 'showSnackbar';
const DISMISS_SNACKBAR = 'dismissSnackbar';
const WITHDRAW_SNACKBAR = 'withdrawSnackbar';
const SET_OWNER = 'setOwner';
const REMOVE_OWNER = 'removeOwner';
const SHOW_DIALOG = 'showDialog';
const CLOSE_DIALOG = 'closeDialog';
const SET_OBSTACLE = 'setObstacle';
const CLEAR = 'clear';

const INITIAL_STATE = Object.freeze({ snackbars: [], dialogs: [], owners: {}, obstacles: {} });

const withoutKey = (record, key) => {
    if (!(key in record)) return record;
    const { [key]: _removed, ...rest } = record;
    return rest;
};

const reducer = (state, action) => {
    switch (action.type) {
        case SHOW_SNACKBAR: {
            // Asked for in front, it is the window's (`released`); asked for behind, it waits for its screen.
            const item = { ...action.item, released: state.owners[action.item.owner] === true };
            const replaced =
                item.key == null
                    ? -1
                    : state.snackbars.findIndex((queued) => queued.key === item.key && queued.owner === item.owner);
            if (replaced === -1) return { ...state, snackbars: [...state.snackbars, item] };
            const snackbars = state.snackbars.slice();
            snackbars[replaced] = item;
            return { ...state, snackbars };
        }
        case DISMISS_SNACKBAR:
            return { ...state, snackbars: state.snackbars.filter((item) => item.id !== action.id) };
        case WITHDRAW_SNACKBAR: {
            // The snackbar a screen gave this `key`, as SHOW_SNACKBAR finds the one a new one replaces.
            if (action.key == null) return state;
            const snackbars = state.snackbars.filter(
                (item) => !(item.key === action.key && item.owner === action.owner)
            );
            return snackbars.length === state.snackbars.length ? state : { ...state, snackbars };
        }
        case SET_OWNER:
            if (state.owners[action.owner] === action.focused) return state;
            return { ...state, owners: { ...state.owners, [action.owner]: action.focused } };
        case REMOVE_OWNER:
            return {
                ...state,
                owners: withoutKey(state.owners, action.owner),
                snackbars: state.snackbars.filter((item) => item.released || item.owner !== action.owner),
            };
        case SHOW_DIALOG:
            return {
                ...state,
                dialogs: action.dialog.exclusive ? [action.dialog] : [...state.dialogs, action.dialog],
            };
        case CLOSE_DIALOG:
            return { ...state, dialogs: state.dialogs.filter((dialog) => dialog.id !== action.id) };
        case SET_OBSTACLE:
            if (action.obstacle === null) {
                return action.id in state.obstacles
                    ? { ...state, obstacles: withoutKey(state.obstacles, action.id) }
                    : state;
            }
            return { ...state, obstacles: { ...state.obstacles, [action.id]: action.obstacle } };
        case CLEAR:
            return {
                ...state,
                snackbars: [],
                dialogs: state.dialogs.filter((dialog) => dialog.survivesClear),
            };
        default:
            throw new Error(`Unknown message center action ${action.type}`);
    }
};

const MessagesApiContext = createContext(null);
const MessagesStateContext = createContext(INITIAL_STATE);

let lastMessageId = 0;
const nextMessageId = () => {
    lastMessageId += 1;
    return lastMessageId;
};

// Without a navigation to ask, every screen is the one in front (a story, a test, an app with one screen).
const useAlwaysInFront = () => true;

/**
 * The window's message center, around the whole app (beside its other providers); `SnackbarHost` and
 * `MessageDialogHost` draw what it holds, where the app mounts them (above every screen).
 *
 * `useScreenFocus` is the app's hook that tells whether the screen it is called in is the one in front (with React
 * Navigation, its `useIsFocused`, made safe outside a navigator): the library knows no navigation library, the app
 * does. It is read once, when the provider mounts, so it stays the same hook on every render (React's rules of hooks).
 */
export const MessagesProvider = ({ useScreenFocus = useAlwaysInFront, children }) => {
    const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
    const [screenFocusHook] = useState(() => useScreenFocus);
    const api = useMemo(
        () => ({
            useScreenFocus: screenFocusHook,
            showSnackbar: (owner, { message, action, key }) => {
                dispatch({ type: SHOW_SNACKBAR, item: { id: nextMessageId(), owner, message, action, key } });
            },
            dismissSnackbar: (id) => dispatch({ type: DISMISS_SNACKBAR, id }),
            withdrawSnackbar: (owner, key) => dispatch({ type: WITHDRAW_SNACKBAR, owner, key }),
            setOwner: (owner, focused) => dispatch({ type: SET_OWNER, owner, focused }),
            removeOwner: (owner) => dispatch({ type: REMOVE_OWNER, owner }),
            showDialog: (dialog) => {
                const id = nextMessageId();
                dispatch({ type: SHOW_DIALOG, dialog: { ...dialog, id } });
                return id;
            },
            closeDialog: (id) => dispatch({ type: CLOSE_DIALOG, id }),
            setObstacle: (id, obstacle) => dispatch({ type: SET_OBSTACLE, id, obstacle }),
            clear: () => dispatch({ type: CLEAR }),
        }),
        [screenFocusHook]
    );
    return (
        <MessagesApiContext.Provider value={api}>
            <MessagesStateContext.Provider value={state}>{children}</MessagesStateContext.Provider>
        </MessagesApiContext.Provider>
    );
};

const useMessagesApi = () => {
    const api = useContext(MessagesApiContext);
    if (!api) throw new Error('Messages are shown inside a MessagesProvider');
    return api;
};

/** What the hosts draw. Internal to the hosts. */
export const useMessagesState = () => useContext(MessagesStateContext);

/** The hosts' own controls. Internal to the hosts. */
export const useMessagesControls = () => {
    const { dismissSnackbar, closeDialog } = useMessagesApi();
    return useMemo(() => ({ dismissSnackbar, closeDialog }), [dismissSnackbar, closeDialog]);
};

/** The snackbar shown now: the first queued by a screen in front, or `null`. */
export const visibleSnackbarOf = ({ snackbars, owners }) =>
    snackbars.find((item) => item.released || owners[item.owner]) ?? null;

/**
 * What a screen tells the user through the message center:
 * - `showSnackbar({message, action?, key?})`: low priority, feedback on a process (MD3 Snackbar). With an `action`
 *   (`{label, onPress}`: Undo, Retry) it stays until acted on or closed; without one it leaves by itself.
 * - `withdrawSnackbar(key)`: the snackbar this screen showed with that `key` leaves, shown or queued, once what it
 *   says no longer holds (daxir-qa #100: «You're offline» when the network returns), as a snackbar with updated
 *   information replaces an outdated one (MD3 Snackbar). Nothing happens for a key it has not shown, or no key.
 * - `showDialog(dialog)`: high priority, a decision or critical information (MD3 Dialogs), the `MessageDialogHost`'s
 *   contract: `{icon?, title?, description?, choices?, choiceRequired?, confirm?: {label, onPress, tone?},
 *   dismiss?: {label?, onPress?}, dismissable?}`; without `confirm` it is an acknowledgement, its one button `dismiss`.
 *   Returns its id.
 *
 * A snackbar this hook asks for while its screen is in front stays through the navigation that follows; one asked for
 * while its screen is behind waits for it to come to the front, and is dropped if it closes first.
 */
export const useMessages = () => {
    const api = useMessagesApi();
    const owner = useId();
    const focused = api.useScreenFocus();

    useEffect(() => {
        api.setOwner(owner, focused);
    }, [api, owner, focused]);
    useEffect(() => () => api.removeOwner(owner), [api, owner]);

    return useMemo(
        () => ({
            showSnackbar: (snackbar) => api.showSnackbar(owner, snackbar),
            withdrawSnackbar: (key) => api.withdrawSnackbar(owner, key),
            showDialog: api.showDialog,
        }),
        [api, owner]
    );
};

/**
 * Empties the message center when an account leaves: its snackbars and dialogs say nothing to the next one. A dialog
 * shown with `survivesClear` (the notice of why the session ended) stays.
 *
 * @returns {() => void}
 */
export const useClearMessages = () => useMessagesApi().clear;

/**
 * Reports what it is attached to as something the snackbar must not cover (a `SNACKBAR_OBSTACLE`), measured in the
 * window, while its screen is in front. Outside a message center (a story, a test) there is no snackbar to keep clear
 * of: nothing is reported.
 *
 * It measures again when the window changes size: a view at the bottom moves with the window's height without
 * changing its own size, and the web reports a layout only on a change of size (react-native-web's `onLayout`, a
 * ResizeObserver).
 *
 * @param {?string} kind a SNACKBAR_OBSTACLE, or `null` while the view takes no room (a modal rail closed)
 * @returns {{ref: React.RefObject, onLayout: () => void}} for the view that takes the room
 */
export const useSnackbarObstacle = (kind) => {
    const api = useContext(MessagesApiContext);
    const id = useId();
    const ref = useRef(null);
    const mounted = useRef(false);
    // Outside a message center the provider's hook is not there: the same hook, the one that always answers in front.
    const focused = (api?.useScreenFocus ?? useAlwaysInFront)();
    const window = useWindowSize();

    const measure = useCallback(() => {
        if (!api) return;
        const view = ref.current;
        if (!kind || !focused || !view?.measureInWindow) {
            api.setObstacle(id, null);
            return;
        }
        view.measureInWindow((x, y, width, height) => {
            // A measure answered after the view left reports nothing.
            if (!mounted.current) return;
            api.setObstacle(id, width > 0 && height > 0 ? { kind, x, y, width, height } : null);
        });
    }, [api, focused, id, kind]);

    // Declared first, so the view counts as mounted when its first measure runs.
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            api?.setObstacle(id, null);
        };
    }, [api, id]);
    useEffect(() => {
        measure();
    }, [measure, window.width, window.height]);

    return { ref, onLayout: measure };
};
