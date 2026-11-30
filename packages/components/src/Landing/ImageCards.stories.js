import React from 'react';

import ImageCards from './ImageCards';
import { inLandingLayout, serviceCards } from './storyMedia';

// Image cards in the page's layout: the customer's services, compact (four in a row on a desktop, two by two on a
// tablet, one column on a phone).
export default {
    title: 'packages/Landing/ImageCards',
    decorators: [inLandingLayout],
};

export const Compact = () => <ImageCards items={serviceCards()} compact testID="onboarding.customer-cards" />;

// The same cards at a fixed pane's width.
export const FixedPane = () => <ImageCards items={serviceCards()} testID="onboarding.customer-cards" />;
