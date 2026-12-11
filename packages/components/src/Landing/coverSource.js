import { imageKitLandingSource } from '../utils';
import { CARD_MEDIA_ASPECT_RATIO } from './landingLayout';

/**
 * A landing card's picture as CardCoverImage takes it: one in ImageKit (`{path}`) cut to the cards' 2:1 frame at the
 * card's width, any other as it is.
 *
 * @param {{path: string} | {uri: string, lqipUri?: string}} cover
 * @param {number} width the card's width, in dp (useFeedColumns' `itemWidth`)
 */
export const coverSource = (cover, width) =>
    cover.path ? imageKitLandingSource(cover, width, CARD_MEDIA_ASPECT_RATIO) : cover;
