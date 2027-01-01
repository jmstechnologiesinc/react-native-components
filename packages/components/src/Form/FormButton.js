import React from 'react';

import { Button } from 'react-native-paper';

import { appTheme } from '../Theme/appTheme';

/**
 * Paper's button at MD3's measures (m3.material.io; owner, 2027-01-01): a form's text and outlined ones, whose height
 * Paper leaves at 38 (the label of its text mode) and at 42 (the outline, drawn around 40).
 *
 * It is 40 dp tall, its outline included (Buttons › Specs), by Paper's own `contentStyle`. It is pressed in 48
 * (Accessibility designing › Target sizes: «at least 48 x 48dp»), by its `hitSlop`; react-native-web has none, so there
 * it is pressed in its 40. Two buttons of a form stand 16 dp apart, the sections' own space: 4 of each target and the 8
 * between targets that the same page asks for.
 *
 * @param {{mode?: 'text' | 'outlined'}} props and Paper's Button's own
 */
const FormButton = ({ mode = 'text', ...props }) => (
    <Button mode={mode} contentStyle={CONTENT_STYLES[mode]} hitSlop={TARGET_SLOP} {...props} />
);

const HEIGHT = appTheme.spacing.x10;
// Paper's outline, MD3's 1 dp.
const OUTLINE = 1;
const CONTENT_STYLES = Object.freeze({
    text: { height: HEIGHT },
    outlined: { height: HEIGHT - 2 * OUTLINE },
});
const TARGET_SLOP = Object.freeze({ top: appTheme.spacing.x1, bottom: appTheme.spacing.x1 });

export default FormButton;
