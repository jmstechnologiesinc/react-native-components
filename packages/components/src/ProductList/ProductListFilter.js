import React from 'react';
import { StyleSheet } from 'react-native';

import ScreenWrapper from '../ScreenWrapper';
import IndustryList from '../IndustryList/IndustryList';
import { SIZE_CLASS } from '../Layout/metrics';
import { useWindowSizeClass } from '../Layout/useWindowSizeClass';
import SegmentedButtonGroup from '../SegmentedButtonGroup/SegmentedButtonGroup';

const ProductListFilter = ({
    industryTitle,
    industryList,
    industryFilter,
    fulfillmentMethodTitle,
    fulfillmentMethodOptions,
    selectedFulfillmentMethod,
    onPressIndustryFilter,
    onPressFulfillmentMethodFilter,
}) => {
    // Beyond a compact window the fulfillment methods take their own width at the start, under their title (owner,
    // 2026-12-04: «put fulfillment on the left side», after a centered try). On a compact window the buttons fill the
    // width (SegmentedButtonGroup).
    const atStart = useWindowSizeClass().sizeClass !== SIZE_CLASS.COMPACT;
    return (
        // No line above the filters (owner, 2026-12-02).
        <>
            {industryList && (
                <ScreenWrapper.Section title={industryTitle} withPaddingHorizontal>
                    <IndustryList data={industryList} onPress={onPressIndustryFilter} value={industryFilter} />
                </ScreenWrapper.Section>
            )}

            {fulfillmentMethodOptions?.length > 0 && (
                <ScreenWrapper.Section title={fulfillmentMethodTitle} withPaddingHorizontal>
                    <SegmentedButtonGroup
                        data={fulfillmentMethodOptions}
                        value={selectedFulfillmentMethod}
                        onPress={onPressFulfillmentMethodFilter}
                        {...(atStart && { style: styles.atStart })}
                    />
                </ScreenWrapper.Section>
            )}
            <ScreenWrapper.Section />
        </>
    );
};

const styles = StyleSheet.create({
    atStart: { alignSelf: 'flex-start', maxWidth: '100%' },
});

export default ProductListFilter;
