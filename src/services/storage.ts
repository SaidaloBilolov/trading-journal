import { ChecklistItem, Trade, UserSettings, PropAccount, StrategyProfile } from '../types/journal';
import { DEFAULT_CHECKLIST_ITEMS, DEFAULT_SETTINGS, INITIAL_TRADES } from '../constants/initialData';
import { getSupabaseClient } from './supabase';

const TRADES_STORAGE_KEY = 'trading_journal_sdelkalar_v2_tradovate';
const TRADES_BACKUP_KEY = 'trading_journal_sdelkalar_backup_v1';
const PENDING_SYNC_TRADES_KEY = 'trading_journal_pending_sync_v1';
const PENDING_DELETE_TRADES_KEY = 'trading_journal_pending_delete_v1';
const SETTINGS_STORAGE_KEY = 'trading_journal_sozlamalar_v2_tradovate';
const CHECKLIST_STORAGE_KEY = 'trading_journal_tekshiruv_v2_tradovate';
const PROP_ACCOUNTS_STORAGE_KEY = 'trading_journal_prop_accounts_v1';
const PROP_ACCOUNTS_BACKUP_KEY = 'trading_journal_prop_accounts_backup_v1';
const ACTIVE_ACCOUNT_STORAGE_KEY = 'trading_journal_active_account_id_v1';
const SAFETY_SNAPSHOT_KEY = 'trading_journal_safety_snapshot_v1';

export const DEFAULT_PROP_ACCOUNTS: PropAccount[] = [
  {
    id: 'acc-tradify',
    name: 'Tradify 50K',
    firm: 'Tradify',
    market_type: 'futures',
    drawdown_type: 'trailing',
    initial_balance: 50000,
    trailing_drawdown_amount: 2000,
    daily_loss_limit: 1000,
    max_contracts: 5,
    created_at: '2026-10-01T00:00:00Z',
    is_active: true,
    description: 'Tradovate MNQ / MGC mikro sdelkalar hisobi (Trailing DD ko‘tariladi)',
  },
];

export const SHAXZOD_DEFAULT_ACCOUNTS: PropAccount[] = [
  {
    id: 'acc-shaxzod-prop',
    name: 'Shaxzod Prop 50K',
    firm: 'Tradify',
    market_type: 'futures',
    drawdown_type: 'trailing',
    initial_balance: 50000,
    trailing_drawdown_amount: 2000,
    daily_loss_limit: 1000,
    max_contracts: 5,
    created_at: '2026-11-20T00:00:00Z',
    is_active: true,
    description: 'owner:shaxzod | Shaxzodning prop hisobi',
  },
];

const getUserSlug = (username?: string): string => {
  return (username || 'said').toLowerCase().replace(/[^a-z0-9]/g, '');
};

export const buildAccountIdForUser = (username?: string): string => {
  const cleanUser = (username || 'said').toLowerCase();
  if (cleanUser === 'said') return `acc-${Date.now()}`;
  if (cleanUser === 'shaxzod') return `acc-shaxzod-${Date.now()}`;
  const slug = getUserSlug(cleanUser) || 'user';
  return `acc-u-${slug}-${Date.now()}`;
};

export const getUserFilteredAccounts = (allAccounts: PropAccount[], username: string): PropAccount[] => {
  const cleanUser = (username || 'said').toLowerCase();
  if (cleanUser === 'shaxzod') {
    const shaxzodAccs = allAccounts.filter(
      (a) => (a.description && a.description.toLowerCase().includes('owner:shaxzod')) || a.id.includes('shaxzod')
    );
    if (shaxzodAccs.length > 0) return shaxzodAccs;
    return SHAXZOD_DEFAULT_ACCOUNTS;
  }

  if (cleanUser === 'said') {
    // Saida'lo (Said) accounts: legacy accounts without owner tag or explicitly owner:said
    return allAccounts.filter((a) => {
      const desc = (a.description || '').toLowerCase();
      if (a.id.includes('shaxzod') || a.id.startsWith('acc-u-') || desc.includes('owner:shaxzod')) {
        return false;
      }
      const ownerMatch = desc.match(/owner:([^\s|]+)/);
      if (ownerMatch && ownerMatch[1] !== 'said') return false;
      return true;
    });
  }

  // Any new Google or registered user: strictly isolated to their own accounts
  const userSlug = getUserSlug(cleanUser);
  return allAccounts.filter((a) => {
    const desc = (a.description || '').toLowerCase();
    return (
      desc.includes(`owner:${cleanUser}`) ||
      (userSlug.length > 0 && a.id.startsWith(`acc-u-${userSlug}-`))
    );
  });
};

// Helper: Prop Accounts (dual local backup so accounts never disappear)
export const getLocalPropAccounts = (): PropAccount[] => {
  const tryParse = (raw: string | null): PropAccount[] | null => {
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as PropAccount[];
      }
    } catch {
      return null;
    }
    return null;
  };

  try {
    const primary = tryParse(localStorage.getItem(PROP_ACCOUNTS_STORAGE_KEY));
    if (primary) return primary;

    const backup = tryParse(localStorage.getItem(PROP_ACCOUNTS_BACKUP_KEY));
    if (backup) {
      localStorage.setItem(PROP_ACCOUNTS_STORAGE_KEY, JSON.stringify(backup));
      return backup;
    }

    localStorage.setItem(PROP_ACCOUNTS_STORAGE_KEY, JSON.stringify(DEFAULT_PROP_ACCOUNTS));
    localStorage.setItem(PROP_ACCOUNTS_BACKUP_KEY, JSON.stringify(DEFAULT_PROP_ACCOUNTS));
    return DEFAULT_PROP_ACCOUNTS;
  } catch (e) {
    console.error('Lokal prop hisoblarni o‘qishda xatolik:', e);
    return DEFAULT_PROP_ACCOUNTS;
  }
};

export const setLocalPropAccounts = (accounts: PropAccount[]): void => {
  if (!Array.isArray(accounts)) return;
  try {
    const serialized = JSON.stringify(accounts);
    localStorage.setItem(PROP_ACCOUNTS_STORAGE_KEY, serialized);
    if (accounts.length > 0) {
      localStorage.setItem(PROP_ACCOUNTS_BACKUP_KEY, serialized);
    }
  } catch (e) {
    console.error('Lokal prop hisoblarni saqlashda xatolik:', e);
  }
};

export const recoverAccountsFromTrades = (
  existingAccounts: PropAccount[],
  trades: Trade[],
  username?: string
): PropAccount[] => {
  const cleanUser = (username || 'said').toLowerCase();
  const userSlug = getUserSlug(cleanUser);
  const knownIds = new Set(existingAccounts.map((a) => a.id));
  const missingByAcc = new Map<string, Trade[]>();

  for (const t of trades) {
    const accId = t.account_id || 'acc-tradify';
    if (knownIds.has(accId)) continue;

    // Only recover accounts belonging to the active user
    if (cleanUser === 'said') {
      if (accId.includes('shaxzod') || accId.startsWith('acc-u-')) continue;
    } else if (cleanUser === 'shaxzod') {
      if (!accId.includes('shaxzod')) continue;
    } else {
      if (!userSlug || !accId.startsWith(`acc-u-${userSlug}-`)) continue;
    }

    const list = missingByAcc.get(accId) || [];
    list.push(t);
    missingByAcc.set(accId, list);
  }

  if (missingByAcc.size === 0) return existingAccounts;

  const standardSizes = [500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 150000, 200000];
  const recovered: PropAccount[] = [];

  missingByAcc.forEach((accTrades, accId) => {
    const sample = accTrades[0];
    const name = sample.account_name || accId;
    const lowerName = name.toLowerCase();
    const isBacktest = lowerName.includes('backtest') || accId.toLowerCase().includes('backtest');
    const isReal = lowerName.includes('real') || lowerName.includes('shaxsiy');
    const isPerps =
      !isBacktest &&
      (lowerName.includes('perp') || lowerName.includes('hyro') || lowerName.includes('breakout'));
    const isFx =
      !isBacktest &&
      !isPerps &&
      (lowerName.includes('fx') ||
        lowerName.includes('forex') ||
        lowerName.includes('ftmo') ||
        lowerName.includes('funded') ||
        lowerName.includes('10k') ||
        lowerName.includes('5k'));

    let initialBalance = 50000;
    const kMatch = lowerName.match(/(\d+)\s*k\b/);
    if (kMatch) {
      initialBalance = Number(kMatch[1]) * 1000;
    } else {
      const pctTrade = accTrades.find(
        (tr) => tr.net_pnl && tr.pnl_percent && Math.abs(tr.pnl_percent) > 0.01
      );
      if (pctTrade && pctTrade.pnl_percent) {
        const estimated = Math.abs((pctTrade.net_pnl / pctTrade.pnl_percent) * 100);
        const closest = standardSizes.reduce((prev, curr) =>
          Math.abs(curr - estimated) < Math.abs(prev - estimated) ? curr : prev
        );
        if (Math.abs(closest - estimated) / closest < 0.15) {
          initialBalance = closest;
        }
      }
    }

    const isShaxzod = accId.includes('shaxzod') || lowerName.includes('shaxzod');
    const ownerPrefix = isShaxzod ? 'owner:shaxzod' : `owner:${cleanUser}`;

    recovered.push({
      id: accId,
      name,
      firm: isBacktest ? 'Backtest' : isPerps ? 'Tradeify Perps' : isFx ? 'Boshqa FX Prop' : 'Tradify',
      market_type: isBacktest ? 'backtest' : isPerps ? 'perps' : isFx ? 'forex' : 'futures',
      account_type: isBacktest ? 'backtest' : isReal ? 'real' : 'prop',
      drawdown_type: isPerps || isFx || isReal ? 'static' : 'trailing',
      initial_balance: initialBalance,
      trailing_drawdown_amount: isPerps || isFx ? Math.round(initialBalance * 0.1) : Math.round(initialBalance * 0.04),
      daily_loss_limit: Math.round(initialBalance * 0.05),
      max_contracts: 5,
      created_at: sample.created_at || new Date().toISOString(),
      is_active: false,
      description: `${ownerPrefix} | Bulutdan tiklangan hisob`,
    });
  });

  const merged = [...existingAccounts, ...recovered];
  setLocalPropAccounts(merged);
  return merged;
};

export const getActiveAccountId = (): string => {
  try {
    const saved = localStorage.getItem(ACTIVE_ACCOUNT_STORAGE_KEY);
    if (saved) return saved;
  } catch (e) {
    // fallback
  }
  return 'acc-tradify';
};

export const setActiveAccountId = (id: string): void => {
  try {
    localStorage.setItem(ACTIVE_ACCOUNT_STORAGE_KEY, id);
  } catch (e) {
    console.error('Faol hisobni saqlashda xatolik:', e);
  }
};

const normalizeTradesList = (parsed: Trade[]): Trade[] =>
  parsed.map((t) => ({
    ...t,
    account_id: t.account_id || 'acc-tradify',
    account_name: t.account_name || 'Tradify 50K',
  }));

// Helper: LocalStorage with dual backup + quota protection
export const getLocalTrades = (): Trade[] => {
  const tryParseTrades = (raw: string | null): Trade[] | null => {
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return normalizeTradesList(parsed as Trade[]);
      }
    } catch {
      return null;
    }
    return null;
  };

  try {
    const primary = tryParseTrades(localStorage.getItem(TRADES_STORAGE_KEY));
    if (primary) return primary;

    const backup = tryParseTrades(localStorage.getItem(TRADES_BACKUP_KEY));
    if (backup) {
      try {
        localStorage.setItem(TRADES_STORAGE_KEY, JSON.stringify(backup));
      } catch {
        // ignore quota error during recovery
      }
      return backup;
    }

    // Seed initial demo trades only if neither primary nor backup exists at all
    if (!localStorage.getItem(TRADES_STORAGE_KEY) && !localStorage.getItem(TRADES_BACKUP_KEY)) {
      localStorage.setItem(TRADES_STORAGE_KEY, JSON.stringify(INITIAL_TRADES));
      localStorage.setItem(TRADES_BACKUP_KEY, JSON.stringify(INITIAL_TRADES));
      return INITIAL_TRADES;
    }

    return INITIAL_TRADES;
  } catch (e) {
    console.error('Lokal sdelkalarni o‘qishda xatolik:', e);
    return INITIAL_TRADES;
  }
};

export const setLocalTrades = (trades: Trade[]): void => {
  if (!Array.isArray(trades)) return;
  try {
    const serialized = JSON.stringify(trades);
    localStorage.setItem(TRADES_STORAGE_KEY, serialized);
    if (trades.length > 0) {
      localStorage.setItem(TRADES_BACKUP_KEY, serialized);
    }
  } catch (e) {
    // QuotaExceededError protection: strip oversized inline base64 images from local cache only so core trade records survive
    console.warn('LocalStorage hajmi to‘ldi, yengillashtirilgan kesh saqlanmoqda:', e);
    try {
      const lightweight = trades.map((t) => ({
        ...t,
        before_photo: t.before_photo?.startsWith('data:') ? '' : t.before_photo,
        in_trade_photo: t.in_trade_photo?.startsWith('data:') ? '' : t.in_trade_photo,
        after_photo: t.after_photo?.startsWith('data:') ? '' : t.after_photo,
        chart_url: t.chart_url?.startsWith('data:') ? '' : t.chart_url,
      }));
      localStorage.setItem(TRADES_STORAGE_KEY, JSON.stringify(lightweight));
    } catch (innerErr) {
      console.error('Lokal sdelkalarni saqlashda xatolik:', innerErr);
    }
  }
};

const getSettingsStorageKey = (username?: string): string => {
  const cleanUser = (username || 'said').toLowerCase();
  if (cleanUser === 'said') return SETTINGS_STORAGE_KEY;
  return `${SETTINGS_STORAGE_KEY}_u_${getUserSlug(cleanUser) || 'user'}`;
};

const getChecklistStorageKey = (username?: string): string => {
  const cleanUser = (username || 'said').toLowerCase();
  if (cleanUser === 'said') return CHECKLIST_STORAGE_KEY;
  return `${CHECKLIST_STORAGE_KEY}_u_${getUserSlug(cleanUser) || 'user'}`;
};

export const getLocalSettings = (username?: string): UserSettings => {
  try {
    const key = getSettingsStorageKey(username);
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch (e) {
    console.error('Lokal sozlamalarni o‘qishda xatolik:', e);
    return DEFAULT_SETTINGS;
  }
};

export const setLocalSettings = (settings: UserSettings, username?: string): void => {
  try {
    const key = getSettingsStorageKey(username);
    localStorage.setItem(key, JSON.stringify(settings));
  } catch (e) {
    console.error('Lokal sozlamalarni saqlashda xatolik:', e);
  }
};

export const getLocalChecklistItems = (username?: string): ChecklistItem[] => {
  try {
    const key = getChecklistStorageKey(username);
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(DEFAULT_CHECKLIST_ITEMS));
      return DEFAULT_CHECKLIST_ITEMS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Lokal checklist shartlarini o‘qishda xatolik:', e);
    return DEFAULT_CHECKLIST_ITEMS;
  }
};

export const setLocalChecklistItems = (items: ChecklistItem[], username?: string): void => {
  try {
    const key = getChecklistStorageKey(username);
    localStorage.setItem(key, JSON.stringify(items));
  } catch (e) {
    console.error('Lokal checklist shartlarini saqlashda xatolik:', e);
  }
};

export const resolveStrategies = (
  settings: UserSettings,
  checklistItems: ChecklistItem[]
): { strategies: StrategyProfile[]; activeStrategy: StrategyProfile } => {
  const safeFallbackItems =
    checklistItems && checklistItems.length > 0
      ? checklistItems
      : DEFAULT_CHECKLIST_ITEMS.map((it) => ({ ...it }));

  if (Array.isArray(settings.strategies) && settings.strategies.length > 0) {
    const strategies = settings.strategies.map((s) => ({
      ...s,
      items: Array.isArray(s.items) && s.items.length > 0 ? s.items : safeFallbackItems,
    }));
    const active =
      strategies.find((s) => s.id === settings.active_strategy_id) || strategies[0];
    return { strategies, activeStrategy: active };
  }

  const initialStrategy: StrategyProfile = {
    id: settings.active_strategy_id || 'strat-1',
    name: settings.strategy_name || (settings.strategy_type === 'classic' ? 'Classic Texnik Tahlil' : 'ICT Smart Money'),
    type: settings.strategy_type || 'ict',
    min_checklist_score: settings.min_checklist_score || 4,
    items: safeFallbackItems,
  };
  return { strategies: [initialStrategy], activeStrategy: initialStrategy };
};

export const getPendingSyncIds = (): string[] => {
  try {
    const raw = localStorage.getItem(PENDING_SYNC_TRADES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const addPendingSyncId = (id: string): void => {
  try {
    const set = new Set(getPendingSyncIds());
    set.add(id);
    localStorage.setItem(PENDING_SYNC_TRADES_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage errors
  }
};

const removePendingSyncIds = (ids: string[]): void => {
  try {
    const removeSet = new Set(ids);
    const next = getPendingSyncIds().filter((id) => !removeSet.has(id));
    localStorage.setItem(PENDING_SYNC_TRADES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
};

const getPendingDeleteIds = (): string[] => {
  try {
    const raw = localStorage.getItem(PENDING_DELETE_TRADES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const addPendingDeleteIds = (ids: string[]): void => {
  if (ids.length === 0) return;
  try {
    const set = new Set(getPendingDeleteIds());
    ids.forEach((id) => set.add(id));
    localStorage.setItem(PENDING_DELETE_TRADES_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage errors
  }
};

const removePendingDeleteIds = (ids: string[]): void => {
  if (ids.length === 0) return;
  try {
    const removeSet = new Set(ids);
    const next = getPendingDeleteIds().filter((id) => !removeSet.has(id));
    localStorage.setItem(PENDING_DELETE_TRADES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
};

export const getPendingSyncCount = (): number => {
  return getPendingSyncIds().length + getPendingDeleteIds().length;
};

export const saveSafetySnapshot = (reason: string): void => {
  try {
    const snapshot = {
      reason,
      created_at: new Date().toISOString(),
      trades: getLocalTrades(),
      accounts: getLocalPropAccounts(),
    };
    localStorage.setItem(SAFETY_SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota error for optional safety snapshot
  }
};

const mapTradeToSupabaseRow = (t: Trade) => ({
  id: t.id,
  account_id: t.account_id || 'acc-tradify',
  account_name: t.account_name || 'Tradify 50K',
  strategy_id: t.strategy_id || '',
  strategy_name: t.strategy_name || '',
  date: t.date,
  time: t.time || '',
  instrument: t.instrument,
  direction: t.direction,
  quantity: Number.isFinite(Number(t.quantity)) ? Number(t.quantity) : 1,
  entry_price: Number.isFinite(Number(t.entry_price)) ? Number(t.entry_price) : 0,
  stop_loss: Number.isFinite(Number(t.stop_loss)) ? Number(t.stop_loss) : 0,
  exit_price: Number.isFinite(Number(t.exit_price)) ? Number(t.exit_price) : 0,
  gross_pnl: Number.isFinite(Number(t.gross_pnl)) ? Number(t.gross_pnl) : 0,
  commission: Number.isFinite(Number(t.commission)) ? Number(t.commission) : 0,
  net_pnl: Number.isFinite(Number(t.net_pnl)) ? Number(t.net_pnl) : 0,
  duration: t.duration || '0m',
  checklist_score: Number.isFinite(Number(t.checklist_score)) ? Number(t.checklist_score) : 0,
  checklist_total: Number.isFinite(Number(t.checklist_total)) ? Number(t.checklist_total) : 5,
  discipline: t.discipline || 'PARTIAL',
  session_sweep: Boolean(t.session_sweep || t.asia_sweep || t.london_sweep || t.ny_sweep),
  asia_sweep: Boolean(t.asia_sweep),
  london_sweep: Boolean(t.london_sweep),
  ny_sweep: Boolean(t.ny_sweep),
  htf_fvg_ob: Boolean(t.htf_fvg_ob),
  ltf_confirmation: Boolean(t.ltf_confirmation),
  clear_target: Boolean(t.clear_target),
  risk_shield_ok: Boolean(t.risk_shield_ok),
  mental_state: t.mental_state || 'NO',
  risk_percent: Number.isFinite(Number(t.risk_percent)) ? Number(t.risk_percent) : 0.2,
  sl_pips: Number.isFinite(Number(t.sl_pips)) ? Number(t.sl_pips) : 0,
  rr_ratio: Number.isFinite(Number(t.rr_ratio)) ? Number(t.rr_ratio) : 0,
  followed_rules: t.followed_rules !== undefined ? Boolean(t.followed_rules) : true,
  pnl_percent: Number.isFinite(Number(t.pnl_percent)) ? Number(t.pnl_percent) : 0,
  result_tag: t.result_tag || 'PROFIT',
  before_photo: t.before_photo || '',
  in_trade_photo: t.in_trade_photo || '',
  after_photo: t.after_photo || '',
  entry_reason: t.entry_reason || '',
  sl_reason: t.sl_reason || '',
  trading_session: t.trading_session || '',
  news: t.news || '',
  mistake_category: t.mistake_category || '',
  htf_trend: t.htf_trend || '',
  smt_divergence: t.smt_divergence || '',
  smt_nq: t.smt_nq || '',
  smt_es: t.smt_es || '',
  notes: t.notes || '',
  chart_url: t.chart_url || '',
  created_at: t.created_at || new Date().toISOString(),
});

const safeSupabaseUpsert = async (
  client: NonNullable<ReturnType<typeof getSupabaseClient>>,
  trades: Trade[]
): Promise<{ error: { message: string } | null }> => {
  if (trades.length === 0) return { error: null };
  let rows: Record<string, unknown>[] = trades.map((t) => ({ ...mapTradeToSupabaseRow(t) }));

  // Retry stripping any optional column that doesn't exist in older live Supabase tables (e.g., ny_sweep / strategy_id / PGRST204)
  for (let attempt = 0; attempt < 12; attempt++) {
    const { error } = await client.from('sdelkalar').upsert(rows, { onConflict: 'id' });
    if (!error) return { error: null };

    const msg = error.message || '';
    const match = msg.match(/Could not find the '([^']+)' column|column "?([^"\s]+)"? of relation/i);
    const missingCol = match?.[1] || match?.[2];
    if (!missingCol || !(missingCol in rows[0])) {
      return { error };
    }
    rows = rows.map((row) => {
      const next = { ...row };
      delete next[missingCol];
      return next;
    });
  }

  return { error: { message: 'Upsert retries exhausted' } };
};

const mapSupabaseRowToTrade = (row: any, localFallback?: Trade): Trade => ({
  id: row.id,
  account_id: row.account_id || localFallback?.account_id || 'acc-tradify',
  account_name: row.account_name || localFallback?.account_name || 'Tradify 50K',
  strategy_id: row.strategy_id !== undefined ? (row.strategy_id || '') : (localFallback?.strategy_id || ''),
  strategy_name: row.strategy_name !== undefined ? (row.strategy_name || '') : (localFallback?.strategy_name || ''),
  date: row.date,
  time: row.time || '',
  instrument: row.instrument,
  direction: row.direction,
  quantity: Number(row.quantity) || 1,
  entry_price: Number(row.entry_price) || 0,
  stop_loss: Number(row.stop_loss) || 0,
  exit_price: Number(row.exit_price) || 0,
  gross_pnl: Number(row.gross_pnl) || 0,
  commission: Number(row.commission) || 0,
  net_pnl: Number(row.net_pnl) || 0,
  duration: row.duration || '0m',
  checklist_score: Number(row.checklist_score) || 0,
  checklist_total: Number(row.checklist_total) || 5,
  discipline: row.discipline || 'PARTIAL',
  session_sweep: Boolean(row.session_sweep),
  asia_sweep: row.asia_sweep !== undefined ? Boolean(row.asia_sweep) : (localFallback?.asia_sweep ?? false),
  london_sweep: row.london_sweep !== undefined ? Boolean(row.london_sweep) : (localFallback?.london_sweep ?? false),
  ny_sweep: row.ny_sweep !== undefined ? Boolean(row.ny_sweep) : (localFallback?.ny_sweep ?? false),
  htf_fvg_ob: row.htf_fvg_ob !== undefined ? Boolean(row.htf_fvg_ob) : (localFallback?.htf_fvg_ob ?? false),
  ltf_confirmation: row.ltf_confirmation !== undefined ? Boolean(row.ltf_confirmation) : (localFallback?.ltf_confirmation ?? false),
  clear_target: row.clear_target !== undefined ? Boolean(row.clear_target) : (localFallback?.clear_target ?? false),
  risk_shield_ok: row.risk_shield_ok !== undefined ? Boolean(row.risk_shield_ok) : (localFallback?.risk_shield_ok ?? false),
  mental_state: row.mental_state || 'NO',
  risk_percent: Number(row.risk_percent) || 0.2,
  sl_pips: Number(row.sl_pips) || 0,
  rr_ratio: Number(row.rr_ratio) || 0,
  followed_rules: row.followed_rules !== undefined ? Boolean(row.followed_rules) : true,
  pnl_percent: Number(row.pnl_percent) || 0,
  result_tag: row.result_tag || 'PROFIT',
  before_photo: row.before_photo || '',
  in_trade_photo: row.in_trade_photo || '',
  after_photo: row.after_photo || '',
  entry_reason: row.entry_reason || '',
  sl_reason: row.sl_reason || '',
  trading_session: row.trading_session || '',
  news: row.news || '',
  mistake_category: row.mistake_category || '',
  htf_trend: row.htf_trend || '',
  smt_divergence: row.smt_divergence || '',
  smt_nq: row.smt_nq || '',
  smt_es: row.smt_es || '',
  notes: row.notes || '',
  chart_url: row.chart_url || '',
  created_at: row.created_at || new Date().toISOString(),
});

const fetchAllCloudRows = async (
  client: NonNullable<ReturnType<typeof getSupabaseClient>>
): Promise<{ rows: any[] | null; error: unknown }> => {
  const pageSize = 1000;
  const allRows: any[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await client
      .from('sdelkalar')
      .select('*')
      .order('date', { ascending: false })
      .order('time', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) {
      return { rows: null, error };
    }
    if (!data || data.length === 0) {
      break;
    }
    allRows.push(...data);
    if (data.length < pageSize) {
      break;
    }
    offset += pageSize;
  }

  return { rows: allRows, error: null };
};

// Async Unified Operations with Supabase Sync (paginated + conflict-safe + zero data loss)
export const fetchAllTrades = async (settings?: UserSettings): Promise<{ trades: Trade[]; isSupabase: boolean }> => {
  const currentSettings = settings || getLocalSettings();
  const client = getSupabaseClient(currentSettings.supabase_url, currentSettings.supabase_anon_key);
  const localBeforeSync = getLocalTrades();
  const pendingIds = new Set(getPendingSyncIds());
  const pendingDeleteIds = new Set(getPendingDeleteIds());

  if (client) {
    try {
      // Flush pending deletes first so deleted trades never come back from cloud
      if (pendingDeleteIds.size > 0) {
        const idsToDelete = Array.from(pendingDeleteIds);
        const { error: delErr } = await client.from('sdelkalar').delete().in('id', idsToDelete);
        if (!delErr) {
          removePendingDeleteIds(idsToDelete);
          pendingDeleteIds.clear();
        }
      }

      const { rows: data, error } = await fetchAllCloudRows(client);

      if (!error && data) {
        if (data.length === 0) {
          // Only seed INITIAL_TRADES when local is genuinely empty and no pending deletes emptied it
          const preservedLocal = localBeforeSync.filter((t) => !pendingDeleteIds.has(t.id));
          if (preservedLocal.length > 0) {
            const { error: seedErr } = await safeSupabaseUpsert(client, preservedLocal);
            if (!seedErr) {
              removePendingSyncIds(preservedLocal.map((t) => t.id));
            }
            setLocalTrades(preservedLocal);
            return { trades: preservedLocal, isSupabase: true };
          }

          if (pendingDeleteIds.size === 0 && !localStorage.getItem(TRADES_STORAGE_KEY)) {
            await safeSupabaseUpsert(client, INITIAL_TRADES);
            setLocalTrades(INITIAL_TRADES);
            return { trades: INITIAL_TRADES, isSupabase: true };
          }

          setLocalTrades([]);
          return { trades: [], isSupabase: true };
        }

        // Map cloud rows while excluding any trades awaiting offline deletion and preserving local optional fields
        const localBeforeMap = new Map(localBeforeSync.map((t) => [t.id, t]));
        const mapped: Trade[] = data
          .map((row) => mapSupabaseRowToTrade(row, localBeforeMap.get(row.id)))
          .filter((t) => !pendingDeleteIds.has(t.id));
        const mappedIds = new Set(mapped.map((t) => t.id));

        // One-time browser reconciliation for any locally-created trades that failed prior schema syncs (e.g., ny_sweep bug)
        const needsSchemaReconcile = localStorage.getItem('traderank_schema_reconcile_v1') !== 'done';

        // Preserve ALL locally created/updated trades that haven't synced to Supabase yet
        const pendingLocalTrades = localBeforeSync.filter(
          (t) =>
            !pendingDeleteIds.has(t.id) &&
            (pendingIds.has(t.id) || (needsSchemaReconcile && t.id.startsWith('tr-') && !mappedIds.has(t.id)))
        );
        let finalTrades = mapped;

        if (pendingLocalTrades.length > 0) {
          const pendingMap = new Map(pendingLocalTrades.map((t) => [t.id, t]));
          const withoutPending = mapped.filter((t) => !pendingMap.has(t.id));
          finalTrades = [...pendingLocalTrades, ...withoutPending];

          // Retry syncing pending local trades to Supabase cleanly
          const { error: retryErr } = await safeSupabaseUpsert(client, pendingLocalTrades);
          if (!retryErr) {
            removePendingSyncIds(pendingLocalTrades.map((t) => t.id));
            localStorage.setItem('traderank_schema_reconcile_v1', 'done');
          }
        } else if (needsSchemaReconcile) {
          localStorage.setItem('traderank_schema_reconcile_v1', 'done');
        }

        setLocalTrades(finalTrades);
        return { trades: finalTrades, isSupabase: true };
      }
    } catch (err) {
      console.warn('Supabase’dan sdelkalarni olishda xatolik, lokal xotiraga o‘tilmoqda:', err);
    }
  }

  // Fallback safely to local storage without losing any trade
  const safeLocal = localBeforeSync.filter((t) => !pendingDeleteIds.has(t.id));
  return { trades: safeLocal, isSupabase: false };
};

export const createTradeRecord = async (trade: Trade, settings?: UserSettings): Promise<{ success: boolean; isSupabase: boolean }> => {
  const currentSettings = settings || getLocalSettings();
  const client = getSupabaseClient(currentSettings.supabase_url, currentSettings.supabase_anon_key);

  // Update local storage and pending-sync queue first so data is never lost on network drop
  removePendingDeleteIds([trade.id]);
  addPendingSyncId(trade.id);
  const currentLocal = getLocalTrades();
  const updatedLocal = [trade, ...currentLocal.filter((t) => t.id !== trade.id)];
  setLocalTrades(updatedLocal);

  if (client) {
    try {
      const { error } = await safeSupabaseUpsert(client, [trade]);

      if (!error) {
        removePendingSyncIds([trade.id]);
        return { success: true, isSupabase: true };
      }
      console.warn('Supabase insert xatosi:', error.message);
    } catch (err) {
      console.warn('Supabase insert bajarilmadi:', err);
    }
  }

  return { success: true, isSupabase: false };
};

export const updateTradeRecord = async (trade: Trade, settings?: UserSettings): Promise<{ success: boolean; isSupabase: boolean }> => {
  const currentSettings = settings || getLocalSettings();
  const client = getSupabaseClient(currentSettings.supabase_url, currentSettings.supabase_anon_key);

  removePendingDeleteIds([trade.id]);
  addPendingSyncId(trade.id);
  const currentLocal = getLocalTrades();
  const existsLocally = currentLocal.some((t) => t.id === trade.id);
  const updatedLocal = existsLocally
    ? currentLocal.map((t) => (t.id === trade.id ? trade : t))
    : [trade, ...currentLocal];
  setLocalTrades(updatedLocal);

  if (client) {
    try {
      const { error } = await safeSupabaseUpsert(client, [trade]);

      if (!error) {
        removePendingSyncIds([trade.id]);
        return { success: true, isSupabase: true };
      }
      console.warn('Supabase update xatosi:', error.message);
    } catch (err) {
      console.warn('Supabase update xatosi:', err);
    }
  }

  return { success: true, isSupabase: false };
};

export const deleteTradeRecord = async (id: string, settings?: UserSettings): Promise<{ success: boolean; isSupabase: boolean }> => {
  const currentSettings = settings || getLocalSettings();
  const client = getSupabaseClient(currentSettings.supabase_url, currentSettings.supabase_anon_key);

  saveSafetySnapshot(`delete_trade_${id}`);
  removePendingSyncIds([id]);
  addPendingDeleteIds([id]);
  const currentLocal = getLocalTrades();
  const updatedLocal = currentLocal.filter((t) => t.id !== id);
  setLocalTrades(updatedLocal);

  if (client) {
    try {
      const { error } = await client.from('sdelkalar').delete().eq('id', id);
      if (!error) {
        removePendingDeleteIds([id]);
        return { success: true, isSupabase: true };
      }
    } catch (err) {
      console.warn('Supabase delete xatosi:', err);
    }
  }

  return { success: true, isSupabase: false };
};

export const deleteTradesByIds = async (ids: string[], settings?: UserSettings): Promise<void> => {
  if (ids.length === 0) return;
  saveSafetySnapshot(`bulk_delete_${ids.length}`);
  removePendingSyncIds(ids);
  addPendingDeleteIds(ids);
  const currentSettings = settings || getLocalSettings();
  const client = getSupabaseClient(currentSettings.supabase_url, currentSettings.supabase_anon_key);
  if (client) {
    try {
      const { error } = await client.from('sdelkalar').delete().in('id', ids);
      if (!error) {
        removePendingDeleteIds(ids);
      }
    } catch (err) {
      console.warn('Supabase bulk delete xatosi:', err);
    }
  }
};

export const flushPendingSync = async (
  settings?: UserSettings
): Promise<{ syncedCount: number; remainingCount: number; isSupabase: boolean }> => {
  const currentSettings = settings || getLocalSettings();
  const client = getSupabaseClient(currentSettings.supabase_url, currentSettings.supabase_anon_key);
  if (!client) {
    return { syncedCount: 0, remainingCount: getPendingSyncCount(), isSupabase: false };
  }

  let syncedCount = 0;
  const pendingDeletes = getPendingDeleteIds();
  if (pendingDeletes.length > 0) {
    try {
      const { error } = await client.from('sdelkalar').delete().in('id', pendingDeletes);
      if (!error) {
        removePendingDeleteIds(pendingDeletes);
        syncedCount += pendingDeletes.length;
      }
    } catch {
      // keep queued
    }
  }

  const pendingUpserts = getPendingSyncIds();
  if (pendingUpserts.length > 0) {
    const localMap = new Map(getLocalTrades().map((t) => [t.id, t]));
    const tradesToPush = pendingUpserts
      .map((id) => localMap.get(id))
      .filter((t): t is Trade => Boolean(t));

    if (tradesToPush.length > 0) {
      try {
        const { error } = await safeSupabaseUpsert(client, tradesToPush);
        if (!error) {
          removePendingSyncIds(tradesToPush.map((t) => t.id));
          syncedCount += tradesToPush.length;
        }
      } catch {
        // keep queued
      }
    } else {
      removePendingSyncIds(pendingUpserts);
    }
  }

  return { syncedCount, remainingCount: getPendingSyncCount(), isSupabase: true };
};

// Cloud backup for user's own accounts, risk settings & custom strategy checklist (survives cache clears & device switches)
export const syncUserWorkspaceToCloud = async (
  username: string | undefined,
  userAccounts: PropAccount[],
  userSettings: UserSettings,
  userChecklist: ChecklistItem[]
): Promise<boolean> => {
  const client = getSupabaseClient(userSettings.supabase_url, userSettings.supabase_anon_key);
  if (!client || !username) return false;

  try {
    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session?.user) return false;

    const { supabase_url: _u, supabase_anon_key: _k, ...safeSettings } = userSettings;
    const { error } = await client.auth.updateUser({
      data: {
        traderank_accounts: userAccounts,
        traderank_settings: safeSettings,
        traderank_checklist: userChecklist,
      },
    });
    return !error;
  } catch (err) {
    console.warn('Workspace bulut zaxirasi saqlanmadi:', err);
    return false;
  }
};

export const hydrateUserWorkspaceFromCloud = (
  cloudMeta: Record<string, unknown> | undefined,
  username: string
): {
  accountsMerged: PropAccount[];
  settingsMerged: UserSettings;
  checklistMerged: ChecklistItem[];
} => {
  const currentAllAccounts = getLocalPropAccounts();
  let accountsMerged = currentAllAccounts;

  const cloudAccounts = Array.isArray(cloudMeta?.traderank_accounts)
    ? (cloudMeta.traderank_accounts as PropAccount[])
    : [];

  if (cloudAccounts.length > 0) {
    const existingIds = new Set(currentAllAccounts.map((a) => a.id));
    const missingFromLocal = cloudAccounts.filter((ca) => ca && ca.id && !existingIds.has(ca.id));
    if (missingFromLocal.length > 0) {
      accountsMerged = [...currentAllAccounts, ...missingFromLocal];
      setLocalPropAccounts(accountsMerged);
    }
  }

  const localSettings = getLocalSettings(username);
  let settingsMerged = localSettings;
  if (cloudMeta?.traderank_settings && typeof cloudMeta.traderank_settings === 'object') {
    const hasLocalCustom = localStorage.getItem(getSettingsStorageKey(username)) !== null;
    const cloudSettingsObj = cloudMeta.traderank_settings as Partial<UserSettings>;
    settingsMerged = hasLocalCustom
      ? { ...cloudSettingsObj, ...localSettings }
      : { ...DEFAULT_SETTINGS, ...cloudSettingsObj, supabase_url: localSettings.supabase_url, supabase_anon_key: localSettings.supabase_anon_key };
    setLocalSettings(settingsMerged, username);
  }

  const localChecklist = getLocalChecklistItems(username);
  let checklistMerged = localChecklist;
  if (Array.isArray(cloudMeta?.traderank_checklist) && cloudMeta.traderank_checklist.length > 0) {
    const hasLocalChecklist = localStorage.getItem(getChecklistStorageKey(username)) !== null;
    if (!hasLocalChecklist) {
      checklistMerged = cloudMeta.traderank_checklist as ChecklistItem[];
      setLocalChecklistItems(checklistMerged, username);
    }
  }

  return { accountsMerged, settingsMerged, checklistMerged };
};

export interface WorkspaceBackupPayload {
  app: 'TradeRank';
  version: number;
  exported_at: string;
  username: string;
  accounts: PropAccount[];
  trades: Trade[];
  settings: UserSettings;
  checklist_items: ChecklistItem[];
}

export const buildFullBackupPayload = (
  username: string,
  userAccounts: PropAccount[],
  userTrades: Trade[],
  userSettings: UserSettings,
  userChecklist: ChecklistItem[]
): WorkspaceBackupPayload => {
  const { supabase_url: _u, supabase_anon_key: _k, ...restSettings } = userSettings;
  return {
    app: 'TradeRank',
    version: 1,
    exported_at: new Date().toISOString(),
    username,
    accounts: userAccounts,
    trades: userTrades,
    settings: { ...DEFAULT_SETTINGS, ...restSettings, supabase_url: '', supabase_anon_key: '' },
    checklist_items: userChecklist,
  };
};

export const restoreWorkspaceBackup = async (
  payload: WorkspaceBackupPayload,
  currentUsername: string,
  currentSettings: UserSettings
): Promise<{
  accounts: PropAccount[];
  trades: Trade[];
  settings: UserSettings;
  checklistItems: ChecklistItem[];
}> => {
  saveSafetySnapshot(`restore_backup_${currentUsername}`);

  // 1. Merge accounts safely without deleting existing ones
  const existingAccounts = getLocalPropAccounts();
  const accountMap = new Map(existingAccounts.map((a) => [a.id, a]));
  const importedAccounts = Array.isArray(payload.accounts) ? payload.accounts : [];
  importedAccounts.forEach((acc) => {
    if (acc && acc.id) {
      accountMap.set(acc.id, acc);
    }
  });
  const mergedAccounts = Array.from(accountMap.values());
  setLocalPropAccounts(mergedAccounts);

  // 2. Merge trades safely without dropping existing ones & sync to Supabase
  const existingTrades = getLocalTrades();
  const tradeMap = new Map(existingTrades.map((t) => [t.id, t]));
  const importedTrades = Array.isArray(payload.trades) ? payload.trades : [];
  importedTrades.forEach((t) => {
    if (t && t.id) {
      tradeMap.set(t.id, { ...t, account_id: t.account_id || 'acc-tradify', account_name: t.account_name || 'Tradify 50K' });
      addPendingSyncId(t.id);
    }
  });
  const mergedTrades = Array.from(tradeMap.values());
  setLocalTrades(mergedTrades);

  // Sync restored trades to Supabase
  const client = getSupabaseClient(currentSettings.supabase_url, currentSettings.supabase_anon_key);
  if (client && importedTrades.length > 0) {
    try {
      const { error } = await safeSupabaseUpsert(client, importedTrades);
      if (!error) {
        removePendingSyncIds(importedTrades.map((t) => t.id));
      }
    } catch {
      // queued via addPendingSyncId
    }
  }

  // 3. Restore settings & checklist
  const mergedSettings: UserSettings = {
    ...currentSettings,
    ...(payload.settings || {}),
    supabase_url: currentSettings.supabase_url,
    supabase_anon_key: currentSettings.supabase_anon_key,
  };
  setLocalSettings(mergedSettings, currentUsername);

  const restoredChecklist =
    Array.isArray(payload.checklist_items) && payload.checklist_items.length > 0
      ? payload.checklist_items
      : getLocalChecklistItems(currentUsername);
  setLocalChecklistItems(restoredChecklist, currentUsername);

  // 4. Sync user workspace metadata backup
  const userAccounts = getUserFilteredAccounts(mergedAccounts, currentUsername);
  await syncUserWorkspaceToCloud(currentUsername, userAccounts, mergedSettings, restoredChecklist);

  return {
    accounts: mergedAccounts,
    trades: mergedTrades,
    settings: mergedSettings,
    checklistItems: restoredChecklist,
  };
};

export const resetAllToDemo = (): void => {
  saveSafetySnapshot('reset_all_to_demo');
  localStorage.setItem(TRADES_STORAGE_KEY, JSON.stringify(INITIAL_TRADES));
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
  localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(DEFAULT_CHECKLIST_ITEMS));
};
