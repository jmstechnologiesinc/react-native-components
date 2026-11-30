import React from 'react';

import AvatarItem from './AvatarItem';
import { useSectionPhotoHeight } from './SectionPhoto';

/**
 * A section's heading led by its picture two thirds as tall as the page's section photographs (owner, 2026-11-30):
 * AvatarItem with the `photo` at two thirds of `useSectionPhotoHeight`, so it grows and shrinks with the page. A piece
 * of its own because that height is the width of the page's Body, which only a component rendered inside the page can
 * read.
 *
 * @param {{photo: {source: object}, title: string, text?: string, testID?: string}} props
 */
const SectionPhotoAvatar = ({ photo, title, text, testID }) => (
    <AvatarItem image={photo} size={(useSectionPhotoHeight() * 2) / 3} title={title} text={text} testID={testID} />
);

export default SectionPhotoAvatar;
