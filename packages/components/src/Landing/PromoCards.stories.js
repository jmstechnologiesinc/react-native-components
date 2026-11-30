import React from 'react';

import PromoCards from './PromoCards';
import { inLandingLayout, partnerCards } from './storyMedia';

// Promotional cards in the page's layout: the partner doors (cover, title, text, filled action), side by side where
// two fixed panes fit.
export default {
    title: 'packages/Landing/PromoCards',
    decorators: [inLandingLayout],
};

export const PartnerDoors = () => <PromoCards items={partnerCards()} testID="onboarding.customer-promo" />;
