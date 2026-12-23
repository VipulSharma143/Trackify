import type { RootStackParamList } from '../types/navigation.types';

/** Browser URL paths for each screen (used for refresh and deep links on web). */
export const routePaths: Record<keyof RootStackParamList, string> = {
  Splash: 'splash',
  Onboarding: 'onboarding',
  MainTabs: '',
  Settings: 'settings',
  CustomizationStudio: 'studio',
  TransactionForm: 'transaction/edit',
  TransactionDetail: 'transaction/detail',
  CategoryManager: 'categories',
  RecurringManager: 'recurring',
  Reminders: 'reminders',
  Diagnostics: 'diagnostics',
  About: 'about',
  GroupRoadmap: 'roadmap/groups',
  Tasks: 'tasks',
  Habits: 'habits',
  Calendar: 'calendar',
  Notes: 'notes',
  Goals: 'goals',
  GlobalSearch: 'search',
  Updates: 'updates',
  WhatsNew: 'whats-new',
  Backup: 'backup',
  Account: 'account',
};
