import type { TransactionType } from './finance.types';

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  MainTabs: undefined;
  Settings: undefined;
  TransactionForm:
    | {
        transactionId?: string;
        duplicateFromId?: string;
        initialType?: TransactionType;
        initialCategoryId?: string;
      }
    | undefined;
  TransactionDetail: {
    transactionId: string;
  };
  CategoryManager: undefined;
  RecurringManager: undefined;
  Reminders: undefined;
  Diagnostics: undefined;
  About: undefined;
  GroupRoadmap: undefined;
};
