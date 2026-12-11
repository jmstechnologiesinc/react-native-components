import React, { Children, createContext, isValidElement, useContext, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from 'react-native-paper';

import { useAvailableWidth } from '../Layout/LayoutContext';
import Pane from '../Layout/Pane';
import Panes, { usePaneSplit } from '../Layout/Panes';
import { useLandingLayout } from './landingLayout';
import Photo from './Photo';

// The hero's two panes: the main column takes two fifths of the room, the aside three (Daxir decision, 2026-11-29).
const HERO_PANES = Object.freeze([Object.freeze({ weight: 2 }), Object.freeze({ weight: 3 })]);

// Whether the hero's two panes stand side by side, for the parts that change with it (headline size, photo frame).
const HeroContext = createContext({ sideBySide: false });

/** The leading pane's content: the host's logo, headline and sign-in, one under the other. */
const Main = ({ children }) => {
    const layout = useLandingLayout();
    return <View style={{ gap: layout.heroGap }}>{children}</View>;
};

/**
 * The trailing pane's content: whatever the host puts beside the main column (a photograph, an avatar). Side by side it
 * keeps the top of the row, level with the main column (`align="start"`, as a photograph), or stands level with the
 * middle of the main column (`align="center"`, as an avatar) — the alignments Layout's `Panes` offers.
 *
 * @param {{align?: 'start' | 'center', children: React.ReactNode}} props `align` is read by LandingHero
 */
const Aside = ({ children }) => children;

/**
 * The host's logo, given its size as Paper's Card.Title gives its `left`: `children({ size })`. Beside the aside it
 * stands on the leading edge at `heroLogoSize`; in one column it is centred at `heroLogoSizeStacked`, as the app's
 * welcome drew it (owner, 2026-11-30). It stands apart from the headline as the sign-in does (`heroLogoBottom`).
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
 * panes stand side by side, displaySmall stacked.
 *
 * @param {{title: string, text?: string}} props
 */
const Headline = ({ title, text }) => {
    const { sideBySide } = useContext(HeroContext);
    const layout = useLandingLayout();
    return (
        <View style={{ gap: layout.heroGap, maxWidth: layout.textWidth }}>
            <Text variant={sideBySide ? 'displayMedium' : 'displaySmall'} accessibilityRole="header">
                {title}
            </Text>
            {text ? <Text variant="bodyLarge">{text}</Text> : null}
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
 * The hero's photograph, the page's main one (Photo's `priority`). Side by side, `fill` covers the aside at the first
 * screen's height (`mediaMaxHeight`, cropped to it), as m3.material.io sets the image beside its «Get started»: the
 * frame is that height outright, so a taller sign-in never stretches it; without `fill` it is a card's media frame.
 * Stacked, it spans the pane in the library's 16:9 frame.
 *
 * @param {{photo: {path: string} | {source: object}, fill?: boolean}} props
 */
const HeroPhoto = ({ photo, fill = false }) => {
    const { sideBySide } = useContext(HeroContext);
    const layout = useLandingLayout();
    const width = useAvailableWidth();
    if (sideBySide && fill) {
        return (
            <View style={{ height: layout.mediaMaxHeight }}>
                <Photo photo={photo} fill aspectRatio={{ width, height: layout.mediaMaxHeight }} priority />
            </View>
        );
    }
    return <Photo photo={photo} priority />;
};

/**
 * A landing page's opening, composed by the host from its parts (as Paper composes a Card):
 *
 *     <LandingHero>
 *         <LandingHero.Main>
 *             <LandingHero.Logo>{({ size }) => …}</LandingHero.Logo>
 *             <LandingHero.Headline title="…" text="…" />
 *             <LandingHero.SignIn>…service choice, form…</LandingHero.SignIn>
 *         </LandingHero.Main>
 *         <LandingHero.Aside><LandingHero.Photo photo={…} fill /></LandingHero.Aside>
 *     </LandingHero>
 *
 * The hero keeps one rule: its main column (every child but the `Aside`) and its `Aside` are Layout's two panes, 2 : 3, side by side where both fit (every
 * flexible pane at least MD3's fixed pane, from MD3's expanded window up), else one under the other in that order. Side
 * by side they are equally tall; the main column is centred in its pane and the aside keeps the top of the row unless
 * it asks to be centred (`LandingHero.Aside align`).
 * Without an `Aside` the main column stands alone; its headline still follows the room two panes would have.
 *
 * @param {{testID?: string, children: React.ReactNode}} props testIDs `<testID>` and `<testID>-<n>` (each pane)
 */
const LandingHero = ({ testID = 'landing-hero', children }) => {
    const { sideBySide } = usePaneSplit(HERO_PANES);
    const context = useMemo(() => ({ sideBySide }), [sideBySide]);
    // The aside is the one `LandingHero.Aside`; everything else is the main column (a host may wrap `Main` in a
    // component of its own).
    const parts = Children.toArray(children).filter(isValidElement);
    const aside = parts.find((part) => part.type === Aside);
    const main = parts.filter((part) => part !== aside);
    return (
        <HeroContext.Provider value={context}>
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
});

export default LandingHero;
