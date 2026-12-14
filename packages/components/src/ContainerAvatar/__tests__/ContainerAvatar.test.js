import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Avatar, Provider } from 'react-native-paper';

import { appTheme } from '../../Theme/appTheme';
import ContainerAvatar from '../ContainerAvatar';

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    return tree;
};

// MD3's avatar colours (Material Web v0.192 list-item leading avatar; owner, 2026-12-14: every avatar so).
describe('ContainerAvatar', () => {
    it('draws an icon on the primary container in its «on» colour, at the size given', () => {
        const avatar = render(<ContainerAvatar icon="car" size={40} />).root.findByType(Avatar.Icon);
        expect(avatar.props.icon).toBe('car');
        expect(avatar.props.size).toBe(40);
        expect(avatar.props.color).toBe(appTheme.colors.onPrimaryContainer);
        expect(StyleSheet.flatten(avatar.props.style).backgroundColor).toBe(appTheme.colors.primaryContainer);
    });

    it('draws a label (initials) with no icon, in the same colours, keeping the host style', () => {
        const avatar = render(<ContainerAvatar label="JS" style={{ marginLeft: 4 }} />).root.findByType(Avatar.Text);
        expect(avatar.props.label).toBe('JS');
        expect(avatar.props.color).toBe(appTheme.colors.onPrimaryContainer);
        const style = StyleSheet.flatten(avatar.props.style);
        expect(style.backgroundColor).toBe(appTheme.colors.primaryContainer);
        expect(style.marginLeft).toBe(4);
    });
});
