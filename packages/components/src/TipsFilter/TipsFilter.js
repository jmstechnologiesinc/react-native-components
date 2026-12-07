import React from 'react';

import { Divider, Text } from 'react-native-paper';
import ScreenWrapper from '../ScreenWrapper';
import { localized } from '../Localization/Localization';
import ChipList from '../ChipList/ChipList';
import { appTheme } from '../Theme/appTheme';

// `isDisabled` keeps the tip as chosen while the order it belongs to is on its way (owner, 2026-12-06).
const TipsFilter = ({ options, description, selectedTipsPercentIndex, isDisabled, onTipsPercentPress }) => {
    return options?.length ? (
        <>
            <Divider style={{ marginTop: appTheme.spacing.x2 }} />
            <ScreenWrapper.Section title={localized('tips')} withPaddingHorizontal>
                {description ? <Text>{description}</Text> : null}
            </ScreenWrapper.Section>
            <ScreenWrapper.Section withPaddingHorizontal>
                <ChipList
                    options={options.map((item) => item.formattedValue)}
                    currentIndex={selectedTipsPercentIndex}
                    isDisabled={isDisabled}
                    onPress={onTipsPercentPress}
                />
            </ScreenWrapper.Section>
        </>
    ) : null;
};

export default TipsFilter;
