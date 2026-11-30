import React from 'react';

import IconList from './IconList';
import { benefitItems, inLandingLayout } from './storyMedia';

// Paper's rows with their icon in the page's layout: one under the other, or as a feed where they fit.
export default {
    title: 'packages/Landing/IconList',
    decorators: [inLandingLayout],
};

// The benefits, one under the other (`columns: 1`).
export const OneColumn = () => <IconList items={benefitItems()} columns={1} testID="onboarding.customer-list" />;

// The benefits as a feed: side by side where feed columns fit.
export const Feed = () => <IconList items={benefitItems()} testID="onboarding.customer-list" />;
