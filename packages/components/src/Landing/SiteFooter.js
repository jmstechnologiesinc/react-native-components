import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Divider, IconButton, Text } from 'react-native-paper';

import { Feed } from '../Layout';
import Body from '../Layout/Body';
import Pane from '../Layout/Pane';
import Panes from '../Layout/Panes';
import MutedText from '../MutedText/MutedText';
import { useAppTheme } from '../Theme/appTheme';
import { useLandingLayout } from './landingLayout';
import TextLink, { LinkElement, targetOf } from './TextLink';

// A footer link's type: m3.material.io's footer links are 16/24 at weight 500 (measured on /develop, owner 2026-11-30:
// the footer as m3's), MD3's title medium; its links 48 dp apart, m3.material.io's 46 kept up to the target.
const LINK_VARIANT = 'titleMedium';

/**
 * A profile: Paper's standard icon button is the link itself (`label` read aloud). Its icon is 32 dp, as Meta asks its
 * marks no smaller than 29, so Paper's container around it is Material's 48 dp target. Its outer margin is the row's to
 * set (FooterSection), through Paper's `style`.
 */
const IconLink = ({ link, LinkComponent }) => {
    const { spacing } = useAppTheme();
    return (
        <LinkElement link={link} LinkComponent={LinkComponent}>
            {(props) => (
                <IconButton
                    icon={link.icon}
                    size={spacing.x8}
                    accessibilityRole="link"
                    accessibilityLabel={link.label}
                    style={styles.flush}
                    {...props}
                />
            )}
        </LinkElement>
    );
};

// Where a badge is in its file: the space over it and before it, and its height, each as a part of the file's height.
const WHOLE_FILE = Object.freeze({ top: 0, left: 0, height: 1 });

/**
 * A store badge (`image {source, aspectRatio, artwork?}`), as its owner publishes it, as CustomerApp's footer sizes it:
 * 40 dp tall, the least Apple allows, with a clear space of a quarter of its height (Apple's and Google's rule: no text
 * or other badge inside it) above every badge, the first one's from the section's title too; with the link's own room,
 * a badge stands as far under the title as a text link's words. A file with empty space around its badge says where the
 * badge is (`artwork`, WHOLE_FILE's shape: Google Play's files, each with its own space), so that the badge itself is as
 * tall as the others (Google: no smaller than the other badges) and lines up with the section's title and with them,
 * the file's own space counting toward the clear space. The link around it is at least Material's 48 dp target.
 */
const ImageLink = ({ link, LinkComponent }) => {
    const { spacing } = useAppTheme();
    const { image } = link;
    const artwork = image.artwork ?? WHOLE_FILE;
    const badgeHeight = spacing.x10;
    const clearSpace = badgeHeight / 4;
    const height = badgeHeight / artwork.height;
    const marginTop = clearSpace - artwork.top * height;
    const marginLeft = -artwork.left * height;
    return (
        <LinkElement link={link} LinkComponent={LinkComponent}>
            {(props) => (
                <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={link.label}
                    style={[styles.start, styles.centred, { minHeight: targetOf(spacing), marginTop, marginLeft }]}
                    {...props}
                >
                    {/* Both sides given: react-native-web sizes an image by its file's own width otherwise. */}
                    <Image
                        source={image.source}
                        accessible={false}
                        style={{ height, width: height * image.aspectRatio }}
                    />
                </Pressable>
            )}
        </LinkElement>
    );
};

// How a section lays out its links: profiles (`icon`) side by side, badges (`image`) and text links one under the other.
const isIconSection = (links) => links.every((link) => link.icon);

/** A section: its title (MD3's title small, on-surface-variant) over its links, as a list. */
const FooterSection = ({ section, LinkComponent }) => {
    const { fonts, spacing } = useAppTheme();
    // The links stand 8 dp under the title, so a first link's words start 20 dp under it, as m3.material.io's (its
    // 20 dp gap less the link's own room above its words).
    const listTop = spacing.x2;
    // Profiles side by side, as far apart as Paper's own margins keep them (12 dp). Each icon stands where a text link's
    // words do: in line with the title, the row set back by the space Paper's icon button keeps around its icon (its
    // `spacing.x2` padding), and as far under the title as a text link's padding sets its words (owner, 2026-11-28).
    const iconInset = spacing.x2;
    const listStyle = isIconSection(section.links)
        ? [
              styles.row,
              {
                  gap: spacing.x3,
                  marginLeft: -iconInset,
                  marginTop: listTop + (targetOf(spacing) - fonts[LINK_VARIANT].lineHeight) / 2 - iconInset,
              },
          ]
        : { marginTop: listTop };
    return (
        <View>
            <MutedText variant="titleSmall" accessibilityRole="header">
                {section.title}
            </MutedText>
            <View role="list" style={listStyle}>
                {section.links.map((link) => (
                    <View key={link.key} role="listitem">
                        {link.icon ? <IconLink link={link} LinkComponent={LinkComponent} /> : null}
                        {link.image ? <ImageLink link={link} LinkComponent={LinkComponent} /> : null}
                        {!link.icon && !link.image ? (
                            <TextLink link={link} variant={LINK_VARIANT} underlined LinkComponent={LinkComponent} />
                        ) : null}
                    </View>
                ))}
            </View>
        </View>
    );
};

/**
 * A site's footer, the last part of a public page. MD3 has no footer component: this one is composed from Paper's MD3
 * pieces after Material's own site, its type and spaces as m3.material.io/develop's footer (measured 2026-11-30, owner:
 * «100% compliant»): 64 dp above and below its words and between the sections and the bottom row's words (the row's
 * 48 dp link targets count toward it).
 * - A divider (Paper's MD3 Divider, outline-variant) across the window, then the content in the page's contained
 *   `Body` (1440 at most, centred, the window's MD3 margin): the site in a few words (`about`: the host's `logo` and a
 *   `text`, body large, at most a paragraph wide) and the link sections, each a title (title small, on-surface-variant)
 *   over its links (title medium in the primary colour, underlined; profiles as Paper's icon buttons; store badges).
 * - The sections are Layout's feed, 20 dp between its columns (m3's): as many equal columns as fit its width at 160 dp
 *   each, so the columns never depend on what the links say. The about block and the sections are two equal `Panes`:
 *   side by side where both fit, else one under the other (the room decides).
 * - A bottom row: at the start the `copyright` (body small, on-surface-variant) and the `bottomLinks`, at the end the
 *   `languageLinks` (a list named `languageLabel`), its links title medium and not underlined, 24 dp apart and 16 dp
 *   between wrapped lines (m3's); where they do not fit on one line, the languages wrap under.
 * - Every link is one element with its own semantics: on the web a real link (`href`) with the browser's focus ring, on
 *   a phone a link that opens its address.
 *
 * A link is `{key, label, href?, hrefAttrs?, onPress?, lang?}` plus, for a profile, its `icon` (`label` read aloud) or,
 * for a store, its badge `image {source, aspectRatio, artwork?}` (`label` its alternative text). On the web
 * a link needs its `href` to be a real link a keyboard follows. A link to a place in the host's app may give its `to`
 * instead: the host's `LinkComponent` (`{link, children}`) gives it its press and address, calling `children(props)`
 * with them, as its router's link does.
 *
 * @param {{about?: {logo?: React.ReactNode, text?: string}, sections: {key: string, title: string, links: object[]}[],
 *     languageLinks?: object[], languageLabel?: string, bottomLinks?: object[], copyright?: string,
 *     navigationLabel: string, LinkComponent?: React.ComponentType, testID?: string}} props testIDs `<testID>` and
 *     `<testID>-sections` (the feed)
 */
const SiteFooter = ({
    about,
    sections,
    languageLinks = [],
    languageLabel,
    bottomLinks = [],
    copyright,
    navigationLabel,
    LinkComponent,
    testID = 'site-footer',
}) => {
    const { spacing } = useAppTheme();
    const layout = useLandingLayout();
    const hasLead = Boolean(copyright) || bottomLinks.length > 0;
    const hasBottom = hasLead || languageLinks.length > 0;
    const navigation = (
        <View role="navigation" aria-label={navigationLabel}>
            <Feed gap={spacing.x5} minWidth={spacing.x20 * 2} testID={`${testID}-sections`}>
                {sections.map((section) => (
                    <FooterSection key={section.key} section={section} LinkComponent={LinkComponent} />
                ))}
            </Feed>
        </View>
    );
    return (
        <View role="contentinfo" testID={testID}>
            <Divider />
            {/* m3's 64 dp around the content, up to the words: the bottom row is its links' 48 dp target tall, which
                already stands 12–16 dp around its words, so 48 dp above and under it. */}
            <Body
                width="contained"
                style={{
                    paddingTop: spacing.x16,
                    paddingBottom: hasBottom ? spacing.x12 : spacing.x16,
                    gap: spacing.x12,
                }}
            >
                {about ? (
                    <Panes testID={`${testID}-top`}>
                        <Pane surface={false}>
                            <View style={{ gap: spacing.x6, maxWidth: layout.textWidth }}>
                                {about.logo}
                                {about.text ? <Text variant="bodyLarge">{about.text}</Text> : null}
                            </View>
                        </Pane>
                        <Pane surface={false}>{navigation}</Pane>
                    </Panes>
                ) : (
                    navigation
                )}
                {hasBottom ? (
                    <View
                        style={[
                            styles.spread,
                            !hasLead ? styles.end : null,
                            { columnGap: layout.columnGap, rowGap: spacing.x4 },
                        ]}
                    >
                        {hasLead ? (
                            <View
                                style={[
                                    styles.wrap,
                                    styles.shrink,
                                    { columnGap: layout.columnGap, rowGap: spacing.x4 },
                                ]}
                            >
                                {copyright ? <MutedText variant="bodySmall">{copyright}</MutedText> : null}
                                {bottomLinks.map((link) => (
                                    <TextLink
                                        key={link.key}
                                        link={link}
                                        variant={LINK_VARIANT}
                                        LinkComponent={LinkComponent}
                                    />
                                ))}
                            </View>
                        ) : null}
                        {languageLinks.length ? (
                            <View
                                role="list"
                                aria-label={languageLabel}
                                style={[styles.wrap, { columnGap: layout.columnGap, rowGap: spacing.x4 }]}
                            >
                                {languageLinks.map((link) => (
                                    <View key={link.key} role="listitem">
                                        <TextLink link={link} variant={LINK_VARIANT} LinkComponent={LinkComponent} />
                                    </View>
                                ))}
                            </View>
                        ) : null}
                    </View>
                ) : null}
            </Body>
        </View>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
    },
    wrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
    },
    centred: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    // The lead at the start and the languages at the end where both fit; else the languages wrap under the lead, at
    // the start of their own line (no breakpoint: the room decides).
    spread: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    // The languages alone keep the end of the row.
    end: {
        justifyContent: 'flex-end',
    },
    shrink: {
        flexShrink: 1,
    },
    start: {
        alignSelf: 'flex-start',
    },
    flush: {
        margin: 0,
    },
});

export default SiteFooter;
