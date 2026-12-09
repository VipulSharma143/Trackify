import type { AppNotificationAlert } from '../types/finance.types';

/**
 * Native notification adapter stub.
 * Local notifications on Android/iOS require a native module when scheduled outside app foreground;
 * in-app alerts are always surfaced immediately via FinanceContext & Reminders.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  return false;
}

export function dispatchLocalNotification(_alert: AppNotificationAlert): void {
  // Handled in-app by NotificationBanner & RemindersScreen on native without adding native push deps.
}
