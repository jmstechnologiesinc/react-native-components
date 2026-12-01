jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import MutedText from '../MutedText';

jest.useFakeTimers();

const mounted = [];

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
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

// The HOST node of a testID: what a screen reader reads.
const hostOf = (tree, testID) =>
    tree.root.findAll((node) => typeof node.type === 'string' && node.props.testID === testID)[0];

const textOf = (tree) => JSON.stringify(tree.toJSON());

describe('MutedText', () => {
    it('paints its text onSurfaceVariant in the variant asked', () => {
        const tree = render(
            <MutedText variant="bodySmall" testID="muted">
                No open tasks
            </MutedText>
        );
        const text = hostOf(tree, 'muted');
        expect(JSON.stringify(text.props.style)).toContain(appTheme.colors.onSurfaceVariant);
        expect(textOf(tree)).toContain('No open tasks');
    });

    it("passes Paper Text's own props through, such as a heading's role", () => {
        const tree = render(
            <MutedText variant="titleSmall" accessibilityRole="header" testID="muted">
                Legal
            </MutedText>
        );
        expect(hostOf(tree, 'muted').props.accessibilityRole).toBe('header');
    });
});
