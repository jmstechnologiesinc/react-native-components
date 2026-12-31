import React, { Children } from 'react';
import { View } from 'react-native';

import ScreenWrapper from '../ScreenWrapper';
import { useAppTheme } from '../Theme/appTheme';

/**
 * A form's fields, one under another in one section, 20 dp apart: MD3's space between standard text fields, the least
 * that leaves room for a field's supporting or error text (m3.material.io, Text fields › Guidelines › «Space for text
 * between standard fields»; owner, 2026-12-31). The group owns the space, so no field or screen says its own.
 *
 * Each child is one field. What goes under a field (its help, its server error) goes with it in a fragment:
 *
 *     <FormFields title={…}>
 *         <FormField field="title" … />
 *         <>
 *             <FormField field="email" … />
 *             <HelperText>…</HelperText>
 *         </>
 *     </FormFields>
 *
 * @param {{title?: string, children: React.ReactNode}} props `title`, the section's, already localized
 */
const FormFields = ({ title, children }) => {
    const { spacing } = useAppTheme();
    return (
        <ScreenWrapper.Section title={title}>
            <View style={{ gap: spacing.x5 }}>
                {Children.toArray(children).map((child) => (
                    <View key={child.key}>{child}</View>
                ))}
            </View>
        </ScreenWrapper.Section>
    );
};

export default FormFields;
