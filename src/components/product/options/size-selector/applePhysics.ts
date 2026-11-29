/**
 * Apple Fluid Interfaces Physics Utilities (WWDC 2018)
 * - Exponential momentum projection
 * - Soft boundary rubber-banding
 * - Critically damped & momentum springs
 * - Causal micro-haptic detent
 */

export const APPLE_SPRING_CRITICALLY_DAMPED = {
    type: 'spring' as const,
    bounce: 0,
    duration: 0.34,
};

export const APPLE_SPRING_MOMENTUM = {
    type: 'spring' as const,
    bounce: 0.14,
    duration: 0.38,
};

export const APPLE_SPRING_RUBBER_RETURN = {
    type: 'spring' as const,
    bounce: 0.1,
    duration: 0.32,
};

/**
 * Apple's exact deceleration projection function (Designing Fluid Interfaces, WWDC 2018).
 * Projects where a flick would naturally come to rest from release velocity (px/s).
 */
export function projectMomentum(
    initialVelocityPxPerSec: number,
    decelerationRate = 0.992
): number {
    return ((initialVelocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

/**
 * Progressive resistance past a boundary — soft rubber-banding instead of a hard stop.
 */
export function rubberband(
    overshoot: number,
    dimension: number,
    constant = 0.55
): number {
    if (overshoot === 0 || dimension <= 0) return 0;
    return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

/**
 * Causal micro-haptic detent aligned to the exact frame a size detent snaps.
 * Gracefully no-ops on desktop or browsers without Vibration API.
 */
export function triggerHapticDetent(durationMs = 7): void {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
            navigator.vibrate(durationMs);
        } catch {
            // Ignore restricted vibration environments
        }
    }
}
