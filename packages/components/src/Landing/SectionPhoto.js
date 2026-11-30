import React from 'react';

import { usePaneSplit } from '../Layout/Panes';
import { MEDIA_ASPECT_RATIO } from './landingLayout';
import Photo from './Photo';

// A section beside its photograph: two equal panes (Layout's Panes with two weight-1 children).
const SECTION_PANES = Object.freeze([Object.freeze({}), Object.freeze({})]);

/**
 * The height of a section's photograph (SectionPhoto) in a pane `columnWidth` wide: the pane's whole width (the page's
 * `Body` owns the margin, so the photograph has no inset of its own), in the library's 16:9 media frame.
 *
 * @param {number} columnWidth
 * @returns {number}
 */
export const sectionPhotoHeight = (columnWidth) => columnWidth / MEDIA_ASPECT_RATIO;

/**
 * How tall a section's photograph is where it is read (owner, 2026-11-30: a picture avatar as tall as the page's
 * section photographs): in one of two equal panes where Layout stands them side by side, across the width given where
 * it stacks them (`usePaneSplit`). Read inside the page's Body, as every Layout width.
 *
 * @returns {number}
 */
export const useSectionPhotoHeight = () => sectionPhotoHeight(usePaneSplit(SECTION_PANES).widths[1]);

/**
 * A section's photograph (`{source}` from the host's media): Photo in the library's 16:9 media frame, across the pane
 * that holds it.
 *
 * @param {{photo: {source: object}}} props
 */
const SectionPhoto = ({ photo }) => <Photo photo={photo} />;

export default SectionPhoto;
