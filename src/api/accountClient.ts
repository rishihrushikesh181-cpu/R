import type { AccountApiResponse } from '../types/account';

async function parseResponse(res: Response): Promise<AccountApiResponse> {
  try {
    return (await res.json()) as AccountApiResponse;
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      error: 'We could not reach the account server. Please try again.',
    };
  }
}

function authHeaders(token: string, json = false): HeadersInit {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (json) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

export async function loginOrOpenAccount(params: {
  accountNumber: string;
  holderName: string;
  email: string;
  phone: string;
  openingBalance: string;
}): Promise<AccountApiResponse> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseResponse(res);
}

export async function fetchAccountSummary(token: string): Promise<AccountApiResponse> {
  const res = await fetch('/api/account/summary', {
    cache: 'no-store',
    headers: authHeaders(token),
  });
  return parseResponse(res);
}

export async function checkAccountBalance(token: string): Promise<AccountApiResponse> {
  const res = await fetch('/api/account/balance', {
    cache: 'no-store',
    headers: authHeaders(token),
  });
  return parseResponse(res);
}

export async function submitDeposit(
  token: string,
  amount: string,
  note: string
): Promise<AccountApiResponse> {
  const res = await fetch('/api/account/deposit', {
    method: 'POST',
    headers: authHeaders(token, true),
    body: JSON.stringify({ amount, note }),
  });
  return parseResponse(res);
}

export async function submitWithdrawal(
  token: string,
  amount: string,
  note: string
): Promise<AccountApiResponse> {
  const res = await fetch('/api/account/withdraw', {
    method: 'POST',
    headers: authHeaders(token, true),
    body: JSON.stringify({ amount, note }),
  });
  return parseResponse(res);
}

export async function updateHolderName(
  token: string,
  holderName: string
): Promise<AccountApiResponse> {
  const res = await fetch('/api/account/holder', {
    method: 'POST',
    headers: authHeaders(token, true),
    body: JSON.stringify({ holderName }),
  });
  return parseResponse(res);
}

export function formatInrFromPaise(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export function formatTimestamp(epochSeconds: number, lang: 'en' | 'kn'): string {
  if (!epochSeconds) return lang === 'kn' ? 'ಈಗಷ್ಟೇ' : 'Just now';
  return new Intl.DateTimeFormat(lang === 'kn' ? 'kn-IN' : 'en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(epochSeconds * 1000));
}
