import * as JMSList from '../List/List';
import { appTheme } from '../Theme/appTheme';

import { calculatableAccoutingList } from '@jmstechnologiesinc/cart';
import { localized } from '../Localization/Localization';

// A fee's label: its key localized, a parameter kept as given («platformCommission(0%)»). Also the checkout summary's.
export const localizeWithParam = (title) => {
    const regex = /^(\w+)\((.+)\)$/;
    const match = title?.match(regex);
    if (match) {
        const key = match[1];
        const param = match[2];
        return `${localized(key)}(${param})`;
    } else {
        return localized(title);
    }
};
const Accounting = ({ feeList }) => {
    if (!feeList?.length) {
        return null;
    }

    const results = [];

    for (const feeItem of calculatableAccoutingList(feeList)) {
        const styles =
            feeItem.id === 'total'
                ? {
                      titleVariant: 'headlineSmall',
                      metaTitleVariant: 'labelLarge',
                      titleStyle: { color: appTheme.colors.onSurfaceVariant },
                      metaTitleStyle: {
                          color: appTheme.colors.onSurface,
                          lineHeight: appTheme.fonts.titleLarge.lineHeight,
                          fontSize: appTheme.fonts.titleLarge.fontSize,
                      },
                  }
                : {
                      style: { paddingVertical: 0 },
                      titleStyle: { color: appTheme.colors.onSurface },
                  };

        results.push(
            <JMSList.Item
                key={feeItem.id}
                title={localizeWithParam(feeItem.label)}
                description={feeItem.description}
                metaTitle={feeItem.formattedValue}
                {...styles}
            />
        );
    }

    return results;
};

export default Accounting;
