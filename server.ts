import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { execFile, execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import dotenv from 'dotenv';

dotenv.config();

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const C_SOURCE_PATH = path.resolve(__dirname, 'backend', 'account_engine.c');
const C_BINARY_PATH = path.resolve(__dirname, 'backend', 'account_engine');
const C_FALLBACK_BINARY_PATH = path.join(os.tmpdir(), 'harbor_account_engine');

function resolveWritableDbPath(): string {
  const localDataDir = path.resolve(__dirname, 'data');
  try {
    fs.mkdirSync(localDataDir, { recursive: true });
    fs.accessSync(localDataDir, fs.constants.W_OK);
    const candidate = path.join(localDataDir, 'accounts_v2.dat');
    if (fs.existsSync(candidate)) {
      fs.accessSync(candidate, fs.constants.R_OK | fs.constants.W_OK);
    }
    return candidate;
  } catch {
    return path.join(os.tmpdir(), 'harbor_accounts_v2.dat');
  }
}

const DB_PATH = resolveWritableDbPath();

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function resolveCBinaryPath(): string {
  if (fs.existsSync(C_BINARY_PATH)) {
    const isProd = process.env.NODE_ENV === 'production';
    if (isProd) {
      return C_BINARY_PATH;
    }
    if (fs.existsSync(C_SOURCE_PATH)) {
      const srcMtime = fs.statSync(C_SOURCE_PATH).mtimeMs;
      const binMtime = fs.statSync(C_BINARY_PATH).mtimeMs;
      if (srcMtime <= binMtime) {
        return C_BINARY_PATH;
      }
    } else {
      return C_BINARY_PATH;
    }
  }

  if (fs.existsSync(C_FALLBACK_BINARY_PATH)) {
    return C_FALLBACK_BINARY_PATH;
  }

  try {
    execFileSync(
      'gcc',
      ['-O2', '-Wall', '-Wextra', '-Werror', '-std=c11', C_SOURCE_PATH, '-o', C_BINARY_PATH],
      { stdio: 'inherit' }
    );
    return C_BINARY_PATH;
  } catch {
    execFileSync(
      'gcc',
      ['-O2', '-Wall', '-Wextra', '-Werror', '-std=c11', C_SOURCE_PATH, '-o', C_FALLBACK_BINARY_PATH],
      { stdio: 'inherit' }
    );
    return C_FALLBACK_BINARY_PATH;
  }
}

interface CEngineResponse {
  ok: boolean;
  isNewAccount?: boolean;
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
  account?: {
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
    transactions: unknown[];
  };
  token?: string;
}

function signAccountToken(accountNumber: string): string {
  const payload = Buffer.from(
    JSON.stringify({ acct: accountNumber, exp: Date.now() + TOKEN_TTL_MS }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAccountToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      acct?: string;
      exp?: number;
    };
    if (!decoded.acct || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) {
      return null;
    }
    return decoded.acct;
  } catch {
    return null;
  }
}

interface AuthenticatedRequest extends Request {
  accountNumber?: string;
}

function requireAccountSession(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      ok: false,
      code: 'UNAUTHORIZED',
      error: 'Please log in with your account details first.',
    });
    return;
  }
  const token = authHeader.slice(7).trim();
  const acct = verifyAccountToken(token);
  if (!acct) {
    res.status(401).json({
      ok: false,
      code: 'SESSION_EXPIRED',
      error: 'Your session has ended. Please log in again.',
    });
    return;
  }
  req.accountNumber = acct;
  next();
}

async function runCBackend(args: string[]): Promise<{ status: number; payload: CEngineResponse }> {
  const binaryPath = resolveCBinaryPath();

  try {
    const { stdout } = await execFileAsync(binaryPath, args, {
      env: { ...process.env, ACCOUNT_DB_PATH: DB_PATH },
      timeout: 5000,
      maxBuffer: 1024 * 1024,
    });
    const parsed = JSON.parse(stdout.trim()) as CEngineResponse;
    return { status: parsed.ok ? 200 : 400, payload: parsed };
  } catch (err: unknown) {
    const execErr = err as { stdout?: string };
    if (execErr.stdout) {
      try {
        const parsed = JSON.parse(execErr.stdout.trim()) as CEngineResponse;
        const clientCodes = new Set([
          'INVALID_AMOUNT',
          'INSUFFICIENT_FUNDS',
          'INVALID_NAME',
          'INVALID_EMAIL',
          'INVALID_PHONE',
          'INVALID_ACCOUNT_NO',
          'INVALID_INPUT',
          'ACCOUNT_MISMATCH',
          'ACCOUNT_NOT_FOUND',
          'LIMIT_EXCEEDED',
        ]);
        return {
          status: parsed.code && clientCodes.has(parsed.code) ? 400 : 500,
          payload: parsed,
        };
      } catch {
        // Fall through
      }
    }
    return {
      status: 500,
      payload: {
        ok: false,
        code: 'BACKEND_EXEC_ERROR',
        error: 'The account engine could not complete this request.',
      },
    };
  }
}

function asCleanString(val: unknown, maxLen = 100): string {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return String(val);
  }
  if (typeof val !== 'string') {
    return '';
  }
  return val.slice(0, maxLen);
}

function resolvePort(isProd: boolean): number {
  for (let i = 0; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg === '--port' && process.argv[i + 1]) {
      const parsed = Number(process.argv[i + 1]);
      if (Number.isInteger(parsed) && parsed > 0) return parsed;
    } else if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice(7));
      if (Number.isInteger(parsed) && parsed > 0) return parsed;
    }
  }
  if (isProd) {
    const envPort = Number(process.env.PORT);
    if (Number.isInteger(envPort) && envPort > 0) return envPort;
  }
  return 3000;
}

async function startServer() {
  resolveCBinaryPath();

  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, engine: 'c11', currency: 'INR' });
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const accountNumber = asCleanString(req.body?.accountNumber, 24);
    const holderName = asCleanString(req.body?.holderName, 79);
    const email = asCleanString(req.body?.email, 95);
    const phone = asCleanString(req.body?.phone, 23);
    const openingBalance = asCleanString(req.body?.openingBalance ?? '0', 40);

    const { status, payload } = await runCBackend([
      'login',
      accountNumber,
      holderName,
      email,
      phone,
      openingBalance,
    ]);

    if (payload.ok && payload.account?.accountNumber) {
      payload.token = signAccountToken(payload.account.accountNumber);
    }

    res.status(status).json(payload);
  });

  app.get('/api/account/summary', requireAccountSession, async (req: AuthenticatedRequest, res: Response) => {
    const { status, payload } = await runCBackend(['summary', req.accountNumber!]);
    res.status(status).json(payload);
  });

  app.get('/api/account/balance', requireAccountSession, async (req: AuthenticatedRequest, res: Response) => {
    const { status, payload } = await runCBackend(['balance', req.accountNumber!]);
    res.status(status).json(payload);
  });

  app.post('/api/account/deposit', requireAccountSession, async (req: AuthenticatedRequest, res: Response) => {
    const amount = asCleanString(req.body?.amount, 40);
    const note = asCleanString(req.body?.note, 96);
    const args = note.trim()
      ? ['deposit', req.accountNumber!, amount, note]
      : ['deposit', req.accountNumber!, amount];
    const { status, payload } = await runCBackend(args);
    res.status(status).json(payload);
  });

  app.post('/api/account/withdraw', requireAccountSession, async (req: AuthenticatedRequest, res: Response) => {
    const amount = asCleanString(req.body?.amount, 40);
    const note = asCleanString(req.body?.note, 96);
    const args = note.trim()
      ? ['withdraw', req.accountNumber!, amount, note]
      : ['withdraw', req.accountNumber!, amount];
    const { status, payload } = await runCBackend(args);
    res.status(status).json(payload);
  });

  app.post('/api/account/holder', requireAccountSession, async (req: AuthenticatedRequest, res: Response) => {
    const holderName = asCleanString(req.body?.holderName, 79);
    const { status, payload } = await runCBackend(['rename', req.accountNumber!, holderName]);
    res.status(status).json(payload);
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use('/api', (_req: Request, res: Response) => {
      res.status(404).json({ ok: false, code: 'NOT_FOUND', error: 'API route not found.' });
    });
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = resolvePort(isProd);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Harbor Simple Bank server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
