jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Button, Card, Icon, Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import { STATUS_TONES, TONE_ICONS, toneColors } from '../../tones';
import { INSTANT_WAIT_MS } from '../../useInstantWait';
import StatusBanner from '../StatusBanner';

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

const textOf = (tree) => JSON.stringify(tree.toJSON());

const cardOf = (tree) => tree.root.findByType(Card);
const backgroundOf = (tree) => StyleSheet.flatten(cardOf(tree).props.style).backgroundColor;
const iconOf = (tree) => tree.root.findAllByType(Icon)[0]?.props.source;

describe('StatusBanner', () => {
    it('is MD3’s filled card on the tone’s container, with its icon and the message, announced as an alert', () => {
        const tree = render(<StatusBanner tone={STATUS_TONES.danger} message="Insurance expired" testID="banner" />);
        const colors = toneColors(appTheme, STATUS_TONES.danger);
        expect(cardOf(tree).props.mode).toBe('contained');
        expect(cardOf(tree).props.accessibilityRole).toBe('alert');
        expect(backgroundOf(tree)).toBe(colors.container);
        expect(iconOf(tree)).toBe(TONE_ICONS.danger);
        expect(textOf(tree)).toContain('Insurance expired');
        // The message is drawn in the tone's foreground.
        expect(textOf(tree)).toContain(colors.onContainer);
    });

    it('has as much room under its message as above it (Paper’s Card.Content alone: 16 on every side)', () => {
        const tree = render(<StatusBanner tone={STATUS_TONES.success} message="Verified" />);
        const content = tree.root.findByType(Card.Content);
        expect(content.props.total).toBe(1);
        expect(tree.root.findAllByType(Card.Actions)).toHaveLength(0);
    });

    it('defaults to info, draws no icon on request, and runs its actions as text buttons', () => {
        const onPress = jest.fn();
        const tree = render(<StatusBanner message="Draft" icon={null} actions={[{ label: 'Publish', onPress }]} />);
        expect(iconOf(tree)).toBeUndefined();
        expect(backgroundOf(tree)).toBe(toneColors(appTheme, STATUS_TONES.info).container);
        const button = tree.root.findAllByType(Button).find((node) => node.props.children === 'Publish');
        expect(button.props.mode).toBe('text');
        act(() => button.props.onPress());
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('draws an action’s wait inside its own button, disabled meanwhile', () => {
        const tree = render(
            <StatusBanner message="Verify" actions={[{ label: 'Send', onPress: jest.fn(), loading: true }]} />
        );
        act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS));
        const button = tree.root.findAllByType(Button).find((node) => node.props.children === 'Send');
        expect(button.props.loading).toBe(true);
        expect(button.props.disabled).toBe(true);
    });

    it('draws nothing while it is not visible', () => {
        const tree = render(<StatusBanner message="Hidden" visible={false} />);
        expect(tree.root.findAllByType(Card)).toHaveLength(0);
    });

    it('uses the host theme’s success role when it declares one', () => {
        const theme = { ...appTheme, colors: { ...appTheme.colors, successContainer: '#B8F397' } };
        let tree;
        act(() => {
            tree = renderer.create(
                <Provider theme={theme}>
                    <StatusBanner tone={STATUS_TONES.success} message="Verified" />
                </Provider>
            );
        });
        mounted.push(tree);
        expect(backgroundOf(tree)).toBe('#B8F397');
    });

    it('tone={null} is MD3’s filled card as is: highest surface container, onSurface text, primary actions', () => {
        const untoned = render(
            <StatusBanner
                tone={null}
                icon="alert-outline"
                message="Deactivated"
                actions={[{ label: 'Undo', onPress: jest.fn() }]}
            />
        );
        expect(backgroundOf(untoned)).toBe(appTheme.colors.surfaceContainerHighest);
        expect(iconOf(untoned)).toBe('alert-outline');
        // A card's icon is primary (Material Web v0.192 card icon colour; owner, 2026-12-14); its text onSurface.
        expect(untoned.root.findAllByType(Icon)[0].props.color).toBe(appTheme.colors.primary);
        expect(textOf(untoned)).toContain(appTheme.colors.onSurface);
        expect(untoned.root.findByType(Button).props.textColor).toBeUndefined();
        expect(iconOf(render(<StatusBanner tone={null} message="No icon" />))).toBeUndefined();
    });

    it('draws every tone’s actions as MD3’s text button as is, in primary (owner, 2026-12-14)', () => {
        const toned = render(
            <StatusBanner
                tone={STATUS_TONES.danger}
                message="Catalog failed"
                actions={[{ label: 'Retry', onPress: jest.fn() }]}
            />
        );
        const action = toned.root.findByType(Button);
        expect(action.props.mode).toBe('text');
        // No colour of its own: Paper's text button label is the theme's primary.
        expect(action.props.textColor).toBeUndefined();
    });
});
