import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@jmstechnologiesinc/react-native-paper';

import { useLandingLayout } from './landingLayout';
import SectionHeading from './SectionHeading';

/**
 * A heading column led by its avatar, always centred: a picture (`image`, a `{source}` from the host's media) in
 * Paper's Avatar.Image, or an `icon` in Paper's Avatar.Icon, `size` dp (Paper's own default, 64, when none is given;
 * what holds it decides any other size). Under it, the layout's space between a section's stacked parts apart
 * (`columnGap`, MD3's 24 dp; owner, 2026-11-30), the title and the text, centred too, in the sections'
 * own heading (SectionHeading `centred`). It has no width or side padding of its own and never reads the window: it
 * fills the column that holds it, so it sits in a grid of one or two columns.
 *
 * @param {{icon?: string, image?: {source: object}, size?: number, title: string, text?: string, testID?: string}}
 *     props
 */
const AvatarItem = ({ icon, image, size, title, text, testID }) => {
    const layout = useLandingLayout();
    return (
        <View style={{ gap: layout.columnGap }}>
            <View style={styles.centred}>
                {image ? (
                    <Avatar.Image source={image.source} size={size} testID={testID} />
                ) : (
                    <Avatar.Icon icon={icon} size={size} testID={testID} />
                )}
            </View>
            <SectionHeading title={title} intro={text} centred />
        </View>
    );
};

const styles = StyleSheet.create({
    centred: {
        alignItems: 'center',
    },
});

export default AvatarItem;
