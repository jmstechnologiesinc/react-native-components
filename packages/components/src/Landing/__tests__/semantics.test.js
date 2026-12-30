jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Dimensions, Image, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Button, Provider } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import { INSTANT_WAIT_MS } from '../../useInstantWait';
import ClosingInvitation from '../ClosingInvitation';
import FaqAccordion from '../FaqAccordion';
import IconCards from '../IconCards';
import LandingHero from '../LandingHero';
import Photo from '../Photo';
import SectionHeading from '../SectionHeading';
import StepList from '../StepList';

// Characterization (C6): what assistive technology is told: the headings, the steps as a list read «Step n of m», the
// photographs left out, a question's expanded state (native).

jest.useFakeTimers();

const INITIAL_WINDOW = Dimensions.get('window');
const PHOTO = { source: { uri: 'photo' } };

const setWindow = (width) =>
    act(() => {
        Dimensions.set({ window: { ...INITIAL_WINDOW, width, height: 1000 } });
    });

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
    act(() => {
        Dimensions.set({ window: INITIAL_WINDOW });
    });
});

beforeAll(() => setI18nConfig());

const isHost = (node) => typeof node.type === 'string';

const textOf = (node) => node.children.map((child) => (typeof child === 'string' ? child : textOf(child))).join('');

const headers = (tree) =>
    tree.root.findAll((node) => isHost(node) && node.props.accessibilityRole === 'header').map((node) => textOf(node));

const hostOf = (tree, testID) => tree.root.findAll((node) => isHost(node) && node.props.testID === testID)[0];

const pressableOf = (tree, testID) =>
    tree.root.findAll((node) => node.props.testID === testID && typeof node.props.onPress === 'function')[0];

const press = (tree, testID) => act(() => pressableOf(tree, testID).props.onPress());

const STEPS = [
    { key: 'account', title: 'Create an account', description: 'With your phone.', icon: 'account' },
    { key: 'pay', title: 'Pay', description: 'With your card.', icon: 'credit-card' },
];

const QUESTIONS = [
    { key: 'where', question: 'Where?', answer: 'Here.' },
    { key: 'when', question: 'When?', answer: 'Now.' },
];

describe('Landing semantics', () => {
    it('SectionHeading: its title is a header, its intro is not', () => {
        const tree = render(<SectionHeading title="Benefits" intro="What you get." />);
        expect(headers(tree)).toEqual(['Benefits']);
    });

    it.each([599, 1000])('LandingHero at %i: the headline is a header', (width) => {
        setWindow(width);
        const tree = render(
            <LandingHero>
                <LandingHero.Main>
                    <LandingHero.Headline title="Everything nearby" text="Order and ride." />
                    <LandingHero.SignIn>
                        <View />
                    </LandingHero.SignIn>
                </LandingHero.Main>
                <LandingHero.Aside>
                    <LandingHero.Photo photo={PHOTO} />
                </LandingHero.Aside>
            </LandingHero>
        );
        expect(headers(tree)).toEqual(['Everything nearby']);
    });

    it('ClosingInvitation: its title is a header', () => {
        const tree = render(
            <ClosingInvitation title="Ready?" text="Join today." action={{ label: 'Create', onPress: () => {} }} />
        );
        expect(headers(tree)).toEqual(['Ready?']);
    });

    it('ClosingInvitation: its action’s wait is drawn past MD3’s instant wait, the button disabled from the start', () => {
        const action = { label: 'Create', onPress: () => {} };
        const buttonOf = (props) =>
            render(
                <ClosingInvitation title="Ready?" text="Join today." action={{ ...action, ...props }} />
            ).root.findByType(Button);

        const waiting = buttonOf({ loading: true });
        expect(waiting.props).toMatchObject({ loading: false, disabled: true });
        act(() => jest.advanceTimersByTime(INSTANT_WAIT_MS));
        expect(waiting.props).toMatchObject({ loading: true, disabled: true });

        expect(buttonOf({ disabled: true }).props).toMatchObject({ loading: false, disabled: true });
        expect(buttonOf({}).props.disabled).toBeFalsy();
    });

    it('StepList: a list, each row read «Step n of m, title, description», with its testID', () => {
        const tree = render(<StepList items={STEPS} testID="steps" />);

        expect(hostOf(tree, 'steps').props.accessibilityRole).toBe('list');
        expect(hostOf(tree, 'steps-account').props.accessibilityLabel).toBe(
            'Step 1 of 2, Create an account, With your phone.'
        );
        expect(hostOf(tree, 'steps-pay').props.accessibilityLabel).toBe('Step 2 of 2, Pay, With your card.');
    });

    // daxir-qa #396 (owner 2026-12-19: a prop on IconCards): the step cards are read as StepList reads its rows.
    it('#396 IconCards `ordered`: a list, each card one element read «Step n of m, title, text»', () => {
        const cards = STEPS.map(({ description, ...step }) => ({ ...step, text: description }));
        const tree = render(<IconCards items={cards} ordered testID="cards" />);

        expect(hostOf(tree, 'cards').props.accessibilityRole).toBe('list');
        const account = hostOf(tree, 'cards-account-step');
        expect(account.props.accessible).toBe(true);
        expect(account.props.accessibilityLabel).toBe('Step 1 of 2, Create an account, With your phone.');
        expect(hostOf(tree, 'cards-pay-step').props.accessibilityLabel).toBe('Step 2 of 2, Pay, With your card.');
    });

    it('#396 IconCards without `ordered`: points, not a list, as before', () => {
        const cards = STEPS.map(({ description, ...step }) => ({ ...step, text: description }));
        const tree = render(<IconCards items={cards} testID="cards" />);

        expect(hostOf(tree, 'cards').props.accessibilityRole).toBeUndefined();
        expect(hostOf(tree, 'cards-account-step')).toBeUndefined();
    });

    it('Photo: the image is left out of the accessibility tree', () => {
        const tree = render(<Photo photo={PHOTO} />);
        const images = tree.root.findAllByType(Image);

        expect(images).toHaveLength(1);
        expect(images[0].props.accessible).toBe(false);
    });

    it('FaqAccordion: each question tells whether its answer is open (native accessibilityState)', () => {
        const tree = render(<FaqAccordion items={QUESTIONS} testID="faq" />);
        const expanded = (key) => hostOf(tree, `faq-${key}`).props.accessibilityState?.expanded;

        expect([expanded('where'), expanded('when')]).toEqual([false, false]);

        press(tree, 'faq-where');
        expect([expanded('where'), expanded('when')]).toEqual([true, false]);
    });
});
