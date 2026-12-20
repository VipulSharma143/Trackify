import type { BaseRecord, UserPreferences } from './finance.types';

export type GoogleUserProfile = {
  id: string;
  email: string;
  name: string;
  pictureUrl: string;
  lastLoginAtUtc: string;
};

export type AuthSession = {
  accessToken: string;
  expiresAtUtc: string;
  user: GoogleUserProfile;
};

export type AccountSyncConfig = {
  apiBaseUrlOverride: string;
  googleClientId: string;
};

export type FirebasePublicConfig = {
  enabled: boolean;
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
};

export type AuthConfigResponse = {
  enabled?: boolean;
  clientId?: string;
  firebase?: Partial<FirebasePublicConfig> | null;
};

export type CloudSyncStatus = {
  userId: string;
  email: string;
  hasCloudSnapshot: boolean;
  lastSyncedAtUtc: string | null;
  recordCount: number;
};

export type CloudSyncSnapshot = {
  schemaVersion: number;
  hasCloudSnapshot: boolean;
  lastSyncedAtUtc: string | null;
  recordCount: number;
  preferences: Partial<UserPreferences>;
  categories: BaseRecord[];
  paymentMethods: BaseRecord[];
  transactions: BaseRecord[];
  budgets: BaseRecord[];
  recurringRules: BaseRecord[];
  reminders: Array<{
    id: string;
    title: string;
    amount: number | null;
    dueAtIso: string;
    notes: string;
    isCompleted: boolean;
    linkedRecurringId: string | null;
    createdAtUtc: string;
    updatedAtUtc: string;
  }>;
  tasks: BaseRecord[];
  habits: BaseRecord[];
  habitLogs: BaseRecord[];
  events: BaseRecord[];
  notes: BaseRecord[];
  goals: BaseRecord[];
};
