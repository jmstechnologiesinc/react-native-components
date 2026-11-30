import React from 'react';

import { localized } from '../Localization/Localization';
import SectionHeading from './SectionHeading';
import { inLandingLayout } from './storyMedia';

// A section's heading in the page's layout: MD3's headline and the intro at a paragraph's width.
export default {
    title: 'packages/Landing/SectionHeading',
    decorators: [inLandingLayout],
};

export const WithIntro = () => (
    <SectionHeading title={localized('customerPaymentsTitle')} intro={localized('customerPaymentsText')} />
);

export const TitleOnly = () => <SectionHeading title={localized('customerBenefitsTitle')} />;
