import * as Haptics from 'expo-haptics';

/**
 * Safe wrappers around expo-haptics for subtle native tactile feedback.
 * Gracefully ignored on devices or test environments without haptic engines.
 */
export function triggerSelectionHaptic(): void {
  Haptics.selectionAsync().catch(() => {});
}

export function triggerLightImpact(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function triggerSuccessHaptic(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
