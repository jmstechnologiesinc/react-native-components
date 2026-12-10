import React from 'react';

import { VENDOR_INDUSTRIES_MAPPING } from '@jmstechnologiesinc/vendor';

import ChipList from '../ChipList/ChipList';
import { localized } from '../Localization/Localization';

// Each chip leads with its industry's system icon (VENDOR_INDUSTRIES_MAPPING `icon`): MD3 chips «use a system icon to
// help identify a chip's category» (m3 chips guidelines).
const IndustryList = ({ data, value, onPress }) => (
    <ChipList
        options={data.map((item) => localized(VENDOR_INDUSTRIES_MAPPING[item].title))}
        icons={data.map((item) => VENDOR_INDUSTRIES_MAPPING[item].icon)}
        currentIndex={data.indexOf(value)}
        onPress={(index) => onPress(data[index])}
    />
);

export default IndustryList;
