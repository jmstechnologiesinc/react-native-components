import React, { useCallback } from 'react';

import { SectionList, StyleSheet, View } from 'react-native';

import { ActivityIndicator, Button, Text } from 'react-native-paper';

import { LAYOUT_MODE } from '../consts';
import ListSubheader from '../List/ListSubheader';
import ScreenWrapper from '../ScreenWrapper';
import TNEmptyStateView from '../truly-native/TNEmptyStateView';
import { localized } from '../Localization/Localization';
import { appTheme, useAppTheme } from '../Theme/appTheme';
import { useInstantWait } from '../useInstantWait';

import { USER_ROLES } from '@jmstechnologiesinc/user';

import { ORDER_LIST_FILTERS } from './utils';

const keyExtractor = (order) => `order-list-${order.id}`;

// ADR-0017 §5.4 — «sin cadenas mágicas».
//
// The empty state was a five-deep nested ternary over `role` and a
// `statusFilter` compared against the bare literal `'active'`, with `localized`
// called TWICE on every branch — once inside, once around — so every string
// was looked up, then looked up again with itself as the key. The second
// lookup always missed and returned its argument, which is the only reason it
// rendered at all.
//
// A table says the same thing and can be read: a role and a filter choose a
// pair of keys. The filter is a named constant (`ORDER_LIST_FILTERS.active`)
// shared with `utils.js`, so the string exists in one place, and a role with
// no entry falls back to the customer's copy instead of to an accidental
// branch.
const EMPTY_STATE = {
    [USER_ROLES.vendor]: {
        [ORDER_LIST_FILTERS.active]: { title: 'noNewOrders', description: 'ordersWillBeListReceives' },
        [ORDER_LIST_FILTERS.history]: { title: 'noRecentOrders', description: 'ordersWillBeListFulfills' },
    },
    [USER_ROLES.driver]: {
        [ORDER_LIST_FILTERS.active]: { title: 'noDeliveries', description: 'deliveriesWillBeListPlaces' },
        [ORDER_LIST_FILTERS.history]: { title: 'noDeliveries', description: 'deliveriesWillBeListPlaces' },
    },
    [USER_ROLES.customer]: {
        [ORDER_LIST_FILTERS.active]: { title: 'noOrders', description: 'noOrdersPlacedMessage' },
        [ORDER_LIST_FILTERS.history]: { title: 'noOrders', description: 'noOrdersPlacedMessage' },
    },
};

const emptyStateConfig = (role, statusFilter) => {
    const byFilter = EMPTY_STATE[role] || EMPTY_STATE[USER_ROLES.customer];
    const keys = byFilter[statusFilter] || byFilter[ORDER_LIST_FILTERS.active];
    return { title: localized(keys.title), description: localized(keys.description) };
};

// An order is a simple row and each group has its subheader: no dividers between them (MD3 limits dividers to
// uncontained or complex lists, m3.material.io/components/lists/guidelines).
//
// A paged history (`hasMore`/`loadingMore`/`loadMoreFailed`/`onLoadMore`, the host's cursor, as DataTableList takes
// it): the next page loads as the person scrolls near the end (React Native's `onEndReached`), its wait in the footer,
// and a failed page says so there beside a Retry; nothing loads by itself after a failure.
const OrderSectionList = ({
    data,
    renderItem,
    listHeaderComponent,
    listSubheaderStyle,
    layoutMode,
    statusFilter,
    role,
    hasMore = false,
    loadingMore = false,
    loadMoreFailed = false,
    onLoadMore,
}) => {
    const { colors, spacing } = useAppTheme();
    // The next page's indicator only past MD3's instant wait (m3.material.io, Loading indicator › Usage).
    const isLoadingMorePastInstant = useInstantWait(loadingMore);
    const onEndReached = useCallback(() => {
        if (hasMore && !loadingMore && !loadMoreFailed) onLoadMore?.();
    }, [hasMore, loadMoreFailed, loadingMore, onLoadMore]);

    let footer = null;
    if (loadingMore) {
        footer = (
            <View style={{ padding: spacing.x4 }} testID="order-list-loading-more">
                {isLoadingMorePastInstant ? (
                    <ActivityIndicator animating accessibilityLabel={localized('global.loading')} />
                ) : null}
            </View>
        );
    } else if (loadMoreFailed) {
        footer = (
            <View role="alert" style={[styles.footer, { padding: spacing.x2, gap: spacing.x2 }]}>
                <Text variant="bodyMedium" style={{ color: colors.error }} testID="order-list-load-more-failed">
                    {localized('global.somethingWentWrong')}
                </Text>
                <Button mode="text" icon="refresh" onPress={onLoadMore} testID="order-list-retry">
                    {localized('global.retry')}
                </Button>
            </View>
        );
    }

    return (
        <SectionList
            keyExtractor={keyExtractor}
            sections={data}
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            ListHeaderComponent={listHeaderComponent}
            ListFooterComponent={footer}
            onEndReached={onEndReached}
            onEndReachedThreshold={0.5}
            renderSectionHeader={({ section: { title } }) =>
                title !== null ? (
                    <ListSubheader
                        style={[
                            {
                                backgroundColor: appTheme.colors.background,
                            },
                            listSubheaderStyle,
                        ]}
                    >
                        {title}
                    </ListSubheader>
                ) : null
            }
            renderItem={renderItem}
            ListEmptyComponent={
                <ScreenWrapper.Container style={{ flex: 1 }}>
                    <TNEmptyStateView
                        titleVariant={layoutMode === LAYOUT_MODE.landscape ? 'titleLarge' : undefined}
                        emptyStateConfig={emptyStateConfig(role, statusFilter)}
                    />
                </ScreenWrapper.Container>
            }
        />
    );
};

const styles = StyleSheet.create({
    // DataTableList's footer: the row of the message and the Retry.
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        flexWrap: 'wrap',
    },
});

export default OrderSectionList;
