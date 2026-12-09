import type { RootStackParamList } from '../types/navigation.types';

/** Browser URL paths for each screen (used for refresh and deep links on web). */
export const routePaths: Record<keyof RootStackParamList, string> = {
  Splash: 'splash',
  Onboarding: 'onboarding',
  MainTabs: '',
  Settings: 'settings',
  TransactionForm: 'transaction/edit',
  TransactionDetail: 'transaction/detail',
  CategoryManager: 'categories',
  RecurringManager: 'recurring',
  Reminders: 'reminders',
  Diagnostics: 'diagnostics',
  About: 'about',
  GroupRoadmap: 'roadmap/groups',
};
