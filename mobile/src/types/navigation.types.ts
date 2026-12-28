import type { TransactionType } from './finance.types';

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  MainTabs: undefined;
  Settings: undefined;
  CustomizationStudio: undefined;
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
  Groups: undefined;
  GroupDetail: {
    groupId: string;
  };
  GroupExpenseForm: {
    groupId: string;
    expenseId?: string;
  };
  Tasks: undefined;
  Habits: undefined;
  Calendar: undefined;
  Notes: undefined;
  Goals: undefined;
  GlobalSearch: undefined;
  Updates: undefined;
  WhatsNew: undefined;
  Backup: undefined;
  Account: undefined;
};
