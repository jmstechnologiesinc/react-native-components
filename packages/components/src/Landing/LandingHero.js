import React, { Children, createContext, isValidElement, useContext, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { HeaderHeightContext } from '@react-navigation/elements';
import { Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAvailableWidth } from '../Layout/LayoutContext';
import Pane from '../Layout/Pane';
import Panes, { usePaneSplit } from '../Layout/Panes';
import { useWindowSizeClass } from '../Layout/useWindowSizeClass';
import { heroPhotoAspectRatio, useLandingLayout } from './landingLayout';
import Photo from './Photo';

// The hero's two panes: the main column takes two fifths of the room, the aside three (Daxir decision, 2026-11-29).
const HERO_PANES = Object.freeze([Object.freeze({ weight: 2 }), Object.freeze({ weight: 3 })]);

// Whether the hero's two panes stand side by side, for the parts that change with it (headline size, photo frame),
// and whether the host's logo stands over the hero, which centres the headline under it in one column.
const HeroContext = createContext({ sideBySide: false, withLogo: false });

/** The leading pane's content: the host's logo, headline and sign-in, one under the other. */
const Main = ({ children }) => {
    const layout = useLandingLayout();
    return <View style={{ gap: layout.heroGap }}>{children}</View>;
};

/**
 * The trailing pane's content: whatever the host puts beside the main column (a photograph, an avatar). Side by side it
 * keeps the top of the row, level with the main column (`align="start"`), or stands level with the middle of the main
 * column (`align="center"`) — the alignments Layout's `Panes` offers.
 *
 * @param {{align?: 'start' | 'center', children: React.ReactNode}} props `align` is read by LandingHero
 */
const Aside = ({ children }) => children;

/**
 * The host's logo, given its size as Paper's Card.Title gives its `left`: `children({ size })`. Beside the aside it
 * stands on the leading edge at `heroLogoSize`; in one column it is centred at `heroLogoSizeStacked`, as the app's
 * welcome drew it (owner, 2026-11-30). It stands apart from the headline under it (`heroLogoBottom`).
 *
 * @param {{children: (props: {size: number}) => React.ReactNode}} props
 */
const Logo = ({ children }) => {
    const { sideBySide } = useContext(HeroContext);
    const layout = useLandingLayout();
    return (
        <View style={[sideBySide ? styles.start : styles.center, { paddingBottom: layout.heroLogoBottom }]}>
            {children({ size: sideBySide ? layout.heroLogoSize : layout.heroLogoSizeStacked })}
        </View>
    );
};

/**
 * The page's headline and, when the host gives it, what it offers, at most a paragraph wide: displayMedium where the
 * panes stand side by side, displaySmall stacked. In one column under the host's centred logo it is centred too, so
 * the logo, the words and the form share one axis (owner, 2026-12-13); otherwise it keeps the leading edge.
 *
 * `ref` is the title's, the page's heading, which takes the focus from script when the host changes what the page is
 * for (WCAG 2.2 SC 2.4.3; owner, 2026-12-22). The heading is the view around the words: Paper's Text gives its host no
 * element to focus.
 *
 * @param {{title: string, text?: string, ref?: React.Ref<View>}} props
 */
const Headline = ({ title, text, ref }) => {
    const { sideBySide, withLogo } = useContext(HeroContext);
    const layout = useLandingLayout();
    const centred = withLogo && !sideBySide;
    const textStyle = centred ? styles.textCentred : null;
    return (
        <View style={[{ gap: layout.heroGap, maxWidth: layout.textWidth }, centred ? styles.center : null]}>
            <View ref={ref} tabIndex={-1} accessible accessibilityRole="header">
                <Text variant={sideBySide ? 'displayMedium' : 'displaySmall'} style={textStyle}>
                    {title}
                </Text>
            </View>
            {text ? (
                <Text variant="bodyLarge" style={textStyle}>
                    {text}
                </Text>
            ) : null}
        </View>
    );
};

/**
 * The sign-in (the host's service choice and form), its parts 8 dp apart: across the column's whole width on every
 * window (owner, 2026-12-11).
 */
const SignIn = ({ children }) => {
    const layout = useLandingLayout();
    return <View style={{ paddingTop: layout.heroSignInTop, gap: layout.heroSignInGap }}>{children}</View>;
};

/**
 * The hero's photograph, the page's main one (Photo's `priority`), across its pane. Side by side, `fill` gives it the
 * first screen: the tallest of Material's frames that shows whole under the header (`heroPhotoAspectRatio`; owner,
 * 2026-12-11), a taller sign-in never stretching it. Without `fill`, and stacked, it is the library's 16:9 media frame.
 *
 * @param {{photo: {path: string} | {source: object}, fill?: boolean}} props
 */
const HeroPhoto = ({ photo, fill = false }) => {
    const { sideBySide } = useContext(HeroContext);
    const { heroTop } = useLandingLayout();
    const width = useAvailableWidth();
    const { height } = useWindowSizeClass();
    const insets = useSafeAreaInsets();
    // The header the host's navigation shows over the page, the top inset in it (none: the page clears that inset).
    const header = Math.max(useContext(HeaderHeightContext) ?? 0, insets.top);
    // The hero's own space stays above and below the photograph.
    const firstScreen = height - header - insets.bottom - 2 * heroTop;
    return (
        <Photo
            photo={photo}
            aspectRatio={sideBySide && fill ? heroPhotoAspectRatio(width, firstScreen) : undefined}
            priority
        />
    );
};

/**
 * A landing page's opening, composed by the host from its parts (as Paper composes a Card):
 *
 *     <LandingHero>
 *         <LandingHero.Logo>{({ size }) => …}</LandingHero.Logo>
 *         <LandingHero.Main>
 *             <LandingHero.Headline title="…" text="…" />
 *             <LandingHero.SignIn>…service choice, form…</LandingHero.SignIn>
 *         </LandingHero.Main>
 *         <LandingHero.Aside><LandingHero.Photo photo={…} fill /></LandingHero.Aside>
 *     </LandingHero>
 *
 * The `Logo`, when the host gives one, stands over both (owner, 2026-12-11).
 * The hero keeps one rule: its main column (every other child but the `Aside`) and its `Aside` are Layout's two panes, 2 : 3, side by side where both fit (every
 * flexible pane at least MD3's fixed pane, from MD3's expanded window up), else one under the other in that order. Side
 * by side they are equally tall; the main column is centred in its pane and the aside keeps the top of the row unless
 * it asks to be centred (`LandingHero.Aside align`).
 * Without an `Aside` the main column stands alone; its headline still follows the room two panes would have.
 *
 * @param {{testID?: string, children: React.ReactNode}} props testIDs `<testID>` and `<testID>-<n>` (each pane)
 */
const LandingHero = ({ testID = 'landing-hero', children }) => {
    const { sideBySide } = usePaneSplit(HERO_PANES);
    // The logo is the one `LandingHero.Logo` and the aside the one `LandingHero.Aside`; everything else is the main
    // column (a host may wrap `Main` in a component of its own).
    const parts = Children.toArray(children).filter(isValidElement);
    const logo = parts.find((part) => part.type === Logo);
    const aside = parts.find((part) => part.type === Aside);
    const main = parts.filter((part) => part !== logo && part !== aside);
    const withLogo = Boolean(logo);
    const context = useMemo(() => ({ sideBySide, withLogo }), [sideBySide, withLogo]);
    return (
        <HeroContext.Provider value={context}>
            <View>
                {logo}
                {aside ? (
                    <Panes align="stretch" testID={testID}>
                        <Pane weight={HERO_PANES[0].weight} surface={false} style={styles.centred}>
                            {main}
                        </Pane>
                        <Pane
                            weight={HERO_PANES[1].weight}
                            surface={false}
                            style={aside.props.align === 'center' ? styles.centred : null}
                        >
                            {aside}
                        </Pane>
                    </Panes>
                ) : (
                    main
                )}
            </View>
        </HeroContext.Provider>
    );
};

LandingHero.Main = Main;
LandingHero.Aside = Aside;
LandingHero.Logo = Logo;
LandingHero.Headline = Headline;
LandingHero.SignIn = SignIn;
LandingHero.Photo = HeroPhoto;

const styles = StyleSheet.create({
    centred: {
        justifyContent: 'center',
    },
    start: {
        alignSelf: 'flex-start',
    },
    center: {
        alignSelf: 'center',
    },
    textCentred: {
        textAlign: 'center',
    },
});

export default LandingHero;
