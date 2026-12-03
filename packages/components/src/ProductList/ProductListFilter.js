import React from 'react';

import ScreenWrapper from '../ScreenWrapper';
import IndustryList from '../IndustryList/IndustryList';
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
                    />
                </ScreenWrapper.Section>
            )}
            <ScreenWrapper.Section />
        </>
    );
};

export default ProductListFilter;
