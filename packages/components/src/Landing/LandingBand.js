import React from 'react';

import { Surface } from 'react-native-paper';

import { useAppTheme } from '../Theme/appTheme';
import { SURFACE_TONES, surfaceToneColor } from '../tones';
import LandingPage from './LandingPage';

/**
 * A full-width band of a landing page: Paper's Surface (no elevation) on an MD3 surface role (`tone`, tones.js), its
 * content in the theme's own `onSurface` / `onSurfaceVariant` (MD3's pairs for any surface container). Its color spans
 * the window, its content keeps the page's frame (LandingPage, its `top` `'hero'` when the band opens the page). The
 * frame's padding gives the band a section's space above and under its parts, so its color frames them evenly; two
 * bands meet edge to edge.
 *
 * @param {{tone?: string, top?: 'section' | 'hero', children: React.ReactNode, testID?: string}} props
 */
const LandingBand = ({ tone = SURFACE_TONES.surface, top, children, testID }) => {
    const theme = useAppTheme();
    return (
        <Surface elevation={0} style={{ backgroundColor: surfaceToneColor(theme, tone) }} testID={testID}>
            <LandingPage top={top}>{children}</LandingPage>
        </Surface>
    );
};

export default LandingBand;
