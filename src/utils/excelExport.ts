import { PropAccount, Trade, UserSettings } from '../types/journal';
import { evaluateTradeReward } from './disciplineGamification';

const CSV_HEADERS = [
  '№',
  'Сделка',
  'Дата',
  'Время',
  'Пара',
  'Позиция',
  'Эмоция какая была?',
  'Риск',
  'SL',
  'R:R',
  'Соблюдал ли ты правила?',
  'Mukofot & XP (Discipline)',
  'Intizom Bahosi',
  'Прибыль %',
  'Итог ($)',
  'Результат',
  'Before Trade / Photo',
  'Причины сделки',
  'In Trade Photo',
  'After Trade / Photo',
  'Причины Stop Loss',
  'Торговая сессия',
  'Категория ошибки',
  'HTF Trend',
  'SMT Divergence about',
] as const;

const escapeCsvCell = (value: string | number | boolean | null | undefined): string => {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const ENGLISH_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const isBacktestAccount = (account?: PropAccount): boolean => Boolean(
  account?.account_type === 'backtest' ||
  account?.market_type === 'backtest' ||
  account?.firm === 'Backtest' ||
  account?.id?.toLowerCase().includes('backtest') ||
  account?.name?.toLowerCase().includes('backtest')
);

export const buildExportFileName = (account: PropAccount | undefined, ext: 'csv' | 'pdf'): string => {
  const cleanName = (account?.name || 'Journal')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '') || 'Journal';

  // Backtest hisoblarida joriy oy va yil qo'shilmaydi — faqat foydalanuvchi bergan nom bilan yuklanadi
  if (isBacktestAccount(account)) {
    return `${cleanName}.${ext}`;
  }

  const now = new Date();
  const year = now.getFullYear();
  const monthName = ENGLISH_MONTHS[now.getMonth()];
  return `${cleanName}_${year}_${monthName}.${ext}`;
};

export const exportTradesToCSV = (
  trades: Trade[],
  settings: UserSettings,
  activeAccount?: PropAccount
): void => {
  const initialBalance = activeAccount?.initial_balance || settings.initial_balance || 50000;

  const rows = trades.map((t, idx) => {
    const isWin = t.net_pnl > 0;
    const isLoss = t.net_pnl < 0;
    const resultText = isWin ? 'Прибыльная (Win)' : isLoss ? 'Убыточная (Loss)' : 'БУ (BE)';
    const rulesText = (t.followed_rules !== undefined ? t.followed_rules : t.session_sweep) ? 'ДА' : 'НЕТ';
    const emotionText = t.mental_state || 'NO';
    const reward = evaluateTradeReward(t);
    const pnlPct = ((t.net_pnl / initialBalance) * 100).toFixed(2);

    return [
      idx + 1,
      t.id,
      t.date,
      t.time,
      t.instrument,
      t.direction,
      emotionText,
      t.risk_percent !== undefined ? t.risk_percent : 0.2,
      t.sl_pips !== undefined ? t.sl_pips : isLoss ? -1 : 0,
      t.rr_ratio !== undefined ? t.rr_ratio : isWin ? 2.5 : isLoss ? -1 : 0,
      rulesText,
      reward.badge,
      reward.labelUz,
      `${pnlPct}%`,
      Number(t.net_pnl.toFixed(2)),
      resultText,
      t.before_photo || t.chart_url || '-',
      t.entry_reason || t.notes || '-',
      t.in_trade_photo || '-',
      t.after_photo || '-',
      t.sl_reason || (isLoss ? 'Bozor kutilgan yo‘nalishda yurmadi' : '-'),
      t.trading_session || '17:00 – 21:00 (NY Ochiq sessiyasi)',
      t.mistake_category || (isWin ? '🟢 Нет ошибки (TP)' : 'Savdo xatosi / Sabrsizlik'),
      t.htf_trend || '🟢 Bullish',
      t.smt_divergence || '-',
    ];
  });

  const csvLines = [
    CSV_HEADERS.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  // UTF-8 BOM ensures Cyrillic and Uzbek characters render cleanly in Excel / WPS Office
  const csvContent = '\uFEFF' + csvLines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const fileName = buildExportFileName(activeAccount, 'csv');
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const exportTradesToExcel = exportTradesToCSV;
