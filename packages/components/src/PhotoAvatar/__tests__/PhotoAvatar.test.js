import React from 'react';
import { StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { Avatar, Provider } from 'react-native-paper';

import BlurPlaceholder from '../../ImageKitPlaceholderImage/BlurPlaceholder';
import { appTheme } from '../../Theme/appTheme';
import PhotoAvatar from '../PhotoAvatar';

const PHOTO = 'https://ik.imagekit.io/x/users/u/p.png?tr=ar-1-1,fo-face:w-96,c-at_max';
const PLACEHOLDER = 'https://ik.imagekit.io/x/users/u/p.png?tr=ar-1-1,fo-face:w-40';

const render = (element) => {
    let tree;
    act(() => {
        tree = renderer.create(<Provider theme={appTheme}>{element}</Provider>);
    });
    return tree;
};

// A public photo in Paper's avatar, loading as every public photo (owner, 2026-12-04: m3.material.io's mechanism).
describe('PhotoAvatar', () => {
    it("draws the photo in Paper's avatar circle, its 40 px copy blurred behind it on secondaryContainer", () => {
        const tree = render(<PhotoAvatar uri={PHOTO} lqipUri={PLACEHOLDER} size={40} testID="driver-photo" />);
        const avatar = tree.root.findByType(Avatar.Image);
        expect(avatar.props.size).toBe(40);
        expect(StyleSheet.flatten(avatar.props.style).backgroundColor).toBe(appTheme.colors.secondaryContainer);

        const [placeholder] = tree.root.findAllByType(BlurPlaceholder);
        expect(placeholder.props).toEqual(expect.objectContaining({ uri: PLACEHOLDER, borderRadius: 20 }));
        const photo = tree.root.findAll((node) => node.props.testID === 'imagekit-image' && node.props.source)[0];
        expect(photo.props.source).toEqual({ uri: PHOTO });
        expect(tree.root.findAll((node) => node.props.testID === 'driver-photo').length).toBeGreaterThan(0);
    });
});
