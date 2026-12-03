// The MD3 Expressive springs (androidx ExpressiveMotionTokens at e49881f8) as React Native's Animated.spring takes them.
import { EXPRESSIVE_SPRINGS, springConfig } from '../motion';

describe('Expressive motion', () => {
    it('keeps the tokens: default spatial 0.8 / 380, fast spatial 0.6 / 800', () => {
        expect(EXPRESSIVE_SPRINGS).toEqual({
            defaultSpatial: { dampingRatio: 0.8, stiffness: 380 },
            fastSpatial: { dampingRatio: 0.6, stiffness: 800 },
        });
    });

    it('turns a damping ratio into the damping coefficient of a unit mass', () => {
        const { stiffness, damping, mass } = springConfig(EXPRESSIVE_SPRINGS.defaultSpatial);
        expect({ stiffness, mass }).toEqual({ stiffness: 380, mass: 1 });
        // Critical damping (ratio 1) is 2√k; the ratio scales it.
        expect(damping / (2 * Math.sqrt(stiffness))).toBeCloseTo(0.8, 10);
    });
});
