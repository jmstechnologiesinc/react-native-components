jest.mock('react-native-localize', () => ({
    findBestLanguageTag: jest.fn(() => ({ languageTag: 'en', isRTL: false })),
}));

import React from 'react';
import { Platform, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { HelperText, Provider, TextInput } from 'react-native-paper';

import RequiredLabel from '../../Form/RequiredLabel';
import { setI18nConfig } from '../../Localization/Localization';
import { appTheme } from '../../Theme/appTheme';
import NoteField from '../NoteField';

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

describe('NoteField', () => {
    it('is an outlined multi-line input with the error it is given under it', () => {
        const tree = render(
            <NoteField label="Note" value="" onChangeText={() => {}} required error="A note is required" />
        );
        const input = tree.root.findByType(TextInput);
        expect(input.props.mode).toBe('outlined');
        expect(input.props.multiline).toBe(true);
        expect(input.props.numberOfLines).toBe(3);
        // Marked as Paper's own example marks a required field, and named by its words alone.
        const [label] = tree.root.findAllByType(RequiredLabel);
        expect(label.props.children).toBe('Note');
        expect(label.findAll((node) => node.type === Text && node.props.children === '*')[0].props.style).toEqual({
            color: appTheme.colors.error,
        });
        expect(input.props.error).toBe(true);
        expect(input.props.accessibilityLabel).toBe('Note');
        expect(tree.root.findByType(HelperText).props.type).toBe('error');
        expect(textOf(tree)).toContain('A note is required');
    });

    it('shows the helper while there is no error and reports the text typed', () => {
        const onChangeText = jest.fn();
        const tree = render(
            <NoteField label="Reason" value="x" onChangeText={onChangeText} helper="Seen by the partner" />
        );
        expect(tree.root.findByType(HelperText).props.type).toBe('info');
        expect(textOf(tree)).toContain('Seen by the partner');
        act(() => tree.root.findByType(TextInput).props.onChangeText('xy'));
        expect(onChangeText).toHaveBeenCalledWith('xy');
    });

    it('marks the input aria-required on the web only', () => {
        const native = render(<NoteField label="Note" value="" onChangeText={() => {}} required />);
        expect(native.root.findByType(TextInput).props['aria-required']).toBeUndefined();

        jest.replaceProperty(Platform, 'OS', 'web');
        const web = render(<NoteField label="Note" value="" onChangeText={() => {}} required />);
        expect(web.root.findByType(TextInput).props['aria-required']).toBe(true);
        jest.restoreAllMocks();
    });

    // daxir-qa #143: WCAG 2.2 SC 1.3.1 / 3.3.1 — on the web the helper or error line is
    // programmatically tied to its input (`aria-describedby` = the line's id), so a screen
    // reader announces it on entering the field.
    it('#143 ties the helper and the error line to the input on the web (aria-describedby)', () => {
        jest.replaceProperty(Platform, 'OS', 'web');
        const describedIdOf = (tree) => {
            const input = tree.root.findByType(TextInput);
            const helper = tree.root.findByType(HelperText);
            return { describedBy: input.props['aria-describedby'], helperId: helper.props.nativeID ?? helper.props.id };
        };
        const withHelper = describedIdOf(
            render(<NoteField label="Doors" value="" onChangeText={() => {}} helper="A whole number" />)
        );
        expect(withHelper.describedBy).toEqual(expect.any(String));
        expect(withHelper.describedBy).toBe(withHelper.helperId);
        const withError = describedIdOf(
            render(<NoteField label="Doors" value="four" onChangeText={() => {}} error="A whole number" />)
        );
        expect(withError.describedBy).toEqual(expect.any(String));
        expect(withError.describedBy).toBe(withError.helperId);
        jest.restoreAllMocks();
    });

    // daxir-qa #143, #279: an error under the note is announced as it appears (WCAG 2.2 SC 4.1.3); a helper is not.
    it('#143 announces the error line, not the helper', () => {
        const withError = render(
            <NoteField label="Doors" value="four" onChangeText={() => {}} error="A whole number" />
        );
        expect(withError.root.findByType(HelperText).props.role).toBe('alert');
        const withHelper = render(<NoteField label="Doors" value="" onChangeText={() => {}} helper="A whole number" />);
        expect(withHelper.root.findByType(HelperText).props.role).toBeUndefined();
    });
});
