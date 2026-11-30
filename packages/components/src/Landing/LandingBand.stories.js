import React from 'react';

import Pane from '../Layout/Pane';
import Panes from '../Layout/Panes';
import { localized } from '../Localization/Localization';
import { SURFACE_TONES } from '../tones';
import IconCards from './IconCards';
import IconList from './IconList';
import LandingBand from './LandingBand';
import SectionHeading from './SectionHeading';
import SectionPhoto from './SectionPhoto';
import SectionStack from './SectionStack';
import StepList from './StepList';
import { benefitItems, MEDIA, onPageScreen, requirementItems, stepItems } from './storyMedia';

// A full-width band on each MD3 surface container role, between two bands on the page's surface: its color spans the
// window, its content keeps the page's frame and the theme's onSurface / onSurfaceVariant.
export default {
    title: 'packages/Landing/LandingBand',
    decorators: [onPageScreen],
    // Edge to edge: a band's color spans the window, as a host shows a screen (no Storybook frame around it).
    parameters: { layout: 'fullscreen' },
};

const Bands = ({ tone }) => (
    <>
        <LandingBand>
            <Panes align="center">
                <Pane surface={false}>
                    <SectionPhoto photo={MEDIA.benefitsLocal} />
                </Pane>
                <Pane surface={false}>
                    <SectionStack>
                        <SectionHeading title={localized('customerBenefitsTitle')} />
                        <IconList items={benefitItems()} columns={1} />
                    </SectionStack>
                </Pane>
            </Panes>
        </LandingBand>
        <LandingBand tone={tone}>
            <Panes align="center">
                <Pane surface={false}>
                    <SectionStack>
                        <SectionHeading title={localized('customerStepsTitle')} />
                        <StepList items={stepItems()} />
                    </SectionStack>
                </Pane>
                <Pane surface={false}>
                    <SectionPhoto photo={MEDIA.stepsPhone} />
                </Pane>
            </Panes>
        </LandingBand>
        <LandingBand>
            <Panes align="center">
                <Pane surface={false}>
                    <SectionHeading
                        title={localized('customerRequirementsTitle')}
                        intro={localized('customerAvailabilityText')}
                    />
                </Pane>
                <Pane surface={false}>
                    <IconCards items={requirementItems()} />
                </Pane>
            </Panes>
        </LandingBand>
    </>
);

export const SurfaceContainerLow = () => <Bands tone={SURFACE_TONES.surfaceContainerLow} />;

export const SurfaceContainer = () => <Bands tone={SURFACE_TONES.surfaceContainer} />;

export const SurfaceContainerHigh = () => <Bands tone={SURFACE_TONES.surfaceContainerHigh} />;
