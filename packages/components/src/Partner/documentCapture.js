import { isPdfAsset } from '../ImagePicker/utils';

/**
 * How one version of a document is taken, as the server says it (a checklist item's `capture`, K-32): one photo, or
 * the front and then the back; where `pdf`, a PDF instead, which is the whole document on its own. `pages` is what the
 * partner has taken and not sent yet, by page: a page not taken (or removed) is `null` while a later one is there, so
 * the back stays the back. These rules are the capture's, shared by the pages that take it (DocumentCaptureSlots) and
 * the host that sends it.
 */

/** The number of pages a capture asks for: 2 for a two-sided document, else 1. */
export const pageCountOf = (capture) => (capture?.pages === 2 ? 2 : 1);

/** Whether what was taken is a PDF, the whole document on its own. */
export const isPdfCapture = (pages = []) => pages.length === 1 && isPdfAsset(pages[0]);

/** Whether every page the capture asks for is there (or a PDF), so it can be sent. */
export const isCaptureComplete = (capture, pages = []) =>
    isPdfCapture(pages) || (pages.length === pageCountOf(capture) && pages.every(Boolean));

// No trailing gap, and no pages at all when none is left: an empty capture is `[]`.
const trimmed = (pages) => {
    const last = pages.reduce((found, page, index) => (page ? index : found), -1);
    return pages.slice(0, last + 1);
};

/** The pages once `asset` is taken for page `index`: a PDF is the document alone, and a photo after one starts over. */
export const pagesWith = (pages = [], index, asset) => {
    if (isPdfAsset(asset)) return [asset];
    const next = isPdfCapture(pages) ? [] : [...pages];
    next[index] = asset;
    return Array.from(next, (page) => page ?? null);
};

/** The pages once page `index` is removed. */
export const pagesWithout = (pages = [], index) => trimmed(pages.map((page, at) => (at === index ? null : page)));
