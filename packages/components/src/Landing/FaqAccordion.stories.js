import React from 'react';

import FaqAccordion from './FaqAccordion';
import { faqItems, inLandingLayout } from './storyMedia';

// The questions in the page's layout: Paper's accordion group, one answer open at a time.
export default {
    title: 'packages/Landing/FaqAccordion',
    decorators: [inLandingLayout],
};

export const Questions = () => <FaqAccordion items={faqItems()} testID="onboarding.customer-faq" />;
