import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { formatInrFromPaise } from '../api/accountClient';
import { TRANSLATIONS, type Language } from '../i18n/translations';

export type ActionMode = 'deposit' | 'withdraw';

interface TransactionPanelProps {
  lang: Language;
  mode: ActionMode;
  onModeChange: (mode: ActionMode) => void;
  currentBalancePaise: number;
  submitting: boolean;
  feedback: { type: 'success' | 'error'; text: string } | null;
  onClearFeedback: () => void;
  onDeposit: (amount: string, note: string) => Promise<void>;
  onWithdraw: (amount: string, note: string) => Promise<void>;
  onBackHome: () => void;
}

const INR_PRESET_AMOUNTS = ['100', '500', '1000', '2000', '5000'];

export const TransactionPanel: React.FC<TransactionPanelProps> = ({
  lang,
  mode,
  onModeChange,
  currentBalancePaise,
  submitting,
  feedback,
  onClearFeedback,
  onDeposit,
  onWithdraw,
  onBackHome,
}) => {
  const t = TRANSLATIONS[lang];
  const [amountInput, setAmountInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

  const isDeposit = mode === 'deposit';

  const handleModeSwitch = (nextMode: ActionMode) => {
    onModeChange(nextMode);
    onClearFeedback();
  };

  const handlePresetClick = (preset: string) => {
    setAmountInput(preset);
    onClearFeedback();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDeposit) {
      await onDeposit(amountInput, noteInput);
    } else {
      await onWithdraw(amountInput, noteInput);
    }
    setAmountInput('');
    setNoteInput('');
  };

  const trimmed = amountInput.trim().replace(/^₹/, '').replace(/,/g, '');
  const numericPreviewPaise = /^\d+(\.\d{1,2})?$/.test(trimmed)
    ? Math.round(Number(trimmed) * 100)
    : null;
  const previewResultPaise =
    numericPreviewPaise !== null && numericPreviewPaise > 0
      ? isDeposit
        ? currentBalancePaise + numericPreviewPaise
        : currentBalancePaise - numericPreviewPaise
      : null;

  return (
    <section
      id="transactions"
      aria-labelledby="transaction-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h2 id="transaction-heading" className="text-xl font-semibold text-slate-900">
            {t.txHeading}
          </h2>
          <p className="text-sm text-slate-600 mt-1">{t.txSubtitle}</p>
        </div>

        <div
          role="tablist"
          aria-label={t.txHeading}
          className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isDeposit}
            onClick={() => handleModeSwitch('deposit')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
              isDeposit
                ? 'bg-white text-emerald-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.depositTab}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isDeposit}
            onClick={() => handleModeSwitch('withdraw')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
              !isDeposit
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            <span>{t.withdrawTab}</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <label htmlFor="tx-amount" className="text-base font-medium text-slate-900">
              {isDeposit ? t.amountToDeposit : t.amountToWithdraw}
            </label>
            <span className="text-sm text-slate-600">
              {t.availableLabel}{' '}
              <span className="font-numeric font-semibold text-slate-900">
                {formatInrFromPaise(currentBalancePaise)}
              </span>
            </span>
          </div>

          <div className="relative">
            <span
              aria-hidden="true"
              className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-numeric font-semibold text-slate-500 select-none"
            >
              ₹
            </span>
            <input
              id="tx-amount"
              name="amount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                if (feedback) onClearFeedback();
              }}
              className="w-full pl-10 pr-4 py-3.5 text-xl font-numeric font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            />
          </div>

          <div className="mt-3">
            <p className="text-xs font-medium text-slate-500 mb-2">{t.quickAmountsLabel}</p>
            <div className="flex flex-wrap gap-2">
              {INR_PRESET_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  className="px-3.5 py-2 text-sm font-numeric font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                >
                  {isDeposit ? `+₹${Number(preset).toLocaleString('en-IN')}` : `-₹${Number(preset).toLocaleString('en-IN')}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="tx-note" className="block text-sm font-medium text-slate-800 mb-2">
            {t.noteLabel} <span className="font-normal text-slate-500">{t.optionalTag}</span>
          </label>
          <input
            id="tx-note"
            name="note"
            type="text"
            maxLength={90}
            placeholder={isDeposit ? t.notePlaceholderDeposit : t.notePlaceholderWithdraw}
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            className="w-full px-4 py-3 text-base text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
          />
        </div>

        {previewResultPaise !== null && (
          <div className="px-4 py-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-slate-700">
              {previewResultPaise < 0 ? t.previewExceeds : t.previewAfter}
            </span>
            <span
              className={`font-numeric font-semibold ${
                previewResultPaise < 0 ? 'text-red-700' : 'text-slate-900'
              }`}
            >
              {previewResultPaise < 0
                ? `${t.shortByPrefix} ${formatInrFromPaise(Math.abs(previewResultPaise))}`
                : formatInrFromPaise(previewResultPaise)}
            </span>
          </div>
        )}

        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`p-4 rounded-lg border flex items-start gap-3 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-red-50 border-red-200 text-red-950'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="text-sm leading-relaxed">
              <p className="font-semibold">
                {feedback.type === 'success' ? t.txSuccessTitle : t.txErrorTitle}
              </p>
              <p className="mt-0.5">{feedback.text}</p>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className={`inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isDeposit
                  ? 'bg-emerald-700 hover:bg-emerald-800 focus-visible:outline-emerald-700'
                  : 'bg-slate-900 hover:bg-slate-800 focus-visible:outline-slate-900'
              }`}
            >
              {isDeposit ? (
                <ArrowDownLeft className="w-5 h-5" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="w-5 h-5" aria-hidden="true" />
              )}
              <span>
                {submitting
                  ? t.processingBtn
                  : isDeposit
                    ? t.depositSubmitBtn
                    : t.withdrawSubmitBtn}
              </span>
            </button>

            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{t.backToHomeBtn}</span>
            </button>
          </div>

          <p className="text-xs text-slate-500">{t.txRuleHint}</p>
        </div>
      </form>
    </section>
  );
};
