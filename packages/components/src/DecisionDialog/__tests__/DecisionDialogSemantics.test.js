jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Dimensions, Platform, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import DecisionDialog from '../DecisionDialog';

// The dialog contract on the web (WAI-ARIA dialog: role, aria-modal,
// aria-labelledby; Esc unless busy, focus back) and the native tree left as
// it was. Jest runs without a DOM and the preset's View is a mock class (its
// ref is no DOM node), so the web half drives the dialog through a minimal
// stand-in for `document`; focus-in and the Tab trap on a DOM node are pinned
// in `__tests__/useModalFocus.test.js`.

jest.useFakeTimers();

const mounted = [];

const render = (element, options) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>, options);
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

beforeAll(() => setI18nConfig());

const base = {
    visible: true,
    title: 'Reject document',
    confirmLabel: 'Reject',
    onConfirm: () => {},
    onDismiss: () => {},
    testID: 'decision',
};

const hostsWith = (tree, predicate) =>
    tree.root.findAll((node) => typeof node.type === 'string' && predicate(node.props));

const maxHeightOf = (props) => StyleSheet.flatten(props.style)?.maxHeight;

/** A stand-in for the few DOM APIs the hook uses. */
const fakeDom = () => {
    const listeners = new Set();
    const doc = {
        activeElement: null,
        addEventListener: (type, listener) => listeners.add(listener),
        removeEventListener: (type, listener) => listeners.delete(listener),
        contains: () => true,
    };
    const element = (name) => {
        const node = { name, setAttribute: jest.fn() };
        node.focus = jest.fn(() => {
            doc.activeElement = node;
        });
        return node;
    };
    const opener = element('opener');
    const cancel = element('cancel');
    const confirm = element('confirm');
    const frame = element('frame');
    frame.querySelectorAll = () => [cancel, confirm];
    frame.contains = (node) => node === cancel || node === confirm;
    doc.activeElement = opener;
    const key = (name, extra = {}) => {
        const event = { key: name, preventDefault: jest.fn(), stopPropagation: jest.fn(), ...extra };
        act(() => listeners.forEach((listener) => listener(event)));
        return event;
    };
    return { doc, opener, cancel, confirm, frame, key, listeners };
};

describe('DecisionDialog on native', () => {
    it('keeps the native tree: no dialog frame, no ARIA props, no title id', () => {
        const tree = render(<DecisionDialog {...base} />);

        expect(hostsWith(tree, (props) => props.role === 'dialog')).toHaveLength(0);
        expect(hostsWith(tree, (props) => props['aria-modal'] !== undefined)).toHaveLength(0);
        expect(hostsWith(tree, (props) => props.testID === 'decision-frame')).toHaveLength(0);
        const [title] = hostsWith(tree, (props) => props.testID === 'decision-title');
        expect(title.props.nativeID).toBeUndefined();
    });

    it('bounds no height: Paper lays it out as before', () => {
        const tree = render(<DecisionDialog {...base} />);

        expect(hostsWith(tree, (props) => maxHeightOf(props) !== undefined)).toHaveLength(0);
    });
});

describe('DecisionDialog on the web', () => {
    let dom;
    const realDocument = global.document;

    beforeEach(() => {
        jest.replaceProperty(Platform, 'OS', 'web');
        dom = fakeDom();
        global.document = dom.doc;
    });

    afterEach(() => {
        // Unmount while the stand-in document is still there: closing returns the focus through it.
        act(() => {
            mounted.splice(0).forEach((tree) => tree.unmount());
            jest.runOnlyPendingTimers();
        });
        global.document = realDocument;
        jest.restoreAllMocks();
    });

    const renderWeb = (element) => render(element);

    it('is a modal dialog named by its title', () => {
        const tree = renderWeb(<DecisionDialog {...base} />);

        const [frame] = hostsWith(tree, (props) => props.role === 'dialog');
        const [title] = hostsWith(tree, (props) => props.testID === 'decision-title');
        expect(frame.props['aria-modal']).toBe(true);
        expect(title.props.nativeID).toBeTruthy();
        expect(frame.props['aria-labelledby']).toBe(title.props.nativeID);
    });

    it('fits the window, so a long one scrolls in its ScrollArea (daxir-qa #316)', () => {
        const tree = renderWeb(<DecisionDialog {...base} />);

        const [bounded] = hostsWith(tree, (props) => maxHeightOf(props) !== undefined);
        expect(maxHeightOf(bounded.props)).toBe(Dimensions.get('window').height - 2 * appTheme.spacing.x12);
    });

    it('closes on Esc', () => {
        const onDismiss = jest.fn();
        renderWeb(<DecisionDialog {...base} onDismiss={onDismiss} />);

        dom.key('Escape');
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('ignores Esc while busy', () => {
        const onDismiss = jest.fn();
        renderWeb(<DecisionDialog {...base} onDismiss={onDismiss} busy />);

        dom.key('Escape');
        expect(onDismiss).not.toHaveBeenCalled();
    });

    it('returns focus to the opener and stops listening when it closes', () => {
        const tree = renderWeb(<DecisionDialog {...base} />);
        expect(dom.listeners.size).toBe(1);

        act(() => {
            tree.update(
                <Provider theme={appTheme}>
                    <DecisionDialog {...base} visible={false} />
                </Provider>
            );
        });

        expect(dom.opener.focus).toHaveBeenCalled();
        expect(dom.listeners.size).toBe(0);
    });

    it('lets only the innermost of two open dialogs answer Esc', () => {
        const outer = jest.fn();
        const inner = jest.fn();
        renderWeb(<DecisionDialog {...base} onDismiss={outer} />);
        renderWeb(<DecisionDialog {...base} testID="inner" onDismiss={inner} />);

        dom.key('Escape');

        expect(inner).toHaveBeenCalledTimes(1);
        expect(outer).not.toHaveBeenCalled();
    });

    // daxir-qa #97: WCAG 1.3.1 / 4.1.2 (level A) and the WAI-ARIA APG «Radio Group» pattern: the radio rows
    // stand in a `radiogroup` that has an accessible name.
    it('#97 groups the reason rows in a named radiogroup', () => {
        const options = [
            { value: 'document_expired', label: 'Expired' },
            { value: 'document_not_readable', label: 'Not readable' },
        ];
        const tree = renderWeb(<DecisionDialog {...base} description="Choose a reason" options={options} />);

        const groups = hostsWith(
            tree,
            (props) => props.role === 'radiogroup' || props.accessibilityRole === 'radiogroup'
        );
        expect(groups).toHaveLength(1);
        const [group] = groups;
        expect(
            group.props['aria-labelledby'] || group.props['aria-label'] || group.props.accessibilityLabel
        ).toBeTruthy();
    });

    // daxir-qa #97: WCAG 1.3.1 / 3.3.1 / 4.1.3: the note is tied to its helper text, and its error is announced.
    it('#97 ties the note to its error text and announces the error', () => {
        const error = 'A note is required';
        const note = { label: 'Note', value: '', onChangeText: () => {}, required: true, error };
        const tree = renderWeb(<DecisionDialog {...base} note={note} />);

        const [input] = hostsWith(tree, (props) => props.testID === 'decision-note');
        const describedBy = input.props['aria-describedby'];
        expect(describedBy).toBeTruthy();
        expect(hostsWith(tree, (props) => props.nativeID === describedBy || props.id === describedBy)).not.toHaveLength(
            0
        );

        const live = hostsWith(
            tree,
            (props) =>
                props.role === 'alert' ||
                ['polite', 'assertive'].includes(props['aria-live']) ||
                ['polite', 'assertive'].includes(props.accessibilityLiveRegion)
        );
        // A live region's text, searched in its tree: another live host may hold elements, which JSON cannot print.
        expect(live.some((node) => node.findAll((inner) => inner.props.children === error).length > 0)).toBe(true);
    });
});
