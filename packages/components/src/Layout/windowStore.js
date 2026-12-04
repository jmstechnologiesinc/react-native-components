import { Dimensions } from 'react-native';

// The window as an external store (`useWindowSize`): React Native's Dimensions, which a native rotation or resize
// updates. The web twin (windowStore.web.js) reads the browser's viewport in the frame it is laid out.
export const subscribe = (onChange) => {
    const subscription = Dimensions.addEventListener('change', onChange);
    return () => subscription.remove();
};
export const getWindow = () => Dimensions.get('window');
