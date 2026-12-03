import React from 'react';

import { Divider, HelperText } from 'react-native-paper';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';
import Accounting from '../Accounting/Accounting';
import { appTheme } from '../Theme/appTheme';

const CheckoutSummary = ({ netFeeList = [], termsAndConditions }) => {
    if (!netFeeList.length) return null;

    return (
        <>
            <Divider style={{ marginTop: appTheme.spacing.x4 }} />
            <ScreenWrapper.Section>
                <Accounting feeList={netFeeList} style={{ marginTop: appTheme.spacing.x4 }} />
            </ScreenWrapper.Section>
            {termsAndConditions && (
                <ScreenWrapper.Section>
                    <HelperText>{localized(termsAndConditions)}</HelperText>
                </ScreenWrapper.Section>
            )}
        </>
    );
};

export default CheckoutSummary;
