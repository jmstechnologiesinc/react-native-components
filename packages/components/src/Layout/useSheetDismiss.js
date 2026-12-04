import { useEffect, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';

import { isWeb } from '../accessibility';
import { useModalFocus } from '../useModalFocus';

/**
 * The dismiss contract of a modal sheet. On the web: `useModalFocus` (focus in, Tab trapped, Esc
 * dismisses, focus back to the opener); the returned callback ref goes on the sheet's surface. On
 * Android: the hardware back button dismisses the open sheet. Elsewhere nothing.
 *
 * The back button listener is added once per opening and calls the latest `onDismiss` (a ref, as
 * `useModalFocus` keeps it): a host passing a new callback on every render does not re-subscribe it,
 * which would move it ahead of handlers added since, so the order of open layers stays the order they
 * opened in (F-32). Without `onDismiss` the press goes on to the next handler.
 *
 * @param {{visible: boolean, onDismiss?: () => void}} options
 * @returns {?((node: any) => void)} the ref for the sheet's surface on the web, else undefined
 */
export const useSheetDismiss = ({ visible, onDismiss }) => {
    const web = isWeb();
    const ref = useModalFocus({ visible: Boolean(visible) && web, onDismiss });
    const onDismissRef = useRef(onDismiss);
    onDismissRef.current = onDismiss;

    useEffect(() => {
        if (!visible || Platform.OS !== 'android') return undefined;
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            if (!onDismissRef.current) return false;
            onDismissRef.current();
            return true;
        });
        return () => subscription.remove();
    }, [visible]);

    return web ? ref : undefined;
};

export default useSheetDismiss;
