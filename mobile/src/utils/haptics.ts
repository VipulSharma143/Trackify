import { Platform, Vibration } from 'react-native';

export function triggerSelectionHaptic(): void {
  if (Platform.OS !== 'android') {
    return;
  }
  try {
    Vibration.vibrate(10);
  } catch {
    // Non-fatal
  }
}

export function triggerSuccessHaptic(): void {
  if (Platform.OS !== 'android') {
    return;
  }
  try {
    Vibration.vibrate(18);
  } catch {
    // Non-fatal
  }
}
