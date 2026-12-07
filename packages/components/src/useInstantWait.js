import { useEffect, useState } from 'react';

// MD3's «instant» wait: under it, no indicator; the content is shown as soon as it comes (m3.material.io, Loading
// indicator › Usage, «Expected wait time»: «Instant (under 200ms) No indicator»).
export const INSTANT_WAIT_MS = 200;

/**
 * Whether a wait has lasted past MD3's instant wait (`INSTANT_WAIT_MS`): `true` once `active` has been true for it
 * without a break, `false` at once when `active` turns false (the next wait counts from its own start). It decides
 * only whether the wait's indicator is drawn; what the wait blocks (a disabled button, an unpressable row) is
 * blocked from its first frame by `active` itself (owner, 2026-12-07).
 *
 * @param {boolean} active the wait is on its way
 * @returns {boolean}
 */
export const useInstantWait = (active) => {
    const isActive = Boolean(active);
    const [isPastInstant, setIsPastInstant] = useState(false);

    useEffect(() => {
        if (!isActive) {
            setIsPastInstant(false);
            return undefined;
        }
        const timer = setTimeout(() => setIsPastInstant(true), INSTANT_WAIT_MS);
        return () => clearTimeout(timer);
    }, [isActive]);

    return isActive && isPastInstant;
};

export default useInstantWait;
