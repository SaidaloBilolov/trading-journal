import { ChecklistItem, Trade, UserSettings, PropAccount } from '../types/journal';
import { DEFAULT_CHECKLIST_ITEMS, DEFAULT_SETTINGS, INITIAL_TRADES } from '../constants/initialData';
import { getSupabaseClient } from './supabase';

const TRADES_STORAGE_KEY = 'trading_journal_sdelkalar_v2_tradovate';
const PENDING_SYNC_TRADES_KEY = 'trading_journal_pending_sync_v1';
const SETTINGS_STORAGE_KEY = 'trading_journal_sozlamalar_v2_tradovate';
const CHECKLIST_STORAGE_KEY = 'trading_journal_tekshiruv_v2_tradovate';
const PROP_ACCOUNTS_STORAGE_KEY = 'trading_journal_prop_accounts_v1';
const ACTIVE_ACCOUNT_STORAGE_KEY = 'trading_journal_active_account_id_v1';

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

// Helper: Prop Accounts
export const getLocalPropAccounts = (): PropAccount[] => {
  try {
    const raw = localStorage.getItem(PROP_ACCOUNTS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PROP_ACCOUNTS_STORAGE_KEY, JSON.stringify(DEFAULT_PROP_ACCOUNTS));
      return DEFAULT_PROP_ACCOUNTS;
    }
    const parsed: PropAccount[] = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_PROP_ACCOUNTS;
    }
    return parsed;
  } catch (e) {
    console.error('Lokal prop hisoblarni o‘qishda xatolik:', e);
    return DEFAULT_PROP_ACCOUNTS;
  }
};

export const setLocalPropAccounts = (accounts: PropAccount[]): void => {
  try {
    localStorage.setItem(PROP_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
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
    const isFx =
      lowerName.includes('fx') ||
      lowerName.includes('forex') ||
      lowerName.includes('ftmo') ||
      lowerName.includes('funded') ||
      lowerName.includes('10k') ||
      lowerName.includes('5k');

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
      firm: isBacktest ? 'Backtest' : isFx ? 'Boshqa FX Prop' : 'Tradify',
      market_type: isBacktest ? 'backtest' : isFx ? 'forex' : 'futures',
      account_type: isBacktest ? 'backtest' : isReal ? 'real' : 'prop',
      drawdown_type: isFx || isReal ? 'static' : 'trailing',
      initial_balance: initialBalance,
      trailing_drawdown_amount: isFx ? Math.round(initialBalance * 0.1) : Math.round(initialBalance * 0.04),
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

// Helper: LocalStorage
export const getLocalTrades = (): Trade[] => {
  try {
    const raw = localStorage.getItem(TRADES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(TRADES_STORAGE_KEY, JSON.stringify(INITIAL_TRADES));
      return INITIAL_TRADES;
    }
    const parsed: Trade[] = JSON.parse(raw);
    // Ensure all trades have account_id
    const normalized = parsed.map((t) => ({
      ...t,
      account_id: t.account_id || 'acc-tradify',
      account_name: t.account_name || 'Tradify 50K',
    }));
    return normalized;
  } catch (e) {
    console.error('Lokal sdelkalarni o‘qishda xatolik:', e);
    return INITIAL_TRADES;
  }
};

export const setLocalTrades = (trades: Trade[]): void => {
  try {
    localStorage.setItem(TRADES_STORAGE_KEY, JSON.stringify(trades));
  } catch (e) {
    console.error('Lokal sdelkalarni saqlashda xatolik:', e);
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

const getPendingSyncIds = (): string[] => {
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

const mapTradeToSupabaseRow = (t: Trade) => ({
  id: t.id,
  account_id: t.account_id || 'acc-tradify',
  account_name: t.account_name || 'Tradify 50K',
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
  session_sweep: Boolean(t.session_sweep),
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

// Async Unified Operations with Supabase Sync
export const fetchAllTrades = async (settings?: UserSettings): Promise<{ trades: Trade[]; isSupabase: boolean }> => {
  const currentSettings = settings || getLocalSettings();
  const client = getSupabaseClient(currentSettings.supabase_url, currentSettings.supabase_anon_key);
  const localBeforeSync = getLocalTrades();
  const pendingIds = new Set(getPendingSyncIds());

  if (client) {
    try {
      const { data, error } = await client
        .from('sdelkalar')
        .select('*')
        .order('date', { ascending: false })
        .order('time', { ascending: false });

      if (!error && data) {
        if (data.length === 0) {
          // Cloud table is newly created and empty: auto-seed trades to Supabase
          const initialTrades = localBeforeSync.length > 0 ? localBeforeSync : INITIAL_TRADES;
          const rows = initialTrades.map(mapTradeToSupabaseRow);
          const { error: seedErr } = await client.from('sdelkalar').upsert(rows, { onConflict: 'id' });
          if (!seedErr) {
            removePendingSyncIds(initialTrades.map((t) => t.id));
          }
          setLocalTrades(initialTrades);
          return { trades: initialTrades, isSupabase: true };
        }

        // Map snake_case to Trade object
        const mapped: Trade[] = data.map((row: any) => ({
          id: row.id,
          account_id: row.account_id || 'acc-tradify',
          account_name: row.account_name || 'Tradify 50K',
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
          asia_sweep: row.asia_sweep !== undefined ? Boolean(row.asia_sweep) : false,
          london_sweep: row.london_sweep !== undefined ? Boolean(row.london_sweep) : false,
          ny_sweep: row.ny_sweep !== undefined ? Boolean(row.ny_sweep) : false,
          htf_fvg_ob: row.htf_fvg_ob !== undefined ? Boolean(row.htf_fvg_ob) : false,
          ltf_confirmation: row.ltf_confirmation !== undefined ? Boolean(row.ltf_confirmation) : false,
          clear_target: row.clear_target !== undefined ? Boolean(row.clear_target) : false,
          risk_shield_ok: row.risk_shield_ok !== undefined ? Boolean(row.risk_shield_ok) : false,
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
        }));

        // Preserve any locally created/updated trades that haven't synced to Supabase yet
        const pendingLocalTrades = localBeforeSync.filter((t) => pendingIds.has(t.id));
        let finalTrades = mapped;

        if (pendingLocalTrades.length > 0) {
          const pendingMap = new Map(pendingLocalTrades.map((t) => [t.id, t]));
          const withoutPending = mapped.filter((t) => !pendingMap.has(t.id));
          finalTrades = [...pendingLocalTrades, ...withoutPending];

          // Retry syncing pending local trades to Supabase
          const { error: retryErr } = await client
            .from('sdelkalar')
            .upsert(pendingLocalTrades.map(mapTradeToSupabaseRow), { onConflict: 'id' });
          if (!retryErr) {
            removePendingSyncIds(pendingLocalTrades.map((t) => t.id));
          }
        }

        setLocalTrades(finalTrades); // Cache locally without ever dropping pending trades
        return { trades: finalTrades, isSupabase: true };
      }
    } catch (err) {
      console.warn('Supabase’dan sdelkalarni olishda xatolik, lokal xotiraga o‘tilmoqda:', err);
    }
  }

  // Fallback to local
  return { trades: localBeforeSync, isSupabase: false };
};

export const createTradeRecord = async (trade: Trade, settings?: UserSettings): Promise<{ success: boolean; isSupabase: boolean }> => {
  const currentSettings = settings || getLocalSettings();
  const client = getSupabaseClient(currentSettings.supabase_url, currentSettings.supabase_anon_key);

  // Update local storage and pending-sync queue first
  addPendingSyncId(trade.id);
  const currentLocal = getLocalTrades();
  const updatedLocal = [trade, ...currentLocal.filter((t) => t.id !== trade.id)];
  setLocalTrades(updatedLocal);

  if (client) {
    try {
      const { error } = await client
        .from('sdelkalar')
        .upsert([mapTradeToSupabaseRow(trade)], { onConflict: 'id' });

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

  addPendingSyncId(trade.id);
  const currentLocal = getLocalTrades();
  const updatedLocal = currentLocal.map((t) => (t.id === trade.id ? trade : t));
  setLocalTrades(updatedLocal);

  if (client) {
    try {
      const { error } = await client
        .from('sdelkalar')
        .upsert([mapTradeToSupabaseRow(trade)], { onConflict: 'id' });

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

  removePendingSyncIds([id]);
  const currentLocal = getLocalTrades();
  const updatedLocal = currentLocal.filter((t) => t.id !== id);
  setLocalTrades(updatedLocal);

  if (client) {
    try {
      const { error } = await client.from('sdelkalar').delete().eq('id', id);
      if (!error) {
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
  removePendingSyncIds(ids);
  const currentSettings = settings || getLocalSettings();
  const client = getSupabaseClient(currentSettings.supabase_url, currentSettings.supabase_anon_key);
  if (client) {
    try {
      await client.from('sdelkalar').delete().in('id', ids);
    } catch (err) {
      console.warn('Supabase bulk delete xatosi:', err);
    }
  }
};

export const resetAllToDemo = (): void => {
  localStorage.setItem(TRADES_STORAGE_KEY, JSON.stringify(INITIAL_TRADES));
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
  localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(DEFAULT_CHECKLIST_ITEMS));
};
