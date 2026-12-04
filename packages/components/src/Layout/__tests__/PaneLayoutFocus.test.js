jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));
// React Native's Jest View is a class whose ref is the class instance: here it is a host view, so a ref on it is the
// node `createNodeMock` gives, as react-native-web gives the DOM element.
jest.mock('react-native/Libraries/Components/View/View', () => {
    const mockReact = require('react');
    return {
        __esModule: true,
        default: mockReact.forwardRef((props, ref) => mockReact.createElement('View', { ...props, ref })),
    };
});

import React from 'react';
import { AccessibilityInfo, Platform, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import { LAYOUT, PANE, PaneLayout } from '..';
import { restoreWindow, setWindow } from './__fixtures__/window';

// Focus on a single-pane swap (owner D4, CH-34, F-10): to the shown pane's heading, back to the item that opened the
// detail, never on the first render or on a window change.

jest.useFakeTimers();

const mounted = [];

afterEach(() => {
    act(() => {
        mounted.splice(0).forEach((tree) => tree.unmount());
        jest.runOnlyPendingTimers();
    });
    restoreWindow();
});

beforeAll(() => setI18nConfig());

// A stand-in for the few DOM APIs the layout uses: each pane's view knows what it holds and its headings, in DOM order;
// an element drawn with `display: none` has no box (`getClientRects` empty). `detailHeadings` replaces the detail's.
// `focusin` reaches the document's listeners through `doc.focusIn(element)`; `doc.body` is where the browser moves the
// focus of an element it hides.
const fakeDom = ({ detailHeadings } = {}) => {
    const listeners = new Set();
    const doc = {
        activeElement: null,
        body: { name: 'body' },
        addEventListener: (type, listener) => type === 'focusin' && listeners.add(listener),
        removeEventListener: (type, listener) => listeners.delete(listener),
        focusIn: (target) => {
            doc.activeElement = target;
            listeners.forEach((listener) => listener({ target }));
        },
    };
    const element = (name, shown = true) => {
        const attributes = {};
        const node = {
            name,
            focus: jest.fn(() => (doc.activeElement = node)),
            hasAttribute: (key) => key in attributes,
            setAttribute: (key, value) => (attributes[key] = value),
            getClientRects: () => (shown ? [{}] : []),
            attributes,
        };
        return node;
    };
    const headings = { list: element('list heading'), detail: element('detail heading') };
    const hiddenHeading = element('hidden detail heading', false);
    const headingsOf = {
        list: [headings.list],
        detail: (detailHeadings ?? ['detail']).map((name) => (name === 'hidden' ? hiddenHeading : headings[name])),
    };
    const row = element('row');
    const nodes = {};
    const createNodeMock = ({ props }) => {
        const role = ['list', 'detail'].find((name) => props.testID?.startsWith(`pane-layout-${name}`));
        if (!role) return {};
        const node = element(`${role} pane`);
        node.contains = (child) => child?.owner === node;
        node.querySelectorAll = (selector) => (selector === '[role="heading"]' ? headingsOf[role] : []);
        headingsOf[role].forEach((heading) => (heading.owner = node));
        // The row belongs to the first list drawn only.
        if (role === 'list' && !row.owner) row.owner = node;
        nodes[role] = node;
        return node;
    };
    return { doc, headings, hiddenHeading, row, nodes, createNodeMock };
};

describe('PaneLayout focus on a single-pane swap', () => {
    const realDocument = global.document;
    let dom;
    const at = (activePane, extra = {}) => (
        <Provider theme={appTheme}>
            <PaneLayout
                layout={LAYOUT.L2A}
                list={<Text>List</Text>}
                detail={<Text>Detail</Text>}
                activePane={activePane}
                {...extra}
            />
        </Provider>
    );
    const render = (element) => {
        let tree;
        act(() => {
            tree = renderer.create(element, { createNodeMock: dom.createNodeMock });
        });
        mounted.push(tree);
        return tree;
    };

    beforeEach(() => {
        dom = fakeDom();
    });

    afterEach(() => {
        global.document = realDocument;
        jest.restoreAllMocks();
    });

    it('web: the detail’s heading after the swap (no tab stop), the item that opened it on the way back', () => {
        jest.replaceProperty(Platform, 'OS', 'web');
        global.document = dom.doc;
        setWindow(700);
        const tree = render(at(PANE.LIST, { keepMounted: true }));
        // The first render moves nothing.
        expect(dom.headings.list.focus).not.toHaveBeenCalled();
        expect(dom.headings.detail.focus).not.toHaveBeenCalled();

        dom.doc.activeElement = dom.row;
        act(() => tree.update(at(PANE.DETAIL, { keepMounted: true })));
        expect(dom.headings.detail.focus).toHaveBeenCalledTimes(1);
        expect(dom.headings.detail.attributes.tabindex).toBe('-1');

        act(() => tree.update(at(PANE.LIST, { keepMounted: true })));
        expect(dom.row.focus).toHaveBeenCalledTimes(1);
        expect(dom.headings.list.focus).not.toHaveBeenCalled();
    });

    // The browser can move the focus of the row it hides to the body before the commit's layout effects run (HTML's
    // focus fixup; Chrome, from a list's second swap on): the row that last took focus is the one gone back to.
    it('web: the item that opened the detail on the way back, even when the browser already moved its focus', () => {
        jest.replaceProperty(Platform, 'OS', 'web');
        global.document = dom.doc;
        setWindow(700);
        const tree = render(at(PANE.LIST, { keepMounted: true }));
        act(() => dom.doc.focusIn(dom.row));
        dom.doc.activeElement = dom.doc.body;
        act(() => tree.update(at(PANE.DETAIL, { keepMounted: true })));
        expect(dom.headings.detail.focus).toHaveBeenCalledTimes(1);

        act(() => tree.update(at(PANE.LIST, { keepMounted: true })));
        expect(dom.row.focus).toHaveBeenCalledTimes(1);
        expect(dom.headings.list.focus).not.toHaveBeenCalled();
    });

    it('web: back to a list drawn again, its heading; a window change moves nothing', () => {
        jest.replaceProperty(Platform, 'OS', 'web');
        global.document = dom.doc;
        setWindow(700);
        const tree = render(at(PANE.LIST));
        dom.doc.activeElement = dom.row;
        act(() => tree.update(at(PANE.DETAIL)));
        const firstList = dom.row.owner;
        act(() => tree.update(at(PANE.LIST)));
        // The list mounted again: the row it held is gone, so its heading takes the focus.
        expect(dom.nodes.list).not.toBe(firstList);
        expect(dom.row.focus).not.toHaveBeenCalled();
        expect(dom.headings.list.focus).toHaveBeenCalledTimes(1);

        const detailCalls = dom.headings.detail.focus.mock.calls.length;
        setWindow(1400);
        setWindow(700);
        expect(dom.headings.detail.focus).toHaveBeenCalledTimes(detailCalls);
        expect(dom.headings.list.focus).toHaveBeenCalledTimes(1);
    });

    // A native stack in the detail keeps its other screens in the DOM, hidden, their headings first in DOM order.
    it('web: the first heading shown in the detail, never a hidden screen’s', () => {
        jest.replaceProperty(Platform, 'OS', 'web');
        dom = fakeDom({ detailHeadings: ['hidden', 'detail'] });
        global.document = dom.doc;
        setWindow(700);
        const tree = render(at(PANE.LIST));
        dom.doc.activeElement = dom.row;
        act(() => tree.update(at(PANE.DETAIL)));
        expect(dom.hiddenHeading.focus).not.toHaveBeenCalled();
        expect(dom.headings.detail.focus).toHaveBeenCalledTimes(1);
    });

    it('web: a detail with no heading shown takes the focus itself, with no tab stop', () => {
        jest.replaceProperty(Platform, 'OS', 'web');
        dom = fakeDom({ detailHeadings: ['hidden'] });
        global.document = dom.doc;
        setWindow(700);
        const tree = render(at(PANE.LIST));
        dom.doc.activeElement = dom.row;
        act(() => tree.update(at(PANE.DETAIL)));
        expect(dom.hiddenHeading.focus).not.toHaveBeenCalled();
        expect(dom.nodes.detail.focus).toHaveBeenCalledTimes(1);
        expect(dom.nodes.detail.attributes.tabindex).toBe('-1');
    });

    it('native: the shown pane gets the screen reader’s focus on a swap, not on the first render', () => {
        const send = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockImplementation(() => {});
        setWindow(700);
        const tree = render(at(PANE.LIST));
        expect(send).not.toHaveBeenCalled();
        act(() => tree.update(at(PANE.DETAIL)));
        expect(send).toHaveBeenCalledTimes(1);
        expect(send).toHaveBeenCalledWith(dom.nodes.detail, 'focus');
    });
});
