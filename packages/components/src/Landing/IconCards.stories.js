import React from 'react';

import IconCards from './IconCards';
import { inLandingLayout, requirementItems } from './storyMedia';

// Points as Paper's outlined cards with Card.Title at its defaults (the icon, the title, the text), in the page's layout.
export default {
    title: 'packages/Landing/IconCards',
    decorators: [inLandingLayout],
};

export const Requirements = () => <IconCards items={requirementItems()} testID="icon-cards" />;
