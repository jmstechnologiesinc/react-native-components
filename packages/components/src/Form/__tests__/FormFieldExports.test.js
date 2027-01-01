jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { HelperText, Provider, TextInput } from 'react-native-paper';

import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import FormField, { ChangedHelperText, FieldErrorList, FieldErrorText, FieldSupportingText } from '../FormField';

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

const ERRORS = [
    { field: 'licensePlateNumber', code: 'mismatch' },
    { field: 'make', code: 'required', message: 'Make is required' },
    { code: 'duplicate_partner' },
];

const linesOf = (tree) => tree.root.findAllByType(HelperText).map((line) => line.props.children);

// A line as it is read, the words drawn in another colour included.
const readOf = (node) => node.children.map((child) => (typeof child === 'string' ? child : readOf(child))).join('');

// A code with no text of its own is never shown raw (messaging program C6, 2026-12-11): the catalogue's «isn't valid».
const NOT_VALID = "Some of the information isn't valid. Check it and try again.";

describe('the form field helpers', () => {
    it('ChangedHelperText says «Changed» only when visible', () => {
        expect(textOf(render(<ChangedHelperText visible />))).toContain('Changed');
        expect(linesOf(render(<ChangedHelperText visible={false} />))).toEqual([]);
    });

    it('FieldErrorText shows the errors of one field, message else code', () => {
        const tree = render(<FieldErrorText field="make" errors={ERRORS} />);
        expect(linesOf(tree)).toEqual(['Make is required']);
        expect(hostOf(tree, 'error.make')).toBeDefined();
    });

    it('FieldErrorList shows every error, one line each, form-level ones included', () => {
        const tree = render(<FieldErrorList errors={ERRORS} />);
        expect(linesOf(tree)).toEqual([NOT_VALID, 'Make is required', NOT_VALID]);
        expect(hostOf(tree, 'field-errors.form')).toBeDefined();
        expect(hostOf(tree, 'field-errors.licensePlateNumber')).toBeDefined();
        for (const line of tree.root.findAllByType(HelperText)) {
            expect(line.props).toMatchObject({ variant: 'bodySmall', role: 'alert' });
        }
    });

    it('FieldErrorList leaves out the excluded fields and prefixes the field’s label', () => {
        const tree = render(
            <FieldErrorList
                errors={ERRORS}
                exclude={['make']}
                fieldLabel={(field) => (field === 'licensePlateNumber' ? 'Plate' : field)}
            />
        );
        expect(linesOf(tree)).toEqual([`Plate: ${NOT_VALID}`, NOT_VALID]);
    });

    it('FieldErrorList renders nothing when no error remains', () => {
        for (const element of [
            <FieldErrorList key="empty" errors={[]} />,
            <FieldErrorList key="absent" />,
            <FieldErrorList key="excluded" errors={[ERRORS[1]]} exclude={['make']} />,
        ]) {
            const tree = render(element);
            expect(hostOf(tree, 'field-errors')).toBeUndefined();
            expect(linesOf(tree)).toEqual([]);
        }
    });
});

describe('the field’s helper', () => {
    const field = (props) =>
        render(<FormField mode="outlined" field="make" label="Make" helper="As on the title" {...props} />);
    const inputOf = (tree) => tree.root.findAll((node) => node.type === 'TextInput')[0];

    it('stands under the field at the text field’s inset', () => {
        const tree = field();
        expect(linesOf(tree)).toEqual(['As on the title']);
        expect(StyleSheet.flatten(hostOf(tree, 'helper.make').props.style).paddingHorizontal).toBe(12);
    });

    it('is replaced by the field’s error text, at the same inset', () => {
        const tree = field({ errors: ERRORS });
        expect(linesOf(tree)).toEqual(['Make is required']);
        expect(StyleSheet.flatten(hostOf(tree, 'error.make').props.style).paddingHorizontal).toBe(12);
    });

    it('is Paper’s own line, there only while there is something to say', () => {
        for (const [props, children] of [
            [{}, 'As on the title'],
            [{ errors: ERRORS }, 'Make is required'],
            [{ helper: undefined, errors: ERRORS }, 'Make is required'],
        ]) {
            const lines = field(props).root.findByType(FieldSupportingText).findAllByType(HelperText);
            expect(lines).toHaveLength(1);
            expect(lines[0].props).toMatchObject({ variant: 'bodySmall', children });
            expect(lines[0].props.style).toBeUndefined();
        }
        expect(linesOf(field({ helper: undefined }))).toEqual([]);
        expect(linesOf(field({ helper: undefined, error: true }))).toEqual([]);
    });

    // MD3: «error text should describe how to fix the most likely error».
    it('shows one error, the server’s first before the host’s own', () => {
        const errors = [...ERRORS, { field: 'make', message: 'Make is too long' }];
        expect(linesOf(field({ errors, error: 'Pick one' }))).toEqual(['Make is required']);
        expect(linesOf(field({ error: 'Pick one' }))).toEqual(['Pick one']);
    });

    // MD3: one supporting text under a field, which says its status too; an error alone takes its place.
    it.each([
        ['with its helper', {}, 'helper.make', 'Changed · As on the title'],
        ['alone, with no helper', { helper: undefined }, 'helper.make', 'Changed'],
        ['not at all in error', { errors: ERRORS }, 'error.make', 'Make is required'],
    ])('says «Changed» in the one line under the field: %s', (_, props, testID, words) => {
        const tree = field({ highlighted: true, ...props });
        expect(linesOf(tree)).toHaveLength(1);
        expect(readOf(hostOf(tree, testID))).toBe(words);
    });

    it('names the error icon', () => {
        const [icon] = field({ errors: ERRORS }).root.findAllByType(TextInput.Icon);
        expect(icon.props.accessibilityLabel).toBe('Error');
    });

    it('stays when the field is marked in error without a text of its own', () => {
        expect(linesOf(field({ error: true }))).toEqual(['As on the title']);
    });

    it('describes the input on the web, and so does the error that replaces it', () => {
        jest.replaceProperty(Platform, 'OS', 'web');
        for (const [props, testID] of [
            [{}, 'helper.make'],
            [{ highlighted: true, helper: undefined }, 'helper.make'],
            [{ errors: ERRORS }, 'error.make'],
        ]) {
            const tree = field(props);
            const { nativeID } = tree.root.findByType(HelperText).props;
            expect(tree.root.findByType(HelperText).props.testID).toBe(testID);
            expect(nativeID).toBeTruthy();
            expect(inputOf(tree).props['aria-describedby']).toBe(nativeID);
        }
        jest.restoreAllMocks();
    });

    // WCAG technique ARIA21: Paper's `error` only draws the state.
    it('says on the web that the input is invalid, only while it is in error', () => {
        jest.replaceProperty(Platform, 'OS', 'web');
        expect(inputOf(field()).props['aria-invalid']).toBeUndefined();
        expect(inputOf(field({ errors: ERRORS })).props['aria-invalid']).toBe(true);
        expect(inputOf(field({ error: true })).props['aria-invalid']).toBe(true);
        jest.restoreAllMocks();
    });
});
