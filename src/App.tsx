import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ClipboardList,
  Edit3,
  IndianRupee,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import type { AccountRecord } from './types/account';
import {
  checkAccountBalance,
  formatInrFromPaise,
  formatTimestamp,
  loginOrOpenAccount,
  submitDeposit,
  submitWithdrawal,
  updateHolderName,
} from './api/accountClient';
import { LoginPage } from './components/LoginPage';
import { TransactionPanel, type ActionMode } from './components/TransactionPanel';
import { AccountSummarySection } from './components/AccountSummarySection';
import { localizeApiMessage, TRANSLATIONS, type Language } from './i18n/translations';

const TEXT_SIZE_STORAGE_KEY = 'harbor_comfort_text_large';
const LANG_STORAGE_KEY = 'harbor_language';

type ActiveSection = 'home' | 'transaction' | 'summary';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      return window.localStorage.getItem(LANG_STORAGE_KEY) === 'kn' ? 'kn' : 'en';
    } catch {
      return 'en';
    }
  });

  const [largeText, setLargeText] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [token, setToken] = useState<string | null>(null);
  const [account, setAccount] = useState<AccountRecord | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [activeSection, setActiveSection] = useState<ActiveSection>('home');
  const [mode, setMode] = useState<ActionMode>('deposit');
  const [txFeedback, setTxFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [balanceNotice, setBalanceNotice] = useState<string | null>(null);
  const [checkingBalance, setCheckingBalance] = useState(false);

  const [editingName, setEditingName] = useState(false);
  const [holderInput, setHolderInput] = useState('');
  const [nameFeedback, setNameFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    if (largeText) {
      root.classList.add('comfort-large');
    } else {
      root.classList.remove('comfort-large');
    }
    try {
      window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, String(largeText));
    } catch {
      // Ignore storage errors
    }
  }, [largeText]);

  const handleLoginSubmit = async (details: {
    holderName: string;
    accountNumber: string;
    email: string;
    phone: string;
    openingBalance: string;
  }) => {
    setSubmitting(true);
    setLoginError(null);
    const res = await loginOrOpenAccount(details);
    if (res.ok && res.token && res.account) {
      setToken(res.token);
      setAccount(res.account);
      setActiveSection('home');
      setTxFeedback(null);
      setBalanceNotice(null);
      setNameFeedback(null);
    } else {
      setLoginError(localizeApiMessage(res, lang, 'login'));
    }
    setSubmitting(false);
  };

  const handleLogout = () => {
    setToken(null);
    setAccount(null);
    setActiveSection('home');
    setTxFeedback(null);
    setBalanceNotice(null);
    setNameFeedback(null);
    setLoginError(null);
    setEditingName(false);
  };

  const handleCheckBalance = async () => {
    if (!token) return;
    setCheckingBalance(true);
    const res = await checkAccountBalance(token);
    if (res.ok && res.account) {
      setAccount(res.account);
      const timeLabel = new Intl.DateTimeFormat(lang === 'kn' ? 'kn-IN' : 'en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date());
      setBalanceNotice(
        `${t.balanceVerifiedPrefix} ${res.account.holderName}: ${formatInrFromPaise(
          res.account.balancePaise
        )} (${t.checkedAtLabel} ${timeLabel}).`
      );
      setActiveSection('home');
    } else {
      if (res.code === 'UNAUTHORIZED' || res.code === 'SESSION_EXPIRED') {
        handleLogout();
        setLoginError(localizeApiMessage(res, lang, 'balance'));
      } else {
        setBalanceNotice(localizeApiMessage(res, lang, 'balance'));
      }
    }
    setCheckingBalance(false);
  };

  const handleDeposit = async (amount: string, note: string) => {
    if (!token) return;
    setSubmitting(true);
    setTxFeedback(null);
    const res = await submitDeposit(token, amount, note);
    if (res.ok && res.account) {
      setAccount(res.account);
      setTxFeedback({
        type: 'success',
        text: `${localizeApiMessage(res, lang, 'deposit')} ${t.availableLabel} ${formatInrFromPaise(
          res.account.balancePaise
        )}.`,
      });
      setBalanceNotice(null);
    } else {
      if (res.code === 'UNAUTHORIZED' || res.code === 'SESSION_EXPIRED') {
        handleLogout();
        setLoginError(localizeApiMessage(res, lang, 'deposit'));
      } else {
        setTxFeedback({
          type: 'error',
          text: localizeApiMessage(res, lang, 'deposit'),
        });
      }
    }
    setSubmitting(false);
  };

  const handleWithdraw = async (amount: string, note: string) => {
    if (!token) return;
    setSubmitting(true);
    setTxFeedback(null);
    const res = await submitWithdrawal(token, amount, note);
    if (res.ok && res.account) {
      setAccount(res.account);
      setTxFeedback({
        type: 'success',
        text: `${localizeApiMessage(res, lang, 'withdraw')} ${t.availableLabel} ${formatInrFromPaise(
          res.account.balancePaise
        )}.`,
      });
      setBalanceNotice(null);
    } else {
      if (res.code === 'UNAUTHORIZED' || res.code === 'SESSION_EXPIRED') {
        handleLogout();
        setLoginError(localizeApiMessage(res, lang, 'withdraw'));
      } else {
        setTxFeedback({
          type: 'error',
          text: localizeApiMessage(res, lang, 'withdraw'),
        });
      }
    }
    setSubmitting(false);
  };

  const handleSaveHolderName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSubmitting(true);
    setNameFeedback(null);
    const res = await updateHolderName(token, holderInput);
    if (res.ok && res.account) {
      setAccount(res.account);
      setEditingName(false);
      setNameFeedback({
        type: 'success',
        text: localizeApiMessage(res, lang, 'rename'),
      });
    } else {
      setNameFeedback({
        type: 'error',
        text: localizeApiMessage(res, lang, 'rename'),
      });
    }
    setSubmitting(false);
  };

  const openTransactionSection = (targetMode: ActionMode = mode) => {
    setMode(targetMode);
    setTxFeedback(null);
    setActiveSection('transaction');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              if (account) setActiveSection('home');
            }}
            className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
          >
            {t.brandName}
          </a>

          {account ? (
            <nav
              aria-label="Primary"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              <button
                type="button"
                onClick={() => setActiveSection('home')}
                className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                  activeSection === 'home' ? 'text-slate-900 underline underline-offset-4' : ''
                }`}
              >
                {t.navOverview}
              </button>
              <button
                type="button"
                onClick={() => openTransactionSection('deposit')}
                className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                  activeSection === 'transaction' ? 'text-slate-900 underline underline-offset-4' : ''
                }`}
              >
                {t.navTransactions}
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('summary')}
                className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                  activeSection === 'summary' ? 'text-slate-900 underline underline-offset-4' : ''
                }`}
              >
                {t.navSummary}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                {t.navLogout}
              </button>
            </nav>
          ) : (
            <div className="hidden md:block" />
          )}

          <div className="flex items-center shrink-0">
            {account ? (
              <button
                type="button"
                onClick={handleCheckBalance}
                disabled={checkingBalance}
                className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                {checkingBalance ? t.checkingBtn : t.checkBalanceBtn}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setLang((prev) => (prev === 'en' ? 'kn' : 'en'))}
                className="px-4 py-2 text-sm font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {lang === 'en' ? 'ಕನ್ನಡ' : 'English'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8">
        {/* Workspace Comfort Toolbar: Language (English / ಕನ್ನಡ) + Text Size */}
        <div className="flex flex-wrap items-center justify-end gap-4 no-print">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
              {t.languageLabel}
            </span>
            <div className="inline-flex p-1 bg-slate-200/70 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  lang === 'en'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('kn')}
                aria-pressed={lang === 'kn'}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  lang === 'kn'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ಕನ್ನಡ
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
              {t.textSizeLabel}
            </span>
            <div className="inline-flex p-1 bg-slate-200/70 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setLargeText(false)}
                aria-pressed={!largeText}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  !largeText
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.textStandard}
              </button>
              <button
                type="button"
                onClick={() => setLargeText(true)}
                aria-pressed={largeText}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  largeText
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.textLarge}
              </button>
            </div>
          </div>
        </div>

        {/* Unauthenticated: Login / Open Account Page */}
        {!account ? (
          <LoginPage
            lang={lang}
            submitting={submitting}
            error={loginError}
            onSubmit={handleLoginSubmit}
          />
        ) : (
          <>
            {/* Welcome Greeting */}
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {t.welcomePrefix} {account.holderName}
              </h1>
              <p className="text-base text-slate-600 mt-1">{t.dashboardSubtitle}</p>
            </div>

            {/* Balance & Holder Record Anchor */}
            <section
              aria-labelledby="balance-heading"
              className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-6 border-b border-slate-200">
                <div>
                  <p className="text-sm font-medium text-slate-500">{t.accountHolderLabel}</p>
                  <h2 id="balance-heading" className="text-xl font-semibold text-slate-900 mt-1">
                    {account.holderName}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1.5">
                    <span className="font-numeric">{account.accountNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{account.email}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.openedLabel} {formatTimestamp(account.createdAt, lang)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingName((prev) => !prev);
                    setHolderInput(account.holderName);
                    setNameFeedback(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start no-print"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{editingName ? t.closeBtn : t.editNameBtn}</span>
                </button>
              </div>

              {editingName && (
                <form
                  onSubmit={handleSaveHolderName}
                  className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3 no-print"
                >
                  <label htmlFor="holder-name-input" className="block text-sm font-medium text-slate-800">
                    {t.updateNameLabel}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="holder-name-input"
                      type="text"
                      required
                      maxLength={75}
                      value={holderInput}
                      onChange={(e) => setHolderInput(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 text-base bg-white border border-slate-300 rounded-lg focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                    >
                      {t.saveNameBtn}
                    </button>
                  </div>
                </form>
              )}

              {nameFeedback && (
                <div
                  role="status"
                  className={`p-3.5 rounded-lg border text-sm flex items-start gap-2.5 ${
                    nameFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-red-50 border-red-200 text-red-950'
                  }`}
                >
                  {nameFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{nameFeedback.text}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-600">{t.availableBalanceLabel}</p>
                  <p className="text-4xl sm:text-5xl font-numeric font-bold tracking-tight text-slate-900 mt-2">
                    {formatInrFromPaise(account.balancePaise)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCheckBalance}
                  disabled={checkingBalance}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto no-print"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${checkingBalance ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{checkingBalance ? t.verifyingBalanceBtn : t.verifyBalanceBtn}</span>
                </button>
              </div>

              {balanceNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-950 flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{balanceNotice}</span>
                </div>
              )}
            </section>

            {/* Icon-Based Section Launcher: 1. Make Transaction, 2. Account Summary, + Check Balance */}
            <section aria-labelledby="launcher-heading" className="space-y-4 no-print">
              <h2 id="launcher-heading" className="text-lg font-semibold text-slate-900">
                {t.sectionLauncherHeading}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <button
                  type="button"
                  onClick={() => openTransactionSection('deposit')}
                  aria-pressed={activeSection === 'transaction'}
                  className={`text-left p-6 rounded-xl border transition-colors flex items-start gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                    activeSection === 'transaction'
                      ? 'bg-emerald-50/70 border-emerald-600'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                    <ArrowLeftRight className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{t.cardTransactionTitle}</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">{t.cardTransactionDesc}</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSection('summary')}
                  aria-pressed={activeSection === 'summary'}
                  className={`text-left p-6 rounded-xl border transition-colors flex items-start gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                    activeSection === 'summary'
                      ? 'bg-slate-100 border-slate-900'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                    <ClipboardList className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{t.cardSummaryTitle}</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">{t.cardSummaryDesc}</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleCheckBalance}
                  disabled={checkingBalance}
                  className="text-left p-6 rounded-xl border bg-white border-slate-200 hover:border-slate-300 transition-colors flex items-start gap-4 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                >
                  <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 text-emerald-800 flex items-center justify-center shrink-0">
                    <IndianRupee className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{t.cardBalanceTitle}</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">{t.cardBalanceDesc}</p>
                  </div>
                </button>
              </div>
            </section>

            {/* Opened Section View */}
            {activeSection === 'transaction' && (
              <TransactionPanel
                lang={lang}
                mode={mode}
                onModeChange={setMode}
                currentBalancePaise={account.balancePaise}
                submitting={submitting}
                feedback={txFeedback}
                onClearFeedback={() => setTxFeedback(null)}
                onDeposit={handleDeposit}
                onWithdraw={handleWithdraw}
                onBackHome={() => setActiveSection('home')}
              />
            )}

            {activeSection === 'summary' && (
              <AccountSummarySection
                lang={lang}
                account={account}
                onLogout={handleLogout}
                onBackHome={() => setActiveSection('home')}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
          <span>{t.footerLeft}</span>
          <span>{t.footerRight}</span>
        </div>
      </footer>
    </div>
  );
}
