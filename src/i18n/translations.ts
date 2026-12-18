import type { AccountApiResponse, TransactionType } from '../types/account';
import { formatInrFromPaise } from '../api/accountClient';

export type Language = 'en' | 'kn';

export const TRANSLATIONS = {
  en: {
    brandName: 'Harbor Simple Bank',
    navOverview: 'Home',
    navTransactions: 'Transactions',
    navSummary: 'Summary',
    navLogout: 'Sign Out',
    checkBalanceBtn: 'Check Balance',
    checkingBtn: 'Checking...',
    languageLabel: 'Language:',
    textSizeLabel: 'Text Size:',
    textStandard: 'Standard',
    textLarge: 'Large Text',

    // Login Page
    loginTitle: 'Sign In or Open Your Account',
    loginSubtitle:
      'Enter your details below. Existing account numbers load your saved record, and new account numbers create a fresh Indian Rupee account in the C ledger.',
    holderNameLabel: 'Full Name',
    holderNamePlaceholder: 'e.g., Asha Rao',
    accountNumberLabel: 'Account Number',
    accountNumberPlaceholder: 'e.g., SB104288 (4–20 letters or digits)',
    emailLabel: 'Email Address',
    emailPlaceholder: 'e.g., asha.rao@example.com',
    phoneLabel: 'Phone Number',
    optionalTag: '(optional)',
    phonePlaceholder: 'e.g., +91 98765 43210',
    openingBalanceLabel: 'Starting Balance for New Account (₹)',
    openingBalanceHint: 'Used only when opening a new account number for the first time.',
    loginSubmitBtn: 'Continue to Account',
    loginSubmittingBtn: 'Opening Account...',
    loginFooterNote: 'All account records, deposits, and withdrawals are saved using the C backend.',

    // Dashboard & Section Launcher Icons
    welcomePrefix: 'Welcome,',
    dashboardSubtitle:
      'Choose an option below to check your balance, make a transaction, or view your account summary.',
    sectionLauncherHeading: 'Choose What You Want to Do',
    cardTransactionTitle: '1. Make a Transaction',
    cardTransactionDesc: 'Deposit money into your account or withdraw up to your balance.',
    cardSummaryTitle: '2. Account Summary',
    cardSummaryDesc: 'View your full account details, totals, and transaction history.',
    cardBalanceTitle: 'Check Balance',
    cardBalanceDesc: 'Verify your latest available balance directly from the C ledger.',

    // Balance & Account Card
    accountHolderLabel: 'Account Holder',
    openedLabel: 'Opened',
    editNameBtn: 'Edit Name',
    closeBtn: 'Close',
    updateNameLabel: 'Update Account Holder Name',
    saveNameBtn: 'Save Name',
    availableBalanceLabel: 'Current Available Balance',
    verifyBalanceBtn: 'Verify Current Balance',
    verifyingBalanceBtn: 'Checking Balance...',
    balanceVerifiedPrefix: 'Balance verified for',
    checkedAtLabel: 'checked at',

    // Transaction Section
    txHeading: 'Make a Transaction',
    txSubtitle: 'Choose whether to deposit money or withdraw money in Indian Rupees (₹).',
    depositTab: 'Deposit',
    withdrawTab: 'Withdraw',
    amountToDeposit: 'Amount to Deposit (₹)',
    amountToWithdraw: 'Amount to Withdraw (₹)',
    availableLabel: 'Available balance:',
    quickAmountsLabel: 'Quick amounts:',
    noteLabel: 'Note or Reason',
    notePlaceholderDeposit: 'For example: Salary, Allowance, or Family gift',
    notePlaceholderWithdraw: 'For example: Groceries, Bills, or Cash spending',
    previewExceeds: 'This amount is more than your available balance.',
    previewAfter: 'Estimated balance after this transaction:',
    shortByPrefix: 'Short by',
    txSuccessTitle: 'Transaction Complete',
    txErrorTitle: 'Transaction Not Completed',
    depositSubmitBtn: 'Deposit Funds',
    withdrawSubmitBtn: 'Withdraw Funds',
    processingBtn: 'Processing...',
    txRuleHint:
      'Invalid amounts (₹0 or negative) and withdrawals above your balance are automatically rejected.',
    backToHomeBtn: 'Back to All Options',

    // Summary Section
    summaryHeading: 'Account Summary',
    summarySubtitle: 'Complete overview of your account record and every transaction saved on file.',
    printSummaryBtn: 'Print Summary',
    switchAccountBtn: 'Switch / Sign Out',
    emailMetaLabel: 'Email',
    phoneMetaLabel: 'Phone',
    summaryHolder: 'Account Holder',
    summaryBalance: 'Current Balance',
    summaryDeposited: 'Total Deposited',
    summaryWithdrawn: 'Total Withdrawn',
    summaryAvailableNow: 'Available now',
    summaryIncludesOpening: 'Includes opening balance',
    summaryEntriesSingle: 'recorded entry',
    summaryEntriesPlural: 'recorded entries',
    recentActivityHeading: 'Recent Activity',
    lastUpdatedLabel: 'Last updated',
    searchPlaceholder: 'Search notes or amounts...',
    filterAll: 'All',
    filterDeposits: 'Deposits',
    filterWithdrawals: 'Withdrawals',
    emptyTitle: 'No matching activity entries',
    emptyDesc: 'Try clearing your search or choosing "All" to see your full account history.',
    colDateTime: 'Date & Time',
    colActivity: 'Activity',
    colNote: 'Note',
    colAmount: 'Amount',
    colBalanceAfter: 'Balance After',
    txOpen: 'Opened',
    txDeposit: 'Deposit',
    txWithdraw: 'Withdrawal',
    txRename: 'Name Update',
    footerLeft: 'Harbor Simple Bank · Indian Rupee Account Record',
    footerRight: 'All balances, deposits, and withdrawals are validated and saved by the C backend ledger.',
    loadingErrorTitle: 'Unable to load account record',
    tryAgainBtn: 'Try Again',
  },
  kn: {
    brandName: 'ಹಾರ್ಬರ್ ಸಿಂಪಲ್ ಬ್ಯಾಂಕ್',
    navOverview: 'ಮುಖಪುಟ',
    navTransactions: 'ವಹಿವಾಟು',
    navSummary: 'ಸಾರಾಂಶ',
    navLogout: 'ಲಾಗ್ ಔಟ್',
    checkBalanceBtn: 'ಬಾಕಿ ಪರಿಶೀಲಿಸಿ',
    checkingBtn: 'ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
    languageLabel: 'ಭಾಷೆ:',
    textSizeLabel: 'ಅಕ್ಷರದ ಗಾತ್ರ:',
    textStandard: 'ಸಾಮಾನ್ಯ',
    textLarge: 'ದೊಡ್ಡ ಅಕ್ಷರ',

    // Login Page
    loginTitle: 'ಲಾಗಿನ್ ಮಾಡಿ ಅಥವಾ ಹೊಸ ಖಾತೆ ತೆರೆಯಿರಿ',
    loginSubtitle:
      'ಕೆಳಗೆ ನಿಮ್ಮ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ. ಹಳೆಯ ಖಾತೆ ಸಂಖ್ಯೆಯು ನಿಮ್ಮ ಉಳಿಸಿದ ಖಾತೆಯನ್ನು ತೆರೆಯುತ್ತದೆ, ಮತ್ತು ಹೊಸ ಸಂಖ್ಯೆಯು C ಲೆಡ್ಜರ್‌ನಲ್ಲಿ ಹೊಸ ರೂಪಾಯಿ ಖಾತೆಯನ್ನು ರಚಿಸುತ್ತದೆ.',
    holderNameLabel: 'ಪೂರ್ಣ ಹೆಸರು',
    holderNamePlaceholder: 'ಉದಾ: ಆಶಾ ರಾವ್',
    accountNumberLabel: 'ಖಾತೆ ಸಂಖ್ಯೆ',
    accountNumberPlaceholder: 'ಉದಾ: SB104288 (4–20 ಅಕ್ಷರಗಳು ಅಥವಾ ಅಂಕಿಗಳು)',
    emailLabel: 'ಇಮೇಲ್ ವಿಳಾಸ',
    emailPlaceholder: 'ಉದಾ: asha.rao@example.com',
    phoneLabel: 'ಫೋನ್ ಸಂಖ್ಯೆ',
    optionalTag: '(ಐಚ್ಛಿಕ)',
    phonePlaceholder: 'ಉದಾ: +91 98765 43210',
    openingBalanceLabel: 'ಹೊಸ ಖಾತೆಗೆ ಪ್ರಾರಂಭಿಕ ಬಾಕಿ (₹)',
    openingBalanceHint: 'ಮೊದಲ ಬಾರಿಗೆ ಹೊಸ ಖಾತೆ ಸಂಖ್ಯೆಯನ್ನು ತೆರೆಯುವಾಗ ಮಾತ್ರ ಬಳಸಲಾಗುತ್ತದೆ.',
    loginSubmitBtn: 'ಖಾತೆಗೆ ಮುಂದುವರಿಯಿರಿ',
    loginSubmittingBtn: 'ಖಾತೆ ತೆರೆಯಲಾಗುತ್ತಿದೆ...',
    loginFooterNote: 'ಎಲ್ಲಾ ಖಾತೆ ವಿವರಗಳು, ಠೇವಣಿ ಮತ್ತು ಹಿಂಪಡೆಯುವಿಕೆಗಳನ್ನು C ಬ್ಯಾಕ್‌ಎಂಡ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಸಲಾಗುತ್ತದೆ.',

    // Dashboard & Section Launcher Icons
    welcomePrefix: 'ಸ್ವಾಗತ,',
    dashboardSubtitle:
      'ನಿಮ್ಮ ಬಾಕಿ ಪರಿಶೀಲಿಸಲು, ವಹಿವಾಟು ಮಾಡಲು ಅಥವಾ ಖಾತೆ ಸಾರಾಂಶವನ್ನು ನೋಡಲು ಕೆಳಗಿನ ಆಯ್ಕೆಯನ್ನು ಆರಿಸಿ.',
    sectionLauncherHeading: 'ನೀವು ಏನು ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?',
    cardTransactionTitle: '1. ವಹಿವಾಟು ಮಾಡಿ',
    cardTransactionDesc: 'ನಿಮ್ಮ ಖಾತೆಗೆ ಹಣ ಜಮೆ ಮಾಡಿ ಅಥವಾ ಲಭ್ಯವಿರುವ ಬಾಕಿಯೊಳಗೆ ಹಣ ಹಿಂಪಡೆಯಿರಿ.',
    cardSummaryTitle: '2. ಖಾತೆ ಸಾರಾಂಶ',
    cardSummaryDesc: 'ನಿಮ್ಮ ಪೂರ್ಣ ಖಾತೆ ವಿವರಗಳು, ಒಟ್ಟು ಮೊತ್ತ ಮತ್ತು ವಹಿವಾಟು ಇತಿಹಾಸವನ್ನು ನೋಡಿ.',
    cardBalanceTitle: 'ಬಾಕಿ ಪರಿಶೀಲಿಸಿ',
    cardBalanceDesc: 'C ಲೆಡ್ಜರ್‌ನಿಂದ ನಿಮ್ಮ ಇತ್ತೀಚಿನ ಲಭ್ಯವಿರುವ ಬಾಕಿಯನ್ನು ತಕ್ಷಣವೇ ದೃಢೀಕರಿಸಿ.',

    // Balance & Account Card
    accountHolderLabel: 'ಖಾತೆದಾರರು',
    openedLabel: 'ತೆರೆದ ದಿನಾಂಕ',
    editNameBtn: 'ಹೆಸರು ಬದಲಿಸಿ',
    closeBtn: 'ಮುಚ್ಚಿ',
    updateNameLabel: 'ಖಾತೆದಾರರ ಹೆಸರನ್ನು ನವೀಕರಿಸಿ',
    saveNameBtn: 'ಹೆಸರು ಉಳಿಸಿ',
    availableBalanceLabel: 'ಪ್ರಸ್ತುತ ಲಭ್ಯವಿರುವ ಬಾಕಿ',
    verifyBalanceBtn: 'ಪ್ರಸ್ತುತ ಬಾಕಿ ದೃಢೀಕರಿಸಿ',
    verifyingBalanceBtn: 'ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
    balanceVerifiedPrefix: 'ಬಾಕಿ ದೃಢೀಕರಿಸಲಾಗಿದೆ:',
    checkedAtLabel: 'ಪರಿಶೀಲಿಸಿದ ಸಮಯ',

    // Transaction Section
    txHeading: 'ವಹಿವಾಟು ಮಾಡಿ',
    txSubtitle: 'ಭಾರತೀಯ ರೂಪಾಯಿಗಳಲ್ಲಿ (₹) ಹಣವನ್ನು ಜಮೆ ಮಾಡಬೇಕೆ ಅಥವಾ ಹಿಂಪಡೆಯಬೇಕೆ ಎಂಬುದನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    depositTab: 'ಠೇವಣಿ (ಜಮೆ)',
    withdrawTab: 'ಹಣ ಹಿಂಪಡೆಯಿರಿ',
    amountToDeposit: 'ಜಮೆ ಮಾಡಬೇಕಾದ ಮೊತ್ತ (₹)',
    amountToWithdraw: 'ಹಿಂಪಡೆಯಬೇಕಾದ ಮೊತ್ತ (₹)',
    availableLabel: 'ಲಭ್ಯವಿರುವ ಬಾಕಿ:',
    quickAmountsLabel: 'ತ್ವರಿತ ಮೊತ್ತಗಳು:',
    noteLabel: 'ಟಿಪ್ಪಣಿ ಅಥವಾ ಕಾರಣ',
    notePlaceholderDeposit: 'ಉದಾಹರಣೆಗೆ: ಸಂಬಳ, ಭತ್ಯೆ, ಅಥವಾ ಕುಟುಂಬದ ಉಡುಗೊರೆ',
    notePlaceholderWithdraw: 'ಉದಾಹರಣೆಗೆ: ದಿನಸಿ, ಬಿಲ್‌ಗಳು, ಅಥವಾ ನಗದು ವೆಚ್ಚ',
    previewExceeds: 'ಈ ಮೊತ್ತವು ನಿಮ್ಮ ಲಭ್ಯವಿರುವ ಬಾಕಿಗಿಂತ ಹೆಚ್ಚಾಗಿದೆ.',
    previewAfter: 'ಈ ವಹಿವಾಟಿನ ನಂತರದ ಅಂದಾಜು ಬಾಕಿ:',
    shortByPrefix: 'ಕೊರತೆ:',
    txSuccessTitle: 'ವಹಿವಾಟು ಪೂರ್ಣಗೊಂಡಿದೆ',
    txErrorTitle: 'ವಹಿವಾಟು ಪೂರ್ಣಗೊಳ್ಳಲಿಲ್ಲ',
    depositSubmitBtn: 'ಹಣ ಜಮೆ ಮಾಡಿ',
    withdrawSubmitBtn: 'ಹಣ ಹಿಂಪಡೆಯಿರಿ',
    processingBtn: 'ಪ್ರಕ್ರಿಯೆಯಲ್ಲಿದೆ...',
    txRuleHint:
      'ಅಮಾನ್ಯ ಮೊತ್ತಗಳು (₹0 ಅಥವಾ ಋಣಾತ್ಮಕ) ಮತ್ತು ಬಾಕಿಗಿಂತ ಹೆಚ್ಚಿನ ಹಿಂಪಡೆಯುವಿಕೆಯನ್ನು ತಾನಾಗಿಯೇ ತಿರಸ್ಕರಿಸಲಾಗುತ್ತದೆ.',
    backToHomeBtn: 'ಎಲ್ಲಾ ಆಯ್ಕೆಗಳಿಗೆ ಹಿಂತಿರುಗಿ',

    // Summary Section
    summaryHeading: 'ಖಾತೆ ಸಾರಾಂಶ',
    summarySubtitle: 'ನಿಮ್ಮ ಖಾತೆ ದಾಖಲೆ ಮತ್ತು ಉಳಿಸಲಾದ ಪ್ರತಿಯೊಂದು ವಹಿವಾಟಿನ ಸಂಪೂರ್ಣ ವಿವರ.',
    printSummaryBtn: 'ಸಾರಾಂಶ ಮುದ್ರಿಸಿ',
    switchAccountBtn: 'ಖಾತೆ ಬದಲಿಸಿ / ಲಾಗ್ ಔಟ್',
    emailMetaLabel: 'ಇಮೇಲ್',
    phoneMetaLabel: 'ಫೋನ್',
    summaryHolder: 'ಖಾತೆದಾರರು',
    summaryBalance: 'ಪ್ರಸ್ತುತ ಬಾಕಿ',
    summaryDeposited: 'ಒಟ್ಟು ಠೇವಣಿ',
    summaryWithdrawn: 'ಒಟ್ಟು ಹಿಂಪಡೆದ ಹಣ',
    summaryAvailableNow: 'ಈಗ ಲಭ್ಯವಿದೆ',
    summaryIncludesOpening: 'ಪ್ರಾರಂಭಿಕ ಬಾಕಿ ಒಳಗೊಂಡಿದೆ',
    summaryEntriesSingle: 'ದಾಖಲಾದ ವಹಿವಾಟು',
    summaryEntriesPlural: 'ದಾಖಲಾದ ವಹಿವಾಟುಗಳು',
    recentActivityHeading: 'ಇತ್ತೀಚಿನ ವಹಿವಾಟುಗಳು',
    lastUpdatedLabel: 'ಕೊನೆಯ ನವೀಕರಣ',
    searchPlaceholder: 'ಟಿಪ್ಪಣಿ ಅಥವಾ ಮೊತ್ತ ಹುಡುಕಿ...',
    filterAll: 'ಎಲ್ಲಾ',
    filterDeposits: 'ಠೇವಣಿಗಳು',
    filterWithdrawals: 'ಹಿಂಪಡೆಯುವಿಕೆಗಳು',
    emptyTitle: 'ಯಾವುದೇ ಹೊಂದಾಣಿಕೆಯ ವಹಿವಾಟುಗಳಿಲ್ಲ',
    emptyDesc: 'ನಿಮ್ಮ ಪೂರ್ಣ ಇತಿಹಾಸವನ್ನು ನೋಡಲು ಹುಡುಕಾಟವನ್ನು ತೆರವುಗೊಳಿಸಿ ಅಥವಾ "ಎಲ್ಲಾ" ಆಯ್ಕೆಮಾಡಿ.',
    colDateTime: 'ದಿನಾಂಕ ಮತ್ತು ಸಮಯ',
    colActivity: 'ಚಟುವಟಿಕೆ',
    colNote: 'ಟಿಪ್ಪಣಿ',
    colAmount: 'ಮೊತ್ತ',
    colBalanceAfter: 'ನಂತರದ ಬಾಕಿ',
    txOpen: 'ಖಾತೆ ತೆರೆಯಲಾಗಿದೆ',
    txDeposit: 'ಠೇವಣಿ',
    txWithdraw: 'ಹಿಂಪಡೆಯುವಿಕೆ',
    txRename: 'ಹೆಸರು ನವೀಕರಣ',
    footerLeft: 'ಹಾರ್ಬರ್ ಸಿಂಪಲ್ ಬ್ಯಾಂಕ್ · ಭಾರತೀಯ ರೂಪಾಯಿ ಖಾತೆ ದಾಖಲೆ',
    footerRight: 'ಎಲ್ಲಾ ಬಾಕಿ, ಠೇವಣಿ ಮತ್ತು ಹಿಂಪಡೆಯುವಿಕೆಗಳನ್ನು C ಬ್ಯಾಕ್‌ಎಂಡ್ ಲೆಡ್ಜರ್ ಪರಿಶೀಲಿಸಿ ಉಳಿಸುತ್ತದೆ.',
    loadingErrorTitle: 'ಖಾತೆ ದಾಖಲೆಯನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',
    tryAgainBtn: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
  },
} as const;

export function formatTxLabel(type: TransactionType, lang: Language): string {
  const t = TRANSLATIONS[lang];
  switch (type) {
    case 'OPEN':
      return t.txOpen;
    case 'DEPOSIT':
      return t.txDeposit;
    case 'WITHDRAW':
      return t.txWithdraw;
    case 'RENAME':
      return t.txRename;
    default:
      return type;
  }
}

export function localizeApiMessage(
  res: AccountApiResponse,
  lang: Language,
  action: 'deposit' | 'withdraw' | 'login' | 'rename' | 'balance'
): string {
  if (lang === 'en') {
    return res.ok
      ? res.message ?? 'Completed successfully.'
      : res.error ?? 'Unable to complete request.';
  }

  if (res.ok) {
    if (action === 'deposit' && res.amountPaise !== undefined) {
      return `${formatInrFromPaise(res.amountPaise)} ಯಶಸ್ವಿಯಾಗಿ ಜಮೆ ಮಾಡಲಾಗಿದೆ.`;
    }
    if (action === 'withdraw' && res.amountPaise !== undefined) {
      return `${formatInrFromPaise(res.amountPaise)} ಯಶಸ್ವಿಯಾಗಿ ಹಿಂಪಡೆಯಲಾಗಿದೆ.`;
    }
    if (action === 'rename') {
      return 'ಖಾತೆದಾರರ ಹೆಸರನ್ನು ನವೀಕರಿಸಲಾಗಿದೆ.';
    }
    if (action === 'login') {
      return res.isNewAccount
        ? 'ಹೊಸ ಖಾತೆ ರಚಿಸಲಾಗಿದೆ ಮತ್ತು ಉಳಿಸಲಾಗಿದೆ.'
        : 'ಮರಳಿ ಸ್ವಾಗತ. ನಿಮ್ಮ ಖಾತೆ ದಾಖಲೆ ಲೋಡ್ ಆಗಿದೆ.';
    }
    return 'ಖಾತೆ ದಾಖಲೆಯಿಂದ ಬಾಕಿ ದೃಢೀಕರಿಸಲಾಗಿದೆ.';
  }

  switch (res.code) {
    case 'INVALID_AMOUNT':
      return action === 'withdraw'
        ? 'ಹಿಂಪಡೆಯುವಿಕೆ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ₹0.00 ಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಮಾನ್ಯ ರೂಪಾಯಿ ಮೊತ್ತವನ್ನು ನಮೂದಿಸಿ.'
        : 'ಠೇವಣಿ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ₹0.00 ಕ್ಕಿಂತ ಹೆಚ್ಚಿನ ಮಾನ್ಯ ರೂಪಾಯಿ ಮೊತ್ತವನ್ನು ನಮೂದಿಸಿ.';
    case 'INSUFFICIENT_FUNDS': {
      const req = res.requestedPaise ? formatInrFromPaise(res.requestedPaise) : '';
      const bal = res.balancePaise !== undefined ? formatInrFromPaise(res.balancePaise) : '';
      const diff = res.shortfallPaise ? formatInrFromPaise(res.shortfallPaise) : '';
      return `ಹಿಂಪಡೆಯುವಿಕೆ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ: ನೀವು ಕೇಳಿದ ${req} ಮೊತ್ತವು ನಿಮ್ಮ ಲಭ್ಯವಿರುವ ಬಾಕಿ ${bal} ಗಿಂತ ${diff} ಹೆಚ್ಚಾಗಿದೆ.`;
    }
    case 'INVALID_ACCOUNT_NO':
      return 'ಖಾತೆ ಸಂಖ್ಯೆಯು 4 ರಿಂದ 20 ಅಕ್ಷರಗಳು ಅಥವಾ ಅಂಕಿಗಳನ್ನು ಹೊಂದಿರಬೇಕು (ಉದಾ: SB104288).';
    case 'INVALID_NAME':
      return 'ದಯವಿಟ್ಟು ಕನಿಷ್ಠ 2 ಅಕ್ಷರಗಳ ಪೂರ್ಣ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.';
    case 'INVALID_EMAIL':
      return 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ.';
    case 'INVALID_PHONE':
      return 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ಫೋನ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ (7–15 ಅಂಕಿಗಳು) ಅಥವಾ ಖಾಲಿ ಬಿಡಿ.';
    case 'ACCOUNT_MISMATCH':
      return 'ಈ ಖಾತೆ ಸಂಖ್ಯೆಯು ಬೇರೆ ಹೆಸರು ಅಥವಾ ಇಮೇಲ್ ವಿಳಾಸದೊಂದಿಗೆ ನೋಂದಾಯಿಸಲ್ಪಟ್ಟಿದೆ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.';
    case 'LIMIT_EXCEEDED':
      return 'ಗರಿಷ್ಠ ಖಾತೆ ಮಿತಿಯನ್ನು ಮೀರಿದ ಕಾರಣ ಈ ವಹಿವಾಟನ್ನು ತಿರಸ್ಕರಿಸಲಾಗಿದೆ.';
    case 'UNAUTHORIZED':
    case 'SESSION_EXPIRED':
      return 'ನಿಮ್ಮ ಸೆಷನ್ ಮುಗಿದಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಲಾಗಿನ್ ಮಾಡಿ.';
    default:
      return res.error ?? 'ವಿನಂತಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.';
  }
}
