/**
 * MD3 Expressive motion: the motion scheme's springs, from androidx compose material3 ExpressiveMotionTokens at
 * e49881f8 (MotionScheme.expressive()). A spring is a damping ratio and a stiffness, as Compose states them.
 */
export const EXPRESSIVE_SPRINGS = Object.freeze({
    defaultSpatial: Object.freeze({ dampingRatio: 0.8, stiffness: 380 }),
    fastSpatial: Object.freeze({ dampingRatio: 0.6, stiffness: 800 }),
});

/**
 * A spring as React Native's `Animated.spring` takes it: the same stiffness, with the damping coefficient the ratio
 * gives for a unit mass (critical damping is `2 × √(stiffness × mass)`).
 *
 * @param {{dampingRatio: number, stiffness: number}} spring one of EXPRESSIVE_SPRINGS
 * @returns {{stiffness: number, damping: number, mass: number}}
 */
export const springConfig = ({ dampingRatio, stiffness }) => ({
    stiffness,
    damping: 2 * dampingRatio * Math.sqrt(stiffness),
    mass: 1,
});
