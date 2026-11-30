import React from 'react';

import Photo from './Photo';
import SectionPhoto from './SectionPhoto';
import { inLandingLayout, MEDIA } from './storyMedia';

// A photograph in the page's layout, in the library's 16:9 media frame: it fills its pane and scales with the window,
// cropped around its centre, never stretched, with MD3's large shape.
export default {
    title: 'packages/Landing/Photo',
    decorators: [inLandingLayout],
};

// The hero's photograph.
export const Hero = () => <Photo photo={MEDIA.heroDelivery} />;

// The benefits' photograph, as a section's aside (SectionPhoto).
export const Benefits = () => <SectionPhoto photo={MEDIA.benefitsLocal} />;
