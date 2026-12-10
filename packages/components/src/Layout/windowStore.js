import { Dimensions } from 'react-native';

import { createWindowStore } from './createWindowStore';

// The window as an external store (`useWindowSize`): React Native's Dimensions, which a native rotation or resize
// updates. Dimensions also sends its `change` event with the window's size unchanged (a font scale or a screen-only
// change), which the shared store drops, as the web twin (windowStore.web.js) does for its repeated observations.
export const { getWindow, subscribe } = createWindowStore(
    () => Dimensions.get('window'),
    (onChange) => {
        const subscription = Dimensions.addEventListener('change', onChange);
        return () => subscription.remove();
    }
);
