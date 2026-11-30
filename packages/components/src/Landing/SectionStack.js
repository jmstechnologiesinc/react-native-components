import React from 'react';
import { View } from 'react-native';

import { useTheme } from '@jmstechnologiesinc/react-native-paper';

/**
 * A landing section's pieces one under the other, in the order they are written (its heading, then its blocks), MD3's
 * 24 dp apart (`spacing.x6`): the gap on the parent, nothing on the pieces' outer edges (MD3 styles/spacing). It
 * decides nothing else: the page composes each section from its pieces (SectionHeading or AvatarItem, the blocks, and
 * Layout's Panes with a SectionPhoto where a photograph stands beside them). The space between two sections is the
 * page's (LandingPage).
 *
 * @param {{testID?: string, children?: React.ReactNode}} props
 */
const SectionStack = ({ testID, children }) => {
    const { spacing } = useTheme();
    return (
        <View style={{ gap: spacing.x6 }} testID={testID}>
            {children}
        </View>
    );
};

export default SectionStack;
