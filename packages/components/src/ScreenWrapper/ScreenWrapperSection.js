import * as React from 'react';

import { List } from 'react-native-paper';

import MutedText from '../MutedText/MutedText';
import { appTheme } from '../Theme/appTheme';
import ScreenWrapperContainer, { containerPaddings } from './ScreenWrapperContainer';

// The space above and below every section, with a title or without one, is Paper's own for its `List.Section`
// (`marginVertical: 8`): a title stands nearer to what it names than to the section before it.
const sectionPaddings = {
    ...containerPaddings,
    top: appTheme.spacing.x2,
    bottom: appTheme.spacing.x2,
};

export const ScreenWrapperSection = ({
    withPaddingHorizontal = false,
    title,
    description,
    titleStyle,
    style,
    children,
}) => (
    <ScreenWrapperContainer
        paddingTop={sectionPaddings.top}
        paddingBottom={sectionPaddings.bottom}
        withPaddingHorizontal={withPaddingHorizontal}
        style={[{ flex: null }, style]}
    >
        {description ? (
            <>
                {/* A section's title is its heading for assistive technology too (WCAG 2.2 SC 1.3.1; daxir-qa #119). */}
                {title ? (
                    <List.Subheader
                        accessibilityRole="header"
                        style={[{ paddingHorizontal: 0, paddingBottom: 0 }, titleStyle]}
                    >
                        {title}
                    </List.Subheader>
                ) : null}
                {/* MD3 supporting text, on the 4 dp spacing grid. */}
                <MutedText style={{ paddingBottom: appTheme.spacing.x3 }}>{description}</MutedText>
            </>
        ) : title ? (
            <List.Subheader accessibilityRole="header" style={[{ paddingHorizontal: 0 }, titleStyle]}>
                {title}
            </List.Subheader>
        ) : null}
        {children}
    </ScreenWrapperContainer>
);

export { sectionPaddings };

export default ScreenWrapperSection;
