export type TransactionType = 'OPEN' | 'DEPOSIT' | 'WITHDRAW' | 'RENAME';

export interface TransactionRecord {
  id: number;
  type: TransactionType;
  amountPaise: number;
  amountFormatted: string;
  balanceAfterPaise: number;
  balanceAfterFormatted: string;
  timestamp: number;
  note: string;
}

export interface AccountRecord {
  accountNumber: string;
  holderName: string;
  email: string;
  phone: string;
  balancePaise: number;
  balanceFormatted: string;
  totalDepositedPaise: number;
  totalDepositedFormatted: string;
  totalWithdrawnPaise: number;
  totalWithdrawnFormatted: string;
  createdAt: number;
  updatedAt: number;
  totalTransactions: number;
  transactions: TransactionRecord[];
}

export interface AccountApiResponse {
  ok: boolean;
  isNewAccount?: boolean;
  token?: string;
  code?: string;
  error?: string;
  message?: string;
  amountPaise?: number;
  amountFormatted?: string;
  balancePaise?: number;
  balanceFormatted?: string;
  requestedPaise?: number;
  requestedFormatted?: string;
  shortfallPaise?: number;
  shortfallFormatted?: string;
  account?: AccountRecord;
}
