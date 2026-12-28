import type { CurrencyCode, SyncStatus } from './finance.types';

/**
 * Phase 9: Future-ready domain contracts for collaborative group expenses,
 * receipt attachments, context notes, multi-method splits, and settlements.
 * Designed to map cleanly to MongoDB documents & ASP.NET Core DTOs in future releases.
 */

export type SplitMethod =
  | 'equal'
  | 'unequal'
  | 'percentage'
  | 'exact'
  | 'shares';

export type GroupMember = {
  id: string;
  displayName: string;
  emailOrHandle: string | null;
  avatarColor: string;
  isCurrentUser: boolean;
  joinedAtUtc: string;
};

export type Group = {
  id: string;
  name: string;
  description: string;
  imageUri: string | null;
  currency: CurrencyCode;
  members: GroupMember[];
  createdAtUtc: string;
  updatedAtUtc: string;
  deletedAtUtc: string | null;
  syncStatus: SyncStatus;
};

export type ParticipantShare = {
  memberId: string;
  /** Exact amount owed in group currency (always normalized to 2 decimals). */
  amountOwed: number;
  /** Used when splitMethod === 'percentage'. */
  percentage?: number;
  /** Used when splitMethod === 'shares'. */
  weightShares?: number;
  isSettled: boolean;
};

export type GroupExpenseAttachment = {
  id: string;
  kind: 'receipt_image' | 'document';
  localUri: string;
  remoteUrl: string | null;
  mimeType: string;
  fileName: string;
  byteSize: number;
  capturedAtUtc: string;
};

export type GroupExpenseContext = {
  whereMade: string;
  whyMade: string;
  whatPurchased: string;
};

export type GroupExpense = {
  id: string;
  groupId: string;
  title: string;
  totalAmount: number;
  paidByMemberId: string;
  participants: string[];
  splitMethod: SplitMethod;
  shares: ParticipantShare[];
  occurredAtIso: string;
  categoryId: string;
  description: string;
  notes: string;
  location: string;
  tags: string[];
  attachments: GroupExpenseAttachment[];
  context: GroupExpenseContext;
  createdAtUtc: string;
  updatedAtUtc: string;
  deletedAtUtc: string | null;
  syncStatus: SyncStatus;
};

export type Settlement = {
  id: string;
  groupId: string;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  settledAtIso: string;
  notes: string;
  createdAtUtc: string;
  updatedAtUtc: string;
  deletedAtUtc?: string | null;
  syncStatus: SyncStatus;
};

export type DebtEdge = {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
};

export type MemberBalanceSummary = {
  memberId: string;
  totalPaid: number;
  totalOwed: number;
  netBalance: number;
  /** Total paid specifically for group expenses (excludes repayments). */
  expensePaid?: number;
  /** Total owed specifically for group expense shares (excludes repayments). */
  expenseShare?: number;
  /** Total repayments sent to settle debts. */
  settledPaid?: number;
  /** Total repayments received from others. */
  settledReceived?: number;
};

export type SyncEnvelope<T> = {
  schemaVersion: number;
  deviceId: string;
  lastSyncedAtUtc: string | null;
  pendingMutations: number;
  records: T[];
};
