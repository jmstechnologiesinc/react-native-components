import React from 'react';

import Pane from '../Layout/Pane';
import Panes from '../Layout/Panes';
import { localized } from '../Localization/Localization';
import FaqAccordion from './FaqAccordion';
import IconCards from './IconCards';
import IconList from './IconList';
import SectionHeading from './SectionHeading';
import SectionPhoto from './SectionPhoto';
import SectionPhotoAvatar from './SectionPhotoAvatar';
import SectionStack from './SectionStack';
import StepList from './StepList';
import { benefitItems, faqItems, inLandingLayout, MEDIA, requirementItems, stepItems } from './storyMedia';

// A section composed from its pieces, in each arrangement the pages use: a photograph at its start or its end, points in
// cards beside the heading, a picture avatar, the questions across the page. Beside one another (Layout's Panes) from
// MD3's expanded window up; on a narrower window one under the other in the order written.
export default {
    title: 'packages/Landing/SectionStack',
    decorators: [inLandingLayout],
};

export const PhotoAtStart = () => (
    <Panes align="center">
        <Pane surface={false}>
            <SectionPhoto photo={MEDIA.benefitsLocal} />
        </Pane>
        <Pane surface={false}>
            <SectionStack>
                <SectionHeading title={localized('customerBenefitsTitle')} />
                <IconList items={benefitItems()} columns={1} testID="onboarding.customer-list" />
            </SectionStack>
        </Pane>
    </Panes>
);

export const PhotoAtEnd = () => (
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

export const CardsBeside = () => (
    <Panes align="center">
        <Pane surface={false}>
            <SectionHeading
                title={localized('customerRequirementsTitle')}
                intro={localized('customerAvailabilityText')}
            />
        </Pane>
        <Pane surface={false}>
            <IconCards items={requirementItems()} testID="onboarding.customer-requirements" />
        </Pane>
    </Panes>
);

export const PictureAvatar = () => (
    <SectionStack>
        <SectionPhotoAvatar
            photo={MEDIA.paymentsCard}
            title={localized('customerPaymentsTitle')}
            text={localized('customerPaymentsText')}
        />
    </SectionStack>
);

// The questions across the page's full width.
export const Questions = () => (
    <SectionStack>
        <SectionHeading title={localized('customerFaqTitle')} />
        <FaqAccordion items={faqItems()} testID="onboarding.customer-faq" />
    </SectionStack>
);
