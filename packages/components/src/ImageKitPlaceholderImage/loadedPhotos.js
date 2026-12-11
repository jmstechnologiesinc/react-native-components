// The public photos already loaded, each one's last URL, so one drawn again (its list laid out in other columns, a row
// scrolled back to, a rotated phone) shows at once instead of loading from its blur again: Coil's «Using a Memory Cache
// Key as a Placeholder» (coil-kt.github.io/coil/recipes), the same photo loaded at another size standing in for it. A
// photo is known by its loading placeholder's URL: its path and its cut, whatever the size it is drawn at. One with no
// placeholder (a document, a signed URL) is never kept.
const loadedPhotos = new Map();

/** The last URL the photo of this placeholder loaded from; none if it has not loaded yet. */
export const loadedPhotoOf = (placeholderUri) => (placeholderUri ? loadedPhotos.get(placeholderUri) : undefined);

/** Keeps the URL the photo of this placeholder has loaded from. */
export const keepLoadedPhoto = (placeholderUri, uri) => {
    if (placeholderUri && uri) loadedPhotos.set(placeholderUri, uri);
};
