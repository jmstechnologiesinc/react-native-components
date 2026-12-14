import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { List, Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import ListItem from '../ListItem';

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    return tree;
};

const leftColorOf = (tree) => tree.root.findByType(List.Icon).props.color;

// A disabled row reads disabled: on-surface at 38 % for its text and icons (MD3 list disabled; owner, 2026-12-14).
describe('ListItem disabled', () => {
    it('draws a disabled row and the icon it hands its slots in onSurfaceDisabled', () => {
        const left = (props) => <List.Icon {...props} icon="refresh" />;
        const tree = render(<ListItem title="Refresh" description="Now" left={left} disabled />);
        expect(tree.root.findByType(List.Item).props.disabled).toBe(true);
        expect(leftColorOf(tree)).toBe(appTheme.colors.onSurfaceDisabled);
        expect(JSON.stringify(tree.toJSON())).toContain(appTheme.colors.onSurfaceDisabled);
    });

    it('keeps the list roles when enabled', () => {
        const left = (props) => <List.Icon {...props} icon="refresh" />;
        const tree = render(<ListItem title="Refresh" left={left} />);
        expect(leftColorOf(tree)).toBe(appTheme.colors.onSurfaceVariant);
        expect(JSON.stringify(tree.toJSON())).not.toContain(appTheme.colors.onSurfaceDisabled);
    });
});
