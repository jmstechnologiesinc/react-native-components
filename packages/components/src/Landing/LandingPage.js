import React from 'react';

import Body from '../Layout/Body';
import { useLandingLayout } from './landingLayout';

/**
 * A landing page's frame: Layout's contained `Body` (the window's width up to 1440, centred, MD3's margin for the
 * window inside it, so the parts add no side padding of their own); the host's screen scrolls it (ScreenWrapper). The
 * page's parts (`children`: hero, sections, closing invitation) follow one another, and the frame holds the space
 * between them as MD3 asks (styles/spacing: padding and gaps on the parent container, no margins on the children): a
 * section's space (`sectionGap`) as the gap between two parts and as the bottom padding. On top, `top` says what opens
 * the frame: `'hero'` the hero's space above it (`heroTop`), `'section'` (the default) a section's space (a band, a
 * story).
 *
 * @param {{top?: 'section' | 'hero', children: React.ReactNode}} props
 */
const LandingPage = ({ top = 'section', children }) => {
    const layout = useLandingLayout();
    return (
        <Body
            width="contained"
            style={{
                paddingTop: top === 'hero' ? layout.heroTop : layout.sectionGap,
                paddingBottom: layout.sectionGap,
                gap: layout.sectionGap,
            }}
        >
            {children}
        </Body>
    );
};

export default LandingPage;
