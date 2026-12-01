import React from 'react';
import { Linking, Platform, StyleSheet } from 'react-native';

import { Text } from 'react-native-paper';

import { useAppTheme } from '../Theme/appTheme';

/**
 * A public page's links, shared by the site's footer (SiteFooter) and a landing's top app bar (owner, 2026-11-30): a
 * real link on the web (an `<a>` a crawler, a new tab and the keyboard follow), Paper's own Text as its words.
 */

// Material's minimum target for anything a person presses (MD3 accessibility: 48 × 48 dp), in spacing tokens.
export const targetOf = (spacing) => spacing.x12;

/**
 * A link's press and address, as the host gives them: `href` (a real link on the web, for a crawler, a new tab and the
 * keyboard; `hrefAttrs` its `target` / `rel`), `onPress` (navigation within the app), `lang` (a link to another
 * language). `href` is the web's alone, so on a phone a link with an address and no `onPress` opens it with Linking.
 */
const linkProps = ({ href, hrefAttrs, onPress, lang }) => ({
    href,
    hrefAttrs,
    lang,
    onPress: onPress ?? (Platform.OS !== 'web' && href ? () => Linking.openURL(href) : undefined),
});

/**
 * A link's element (`children`, a function of its press and address props). A link to a place in the host's app
 * (`to`, the host's own navigation target) takes them from the host's `LinkComponent`, as a router's link would
 * (React Navigation's useLinkProps: the address from the host's linking config, a plain click navigating within the
 * app, a modified one left to the browser); any other link from its own `href` and `onPress`.
 */
export const LinkElement = ({ link, LinkComponent, children }) =>
    link.to !== undefined && LinkComponent ? (
        <LinkComponent link={link}>{(props) => children({ ...props, lang: link.lang })}</LinkComponent>
    ) : (
        children(linkProps(link))
    );

/**
 * A text link: Paper's Text in the MD3 type role `variant` and the primary colour, underlined where `underlined` (the
 * footer's lists), padded to Material's 48 dp target (the row is the target; its height spaces the links).
 *
 * @param {{link: object, variant: string, underlined?: boolean, LinkComponent?: React.ComponentType}} props a link is
 *     `{key, label, href?, hrefAttrs?, onPress?, lang?, to?}`
 */
const TextLink = ({ link, variant, underlined, LinkComponent }) => {
    const { colors, fonts, spacing } = useAppTheme();
    const target = targetOf(spacing);
    return (
        <LinkElement link={link} LinkComponent={LinkComponent}>
            {(props) => (
                <Text
                    variant={variant}
                    accessibilityRole="link"
                    style={[
                        styles.start,
                        {
                            color: colors.primary,
                            minWidth: target,
                            paddingVertical: (target - fonts[variant].lineHeight) / 2,
                        },
                        underlined ? styles.underlined : null,
                    ]}
                    {...props}
                >
                    {link.label}
                </Text>
            )}
        </LinkElement>
    );
};

const styles = StyleSheet.create({
    start: {
        alignSelf: 'flex-start',
    },
    underlined: {
        textDecorationLine: 'underline',
    },
});

export default TextLink;
