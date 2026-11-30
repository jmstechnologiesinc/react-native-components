import React from 'react';

import { SURFACE_TONES } from '../tones';
import ClosingInvitation from './ClosingInvitation';
import { closingProps, inLandingLayout } from './storyMedia';

// The closing invitation in the page's layout: the words and the action side by side from MD3's expanded window up,
// the action under the words on narrower windows; on the surface container (restrained) or the high one (more
// emphasis), MD3's surface roles for a large container.
export default {
    title: 'packages/Landing/ClosingInvitation',
    decorators: [inLandingLayout],
};

export const CreateAccount = () => <ClosingInvitation {...closingProps()} />;

export const OnSurfaceContainerHigh = () => (
    <ClosingInvitation {...closingProps()} tone={SURFACE_TONES.surfaceContainerHigh} />
);
