import React, { useState } from 'react';
import { UserCheck, AlertCircle, Landmark } from 'lucide-react';
import { TRANSLATIONS, type Language } from '../i18n/translations';

interface LoginPageProps {
  lang: Language;
  submitting: boolean;
  error: string | null;
  onSubmit: (details: {
    holderName: string;
    accountNumber: string;
    email: string;
    phone: string;
    openingBalance: string;
  }) => Promise<void>;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  lang,
  submitting,
  error,
  onSubmit,
}) => {
  const t = TRANSLATIONS[lang];
  const [holderName, setHolderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [openingBalance, setOpeningBalance] = useState('1000');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      holderName,
      accountNumber,
      email,
      phone,
      openingBalance,
    });
  };

  return (
    <div className="max-w-2xl mx-auto w-full">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-8">
        <div className="flex items-start gap-4 pb-6 border-b border-slate-200">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <Landmark className="w-6 h-6 text-emerald-700" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {t.loginTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-1.5 leading-relaxed">
              {t.loginSubtitle}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label htmlFor="login-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
              {t.holderNameLabel}
            </label>
            <input
              id="login-name"
              name="holderName"
              type="text"
              required
              autoComplete="name"
              placeholder={t.holderNamePlaceholder}
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
              className="w-full px-4 py-3 text-base text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="login-acct" className="block text-sm font-semibold text-slate-800 mb-1.5">
                {t.accountNumberLabel}
              </label>
              <input
                id="login-acct"
                name="accountNumber"
                type="text"
                required
                autoComplete="off"
                placeholder={t.accountNumberPlaceholder}
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                className="w-full px-4 py-3 text-base font-numeric uppercase text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              />
            </div>

            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-slate-800 mb-1.5">
                {t.emailLabel}
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder={t.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 text-base text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="login-phone" className="block text-sm font-semibold text-slate-800 mb-1.5">
                {t.phoneLabel}{' '}
                <span className="font-normal text-slate-500">{t.optionalTag}</span>
              </label>
              <input
                id="login-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder={t.phonePlaceholder}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 text-base font-numeric text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              />
            </div>

            <div>
              <label htmlFor="login-opening" className="block text-sm font-semibold text-slate-800 mb-1.5">
                {t.openingBalanceLabel}
              </label>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-numeric font-semibold text-slate-500"
                >
                  ₹
                </span>
                <input
                  id="login-opening"
                  name="openingBalance"
                  type="text"
                  inputMode="decimal"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  className="w-full pl-9 pr-4 py-3 text-base font-numeric text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                />
              </div>
              <p className="text-xs text-slate-500 mt-1.5">{t.openingBalanceHint}</p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-950 flex items-start gap-3 text-sm"
            >
              <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              <UserCheck className="w-5 h-5" aria-hidden="true" />
              <span>{submitting ? t.loginSubmittingBtn : t.loginSubmitBtn}</span>
            </button>
            <p className="text-xs text-slate-500">{t.loginFooterNote}</p>
          </div>
        </form>
      </div>
    </div>
  );
};
