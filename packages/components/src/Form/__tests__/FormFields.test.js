// The section frame alone: the package's ScreenWrapper entry also loads the camera's native modules.
jest.mock('../../ScreenWrapper', () => ({ __esModule: true, default: { Section: 'ScreenWrapper.Section' } }));

import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import FormFields from '../FormFields';

const sectionOf = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(element);
    });
    return tree.toJSON();
};

describe('Form.Fields', () => {
    // MD3, Text fields › Guidelines: 20 dp between standard fields (owner, 2026-12-31).
    it('draws its fields in one section, under its title, 20 dp apart', () => {
        const section = sectionOf(
            <FormFields title="Credentials">
                <Text>email</Text>
                <Text>password</Text>
            </FormFields>
        );

        expect(section.type).toBe('ScreenWrapper.Section');
        expect(section.props.title).toBe('Credentials');
        const [group] = section.children;
        expect(group.props.style).toEqual({ gap: 20 });
        expect(group.children).toHaveLength(2);
    });

    it('keeps a field and its help together, and leaves no space for a field not shown', () => {
        const section = sectionOf(
            <FormFields>
                <>
                    <Text>email</Text>
                    <Text>help</Text>
                </>
                {null}
                {false}
            </FormFields>
        );

        const [group] = section.children;
        expect(group.children).toHaveLength(1);
        expect(group.children[0].children.map(({ children }) => children)).toEqual([['email'], ['help']]);
    });
});
