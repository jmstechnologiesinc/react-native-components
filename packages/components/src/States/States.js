import React from 'react';
import { StyleSheet, View } from 'react-native';

import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';
import TNActivityIndicator from '../truly-native/TNActivityIndicator';
import TNEmptyStateView from '../truly-native/TNEmptyStateView';

// The three states a pane's content can be in besides «loaded», on the
// library's `TNEmptyStateView` and `TNActivityIndicator`. Each fills its pane.

/**
 * Nothing to show, with the next thing to do: a title, a description and, with `onAction`, an outlined button. With
 * `icon` (a Material icon name) the icon stands alone, the title kept as its accessible name (see TNEmptyStateView).
 *
 * @param {{title: string, description?: string, icon?: string, actionLabel?: string, actionIcon?: string,
 *     onAction?: () => void, testID?: string}} props testID default `empty-state`
 */
export const EmptyState = ({ title, description, icon, actionLabel, actionIcon, onAction, testID = 'empty-state' }) => {
    const { spacing } = useAppTheme();
    return (
        <View style={[styles.fill, { padding: spacing.x6 }]} testID={testID}>
            <TNEmptyStateView
                icon={icon}
                // A placeholder beside a list: the type of the list's own empty state there (Order.SectionList's
                // «No Orders» beside a detail pane, titleLarge over bodyMedium), so both read alike (owner 2026-12-04).
                titleVariant="titleLarge"
                bodyVariant="bodyMedium"
                buttonMode="outlined"
                emptyStateConfig={{
                    title,
                    description,
                    buttonName: onAction ? actionLabel : undefined,
                    buttonIcon: actionIcon,
                    onPress: onAction,
                }}
            />
        </View>
    );
};

/**
 * A spinner inside the pane (no skeletons), a `progressbar` named `label`: TNActivityIndicator's, the wait's only one,
 * drawn past MD3's instant wait.
 *
 * @param {{label?: string, testID?: string}} props `label` names the process and its content («Loading orders»),
 *     default `global.loading`; testID default `loading-state`
 */
export const LoadingState = ({ label, testID = 'loading-state' }) => (
    <View style={styles.fill}>
        <TNActivityIndicator label={label} testID={testID} />
    </View>
);

/**
 * A failure (a transport error, a refused read), announced (`alert`), with a retry button when the host can
 * retry.
 *
 * @param {{title?: string, description?: string, onRetry?: () => void, retryLabel?: string,
 *     testID?: string}} props `title` defaults to `global.somethingWentWrong`, `retryLabel` to
 *     `global.retry`; testID default `error-state`
 */
export const ErrorState = ({ title, description, onRetry, retryLabel, testID = 'error-state' }) => {
    const { spacing } = useAppTheme();
    return (
        <View style={[styles.fill, { padding: spacing.x6 }]} role="alert" testID={testID}>
            <TNEmptyStateView
                titleVariant="titleMedium"
                bodyVariant="bodyMedium"
                buttonMode="outlined"
                emptyStateConfig={{
                    title: title ?? localized('global.somethingWentWrong'),
                    description,
                    buttonName: onRetry ? retryLabel ?? localized('global.retry') : undefined,
                    buttonIcon: 'refresh',
                    onPress: onRetry,
                }}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    fill: {
        flex: 1,
    },
});
