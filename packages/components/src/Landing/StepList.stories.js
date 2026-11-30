import React from 'react';

import Pane from '../Layout/Pane';
import Panes from '../Layout/Panes';
import { localized } from '../Localization/Localization';
import SectionHeading from './SectionHeading';
import SectionPhoto from './SectionPhoto';
import SectionStack from './SectionStack';
import StepList from './StepList';
import { inLandingLayout, MEDIA, stepItems } from './storyMedia';

// The customer's getting-started steps in the page's layout: alone, and in their section beside the photograph (side by
// side from MD3's expanded window up, one after the other on narrower windows).
export default {
    title: 'packages/Landing/StepList',
    decorators: [inLandingLayout],
};

export const Steps = () => <StepList items={stepItems()} testID="onboarding.customer-steps" />;

export const InSection = () => (
    <Panes align="center">
        <Pane surface={false}>
            <SectionStack>
                <SectionHeading title={localized('customerStepsTitle')} />
                <StepList items={stepItems()} testID="onboarding.customer-steps" />
            </SectionStack>
        </Pane>
        <Pane surface={false}>
            <SectionPhoto photo={MEDIA.stepsPhone} />
        </Pane>
    </Panes>
);
