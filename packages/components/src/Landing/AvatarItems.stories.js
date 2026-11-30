import React from 'react';

import { localized } from '../Localization/Localization';
import Pane from '../Layout/Pane';
import Panes from '../Layout/Panes';
import AvatarItem from './AvatarItem';
import AvatarItems from './AvatarItems';
import IconCards from './IconCards';
import SectionPhoto from './SectionPhoto';
import { benefitItems, inLandingLayout, MEDIA, requirementItems } from './storyMedia';

// Heading columns led by Paper's Avatar.Icon at its default size (the icon on top, then the title and the text in the
// sections' own heading), in the page's layout: as a hero-like leading column beside a photograph or cards (Layout's
// Panes: side by side where both fit, one after the other otherwise), and in a grid of one column or two
// (two where two feed columns fit the grid). The words are the customer page's own.
export default {
    title: 'packages/Landing/AvatarItems',
    decorators: [inLandingLayout],
};

// The benefits' rows as AvatarItem's words (its text is a row's description).
const benefits = () =>
    benefitItems().map((item) => ({ key: item.key, icon: item.icon, title: item.title, text: item.description }));

export const Single = () => {
    const [first] = benefits();
    return <AvatarItem icon={first.icon} title={first.title} text={first.text} testID="avatar-item" />;
};

// A picture in the avatar (Avatar.Image at Paper's default size; in a page, SectionPhotoAvatar makes it as tall as the
// section photographs): the payments section's photograph and words.
export const WithImage = () => (
    <AvatarItem
        image={MEDIA.paymentsCard}
        title={localized('customerPaymentsTitle')}
        text={localized('customerPaymentsText')}
        testID="avatar-item"
    />
);
WithImage.storyName = 'With an image';

// The leading column beside the hero's photograph.
export const BesidePhoto = () => {
    const [first] = benefits();
    return (
        <Panes align="center">
            <Pane surface={false}>
                <AvatarItem icon={first.icon} title={first.title} text={first.text} testID="avatar-item" />
            </Pane>
            <Pane surface={false}>
                <SectionPhoto photo={MEDIA.heroDelivery} />
            </Pane>
        </Panes>
    );
};
BesidePhoto.storyName = 'Beside a photo';

// The leading column beside cards (as the requirements' heading), the requirements' words.
export const BesideCards = () => {
    const items = requirementItems();
    return (
        <Panes align="center">
            <Pane surface={false}>
                <AvatarItem
                    icon={items[0].icon}
                    title={localized('customerRequirementsTitle')}
                    text={localized('customerAvailabilityText')}
                    testID="avatar-item"
                />
            </Pane>
            <Pane surface={false}>
                <IconCards items={items} />
            </Pane>
        </Panes>
    );
};
BesideCards.storyName = 'Beside cards';

export const OneColumn = () => <AvatarItems items={benefits()} columns={1} testID="avatar-items" />;
OneColumn.storyName = 'One column';

export const TwoColumns = () => <AvatarItems items={benefits()} columns={2} testID="avatar-items" />;
TwoColumns.storyName = 'Two columns';
