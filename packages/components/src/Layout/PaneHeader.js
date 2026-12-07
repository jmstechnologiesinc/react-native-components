import React, { useMemo } from 'react';
import { View } from 'react-native';

import { Appbar, Text } from 'react-native-paper';

import { localized } from '../Localization/Localization';
import { useAppTheme } from '../Theme/appTheme';

import { usePaneSurfaceColor } from './Pane';
import { usePaneContext } from './PaneContext';

/**
 * @typedef {object} PaneAction
 * @property {string} icon MaterialCommunityIcons name
 * @property {string} label the accessible name (an icon button always carries one)
 * @property {() => void} onPress
 * @property {boolean} [disabled]
 * @property {string} [testID]
 */

/**
 * The system's one top app bar (owner, 2026-12-04: one bar for every pane and screen, its geometry the layout's, not
 * each caller's): MD3's small app bar on Paper's `Appbar`, flat on the surface it stands on.
 *
 * - Its title is Paper's `Appbar.Content`, a direct child of the bar, so Paper spaces it: 16 dp from the bar's edge
 *   without a leading icon (the bar's 4 dp padding and the content's 12 dp, as Compose Material 3's TopAppBar:
 *   `TopAppBarHorizontalPadding` 4 dp, its title at 16 dp), and Paper's own place after a leading icon. A subtitle
 *   goes inside that title (Paper's `title` takes an element; its own `subtitle` is deprecated in v5), MD3's small
 *   title (`titleLarge`) over `bodySmall` in `onSurfaceVariant`, both starting where the title does.
 * - Its color is the surface it stands on (`usePaneSurfaceColor`: its pane's, else the window's), given to Paper as
 *   the theme's `surface`, the role Appbar paints flat: MD3 app bars «should initially be the same color as the
 *   background, then fill with a contrasting color on scroll» (m3 app bars › Scrolling); a `style` color would also
 *   override Paper's scrolled container. In a sheet, the sheet's own color shows through.
 * - At the top of a window (`statusBarHeight` given, the screen's own header) it is Paper's `Appbar.Header`, which
 *   clears the status bar and the safe area's sides from the insets its place is given; inside a pane it is `Appbar`,
 *   the layout having cleared them.
 * - Leading: `leading` when given (`null` for none: the caller decides, as a navigator's header does), else a back
 *   arrow for `onBack`, else the enclosing PaneLayout's (single-pane windows, detail pane).
 * - Trailing: `actions`, then `trailing`, then what the layout adds by itself: the button that opens L3's collapsed
 *   supporting pane (detail pane), exposing the sheet's open state (`aria-expanded`, the layout's `supportingOpen`),
 *   and the close button of a pane shown in that modal side sheet. L2B's supporting pane is always on screen (beside,
 *   below, or in a standard bottom sheet its handle expands), so it needs neither.
 *
 * @param {{title: string, subtitle?: string, onTitlePress?: () => void, leading?: ?React.ReactElement,
 *     onBack?: () => void, actions?: PaneAction[], trailing?: React.ReactNode, statusBarHeight?: number,
 *     mode?: 'small' | 'center-aligned' | 'medium' | 'large', backLabel?: string, showSupportingLabel?: string,
 *     closeLabel?: string, transparent?: boolean, testID?: string}} props labels default to `global.back`,
 *     `global.showSidePanel` and `global.close`; `onBack` shows the back arrow on any window (the layout's own
 *     appears only on single-pane windows); `mode` is MD3's app bar type, `small` unless a screen's hierarchy calls
 *     for another (owner, 2026-12-04); `transparent` draws no container, for a bar over media until its content
 *     scrolls under it (m3 top app bar: «On scroll, apply a fill color to separate from body content»; the store's
 *     photo, owner 2026-12-04)
 */
const PaneHeader = ({
    title,
    subtitle,
    onTitlePress,
    leading,
    onBack,
    actions = [],
    trailing,
    statusBarHeight,
    mode = 'small',
    backLabel,
    showSupportingLabel,
    closeLabel,
    transparent = false,
    testID = 'pane-header',
}) => {
    const { colors } = useAppTheme();
    const pane = usePaneContext();
    const paneSurfaceColor = usePaneSurfaceColor();
    const surface = pane.inSheet || transparent ? 'transparent' : paneSurfaceColor;
    const barTheme = useMemo(() => ({ colors: { surface } }), [surface]);
    const back = onBack ?? pane.onBack;

    const backAction = back ? (
        <Appbar.BackAction
            accessibilityLabel={backLabel ?? localized('global.back')}
            onPress={back}
            testID={`${testID}-back`}
        />
    ) : null;
    const titleContent = subtitle ? (
        <View>
            <Text variant="titleLarge" numberOfLines={1} accessibilityRole="header" style={{ color: colors.onSurface }}>
                {title}
            </Text>
            <Text variant="bodySmall" numberOfLines={1} style={{ color: colors.onSurfaceVariant }}>
                {subtitle}
            </Text>
        </View>
    ) : (
        title
    );

    const atWindowTop = statusBarHeight !== undefined;
    const Bar = atWindowTop ? Appbar.Header : Appbar;
    const windowTopProps = atWindowTop ? { statusBarHeight, elevated: false } : null;

    // MD3's small app bar by default on every platform (Paper's Appbar.Header would center its title on iOS).
    return (
        <Bar testID={testID} theme={barTheme} mode={mode} {...windowTopProps}>
            {leading === undefined ? backAction : leading}
            <Appbar.Content title={titleContent} onPress={onTitlePress} />
            {actions.map((action) => (
                <Appbar.Action
                    key={action.label}
                    icon={action.icon}
                    accessibilityLabel={action.label}
                    disabled={action.disabled}
                    onPress={action.onPress}
                    testID={action.testID}
                />
            ))}
            {trailing}
            {pane.onShowSupporting ? (
                <Appbar.Action
                    icon="dock-right"
                    accessibilityLabel={showSupportingLabel ?? localized('global.showSidePanel')}
                    // The toggle tells whether the sheet it opens is open (WAI-ARIA disclosure; CH-36, F-34).
                    aria-expanded={Boolean(pane.supportingOpen)}
                    onPress={pane.onShowSupporting}
                    testID={`${testID}-show-supporting`}
                />
            ) : null}
            {pane.onCloseSheet ? (
                <Appbar.Action
                    icon="close"
                    accessibilityLabel={closeLabel ?? localized('global.close')}
                    onPress={pane.onCloseSheet}
                    testID={`${testID}-close`}
                />
            ) : null}
        </Bar>
    );
};

export default PaneHeader;
