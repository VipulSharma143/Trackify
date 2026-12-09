import type { AppNotificationAlert } from '../types/finance.types';

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (window.Notification.permission === 'granted') {
    return true;
  }
  if (window.Notification.permission === 'denied') {
    return false;
  }
  try {
    const result = await window.Notification.requestPermission();
    return result === 'granted';
  } catch {
    return false;
  }
}

export function dispatchLocalNotification(alert: AppNotificationAlert): void {
  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    window.Notification.permission === 'granted'
  ) {
    try {
      const notification = new window.Notification(`Trackify: ${alert.title}`, {
        body: alert.message,
      });
      notification.onclick = () => window.focus();
    } catch {
      // Ignore restricted notification environments.
    }
  }
}
