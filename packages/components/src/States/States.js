import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Text } from 'react-native-paper';

import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';
import { useInstantWait } from '../useInstantWait';
import TNActivityIndicator from '../truly-native/TNActivityIndicator';
import TNEmptyStateView from '../truly-native/TNEmptyStateView';

// The three states a pane's content can be in besides «loaded», on the
// library's `TNEmptyStateView` and `TNActivityIndicator`. Each fills its pane.

/**
 * Nothing to show, with the next thing to do: a title, a description and, with `onAction`, an outlined button. With
 * `icon` (a Material icon name) the icon stands alone, the title kept as its accessible name (see TNEmptyStateView).
 * `busy`: the action is on its way, its wait drawn in its button, which is disabled meanwhile (one order at a time);
 * `error`: what the action met, under it (messaging program C7, owner 2026-12-11). `children`: the host's own button in
 * the action's place, for one whose look is not the library's to choose (a sign-in provider's; owner, 2026-12-22).
 *
 * @param {{title: string, description?: string, icon?: string, actionLabel?: string, actionIcon?: string,
 *     onAction?: () => void, busy?: boolean, error?: string, testID?: string,
 *     children?: React.ReactNode}} props testID default `empty-state`
 */
export const EmptyState = ({
    title,
    description,
    icon,
    actionLabel,
    actionIcon,
    onAction,
    busy = false,
    error = null,
    testID = 'empty-state',
    children,
}) => {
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
                isLoading={busy}
                emptyStateConfig={{
                    title,
                    description,
                    buttonName: onAction ? actionLabel : undefined,
                    buttonIcon: actionIcon,
                    onPress: onAction,
                    error,
                }}
            >
                {children}
            </TNEmptyStateView>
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

/**
 * A list's footer while it loads its next page: the spinner past MD3's instant wait, or, when that page failed, the
 * failure announced (`alert`) beside a Retry. The one footer of every paged list (messaging program C7, 2026-12-11).
 *
 * @param {{loadingMore?: boolean, failed?: boolean, onRetry?: () => void, failedLabel?: string,
 *     testID: string}} props `failedLabel` defaults to `global.somethingWentWrong`; the parts are
 *     `${testID}-loading-more`, `${testID}-load-more-failed` and `${testID}-retry`
 */
export const LoadMoreFooter = ({ loadingMore = false, failed = false, onRetry, failedLabel, testID }) => {
    const { colors, spacing } = useAppTheme();
    const isPastInstant = useInstantWait(loadingMore);
    if (loadingMore) {
        return (
            <View style={{ padding: spacing.x4 }} testID={`${testID}-loading-more`}>
                {isPastInstant ? (
                    <ActivityIndicator animating accessibilityLabel={localized('global.loading')} />
                ) : null}
            </View>
        );
    }
    if (!failed) return null;
    return (
        <View role="alert" style={[styles.footer, { padding: spacing.x2, gap: spacing.x2 }]}>
            <Text variant="bodyMedium" style={{ color: colors.error }} testID={`${testID}-load-more-failed`}>
                {failedLabel ?? localized('global.somethingWentWrong')}
            </Text>
            <Button mode="text" icon="refresh" onPress={onRetry} testID={`${testID}-retry`}>
                {localized('global.retry')}
            </Button>
        </View>
    );
};

const styles = StyleSheet.create({
    fill: {
        flex: 1,
    },
    // The row of the message and its Retry, wrapping on a narrow pane.
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        flexWrap: 'wrap',
    },
});
