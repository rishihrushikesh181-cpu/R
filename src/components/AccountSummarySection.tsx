import React, { useMemo, useState } from 'react';
import { Printer, LogOut, Search, ArrowLeft } from 'lucide-react';
import type { AccountRecord } from '../types/account';
import { formatInrFromPaise, formatTimestamp } from '../api/accountClient';
import { formatTxLabel, TRANSLATIONS, type Language } from '../i18n/translations';

interface AccountSummarySectionProps {
  lang: Language;
  account: AccountRecord;
  onLogout: () => void;
  onBackHome: () => void;
}

type HistoryFilter = 'ALL' | 'DEPOSIT' | 'WITHDRAW';

export const AccountSummarySection: React.FC<AccountSummarySectionProps> = ({
  lang,
  account,
  onLogout,
  onBackHome,
}) => {
  const t = TRANSLATIONS[lang];
  const [filter, setFilter] = useState<HistoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTransactions = useMemo(() => {
    const reversed = [...account.transactions].reverse();
    return reversed.filter((tx) => {
      if (filter !== 'ALL' && tx.type !== filter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          tx.note.toLowerCase().includes(q) ||
          tx.type.toLowerCase().includes(q) ||
          tx.amountFormatted.includes(q)
        );
      }
      return true;
    });
  }, [account.transactions, filter, searchQuery]);

  return (
    <section
      id="summary"
      aria-labelledby="summary-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h2 id="summary-heading" className="text-xl font-semibold text-slate-900">
            {t.summaryHeading}
          </h2>
          <p className="text-sm text-slate-600 mt-1">{t.summarySubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 no-print">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.backToHomeBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>{t.printSummaryBtn}</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{t.switchAccountBtn}</span>
          </button>
        </div>
      </div>

      {/* Structured Summary Grid */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pb-6 border-b border-slate-200">
        <div>
          <dt className="text-sm text-slate-500">{t.summaryHolder}</dt>
          <dd className="text-lg font-semibold text-slate-900 mt-1">{account.holderName}</dd>
          <dd className="text-xs font-numeric text-slate-500 mt-0.5">{account.accountNumber}</dd>
          <dd className="text-xs text-slate-500 mt-1">
            {t.emailMetaLabel}: {account.email}
            {account.phone ? ` · ${t.phoneMetaLabel}: ${account.phone}` : ''}
          </dd>
        </div>

        <div>
          <dt className="text-sm text-slate-500">{t.summaryBalance}</dt>
          <dd className="text-lg font-numeric font-semibold text-slate-900 mt-1">
            {formatInrFromPaise(account.balancePaise)}
          </dd>
          <dd className="text-xs text-slate-500 mt-0.5">{t.summaryAvailableNow}</dd>
        </div>

        <div>
          <dt className="text-sm text-slate-500">{t.summaryDeposited}</dt>
          <dd className="text-lg font-numeric font-semibold text-emerald-700 mt-1">
            +{formatInrFromPaise(account.totalDepositedPaise)}
          </dd>
          <dd className="text-xs text-slate-500 mt-0.5">{t.summaryIncludesOpening}</dd>
        </div>

        <div>
          <dt className="text-sm text-slate-500">{t.summaryWithdrawn}</dt>
          <dd className="text-lg font-numeric font-semibold text-slate-900 mt-1">
            -{formatInrFromPaise(account.totalWithdrawnPaise)}
          </dd>
          <dd className="text-xs text-slate-500 mt-0.5">
            {account.totalTransactions}{' '}
            {account.totalTransactions === 1 ? t.summaryEntriesSingle : t.summaryEntriesPlural}
          </dd>
        </div>
      </dl>

      {/* Activity Ledger Controls */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span className="text-base font-semibold text-slate-900">{t.recentActivityHeading}</span>
            <span aria-hidden="true">·</span>
            <span>
              {t.lastUpdatedLabel} {formatTimestamp(account.updatedAt, lang)}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 no-print">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={t.searchPlaceholder}
                placeholder={t.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-56 pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 self-start sm:self-auto">
              {(['ALL', 'DEPOSIT', 'WITHDRAW'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filter === tab
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'ALL'
                    ? t.filterAll
                    : tab === 'DEPOSIT'
                      ? t.filterDeposits
                      : t.filterWithdrawals}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Ledger Table */}
        {filteredTransactions.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg">
            <p className="text-base font-medium text-slate-800">{t.emptyTitle}</p>
            <p className="text-sm text-slate-500 mt-1">{t.emptyDesc}</p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">{t.colDateTime}</th>
                  <th className="py-3 px-4">{t.colActivity}</th>
                  <th className="py-3 px-4">{t.colNote}</th>
                  <th className="py-3 px-4 text-right">{t.colAmount}</th>
                  <th className="py-3 px-4 text-right">{t.colBalanceAfter}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredTransactions.map((tx) => {
                  const isCredit = tx.type === 'DEPOSIT' || tx.type === 'OPEN';
                  const isDebit = tx.type === 'WITHDRAW';
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {formatTimestamp(tx.timestamp, lang)}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {formatTxLabel(tx.type, lang)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{tx.note}</td>
                      <td
                        className={`py-3.5 px-4 text-right font-numeric font-semibold whitespace-nowrap ${
                          isCredit
                            ? 'text-emerald-700'
                            : isDebit
                              ? 'text-slate-900'
                              : 'text-slate-500'
                        }`}
                      >
                        {tx.type === 'RENAME'
                          ? '—'
                          : isCredit
                            ? `+${formatInrFromPaise(tx.amountPaise)}`
                            : `-${formatInrFromPaise(tx.amountPaise)}`}
                      </td>
                      <td className="py-3.5 px-4 text-right font-numeric text-slate-700 whitespace-nowrap">
                        {formatInrFromPaise(tx.balanceAfterPaise)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
