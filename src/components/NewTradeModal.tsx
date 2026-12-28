import React, { useState, useEffect, useMemo, useRef } from 'react';
import confetti from 'canvas-confetti';
import { 
  X, 
  Check, 
  ArrowUpRight, 
  ArrowDownRight, 
  Calculator, 
  Calendar, 
  Clock, 
  DollarSign, 
  Link as LinkIcon, 
  ShieldCheck, 
  AlertTriangle,
  Brain,
  Layers,
  Image as ImageIcon,
  CheckSquare,
  Square,
  CheckCircle2,
  HelpCircle,
  Building2,
  TrendingUp,
  FileText
} from 'lucide-react';
import { 
  Trade, 
  TradeDirection, 
  DisciplineLevel, 
  MentalState, 
  ResultTag, 
  PropAccount,
  ChecklistItem,
  StrategyProfile
} from '../types/journal';
import {
  detectMacroFromUzbTime,
  resolveUzbTimeForSessionSelection,
  convertUzbToNyTime,
  convertNyToUzbTime,
  getEffectiveTradeTimes,
  evaluateMacroEntry,
  MACRO_DEFINITIONS,
  formatMacroUzbRange,
} from '../utils/macroTime';
import { useLanguage } from '../contexts/LanguageContext';

interface NewTradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (trade: Trade) => void;
  editTrade?: Trade | null;
  accounts: PropAccount[];
  activeAccountId: string;
  prefillChecklistScore?: number;
  prefillChecklistTotal?: number;
  prefillSessionSweep?: boolean;
  checklistItems?: ChecklistItem[];
  strategyType?: 'ict' | 'classic' | 'custom';
  strategyName?: string;
  strategies?: StrategyProfile[];
  activeStrategyId?: string;
}

export const FX_INSTRUMENTS = [
  { symbol: 'NAS100', name: 'NAS100 (NASDAQ / US100)' },
  { symbol: 'NASDAQ', name: 'NASDAQ (NAS100 CFD)' },
  { symbol: 'XAUUSD', name: 'XAUUSD (Forex Gold)' },
  { symbol: 'EURUSD', name: 'EURUSD (Forex)' },
  { symbol: 'GBPUSD', name: 'GBPUSD (Forex)' },
  { symbol: 'USDJPY', name: 'USDJPY (Forex)' },
  { symbol: 'US30', name: 'US30 (Dow Jones)' },
  { symbol: 'SPX500', name: 'SPX500 (S&P 500)' },
  { symbol: 'CUSTOM', name: '✏️ Boshqa instrument (qo‘lda yozish)' },
];

export const FUTURES_INSTRUMENTS = [
  { symbol: 'MNQ', name: 'MNQ (Micro Nasdaq Futures)' },
  { symbol: 'NQ', name: 'NQ (E-Mini Nasdaq Futures)' },
  { symbol: 'MES', name: 'MES (Micro S&P 500 Futures)' },
  { symbol: 'ES', name: 'ES (E-Mini S&P 500 Futures)' },
  { symbol: 'MGC', name: 'MGC (Micro Gold Futures)' },
  { symbol: 'GC', name: 'GC (Gold Futures)' },
  { symbol: 'CUSTOM', name: '✏️ Boshqa instrument (qo‘lda yozish)' },
];

export const PERPS_INSTRUMENTS = [
  { symbol: 'BTCUSDT', name: 'BTCUSDT (Crypto Perp)' },
  { symbol: 'ETHUSDT', name: 'ETHUSDT (Crypto Perp)' },
  { symbol: 'SOLUSDT', name: 'SOLUSDT (Crypto Perp)' },
  { symbol: 'BNBUSDT', name: 'BNBUSDT (Crypto Perp)' },
  { symbol: 'XRPUSDT', name: 'XRPUSDT (Crypto Perp)' },
  { symbol: 'CUSTOM', name: '✏️ Boshqa instrument (qo‘lda yozish)' },
];

export const POPULAR_INSTRUMENTS = [
  ...FX_INSTRUMENTS.filter((i) => i.symbol !== 'CUSTOM'),
  ...FUTURES_INSTRUMENTS.filter((i) => i.symbol !== 'CUSTOM'),
  ...PERPS_INSTRUMENTS,
];

const detectAccountMarket = (acc?: PropAccount): 'backtest' | 'perps' | 'forex' | 'futures' => {
  if (!acc) return 'futures';
  const firm = (acc.firm || '').toLowerCase();
  const name = (acc.name || '').toLowerCase();
  if (acc.market_type === 'backtest' || acc.account_type === 'backtest' || firm === 'backtest' || name.includes('backtest')) {
    return 'backtest';
  }
  if (acc.market_type === 'perps' || firm.includes('perp') || name.includes('perp') || firm.includes('hyro')) {
    return 'perps';
  }
  if (acc.market_type === 'forex' || firm.includes('fx') || firm.includes('forex') || firm.includes('ftmo') || firm.includes('fundednext') || name.includes('fx') || name.includes('forex')) {
    return 'forex';
  }
  return 'futures';
};

const getDefaultInstrumentForMarket = (market: 'backtest' | 'perps' | 'forex' | 'futures') => {
  if (market === 'forex' || market === 'backtest') return 'NAS100';
  if (market === 'perps') return 'BTCUSDT';
  return 'MNQ';
};

export const SESSION_OPTIONS = [
  // ICT NY Macros (Boshlanishi va tugashi bilan)
  { value: '08:50 – 09:10 EST (Pre-Market Macro)', label: '⏰ 08:50 – 09:10 EST (Pre-Market Macro)' },
  { value: 'После открытия рынка (9:30)', label: '🔔 После открытия рынка (9:30 Open)' },
  { value: '09:50 – 10:10 EST (NY AM Open Macro)', label: '⏰ 09:50 – 10:10 EST (NY AM Open Macro)' },
  { value: '10:50 – 11:10 EST (NY AM Continuation Macro)', label: '⏰ 10:50 – 11:10 EST (NY AM Macro)' },
  { value: '11:50 – 12:10 EST (NY Lunch Macro)', label: '⏰ 11:50 – 12:10 EST (NY Lunch Macro)' },
  { value: '13:10 – 13:40 EST (NY Afternoon Macro)', label: '⏰ 13:10 – 13:40 EST (Post-Lunch Macro)' },
  { value: '13:50 – 14:10 EST (NY PM Continuation Macro)', label: '⏰ 13:50 – 14:10 EST (NY PM Macro)' },
  { value: '15:15 – 15:45 EST (Market Close Macro)', label: '⏰ 15:15 – 15:45 EST (Market Close Macro)' },
  
  // ICT London Macros
  { value: '02:33 – 03:00 EST (London AM Macro)', label: '🇬🇧 02:33 – 03:00 EST (London AM Macro)' },
  { value: '04:03 – 04:30 EST (London Open Macro)', label: '🇬🇧 04:03 – 04:30 EST (London Open Macro)' },
  
  // Standart Sessiyalar
  { value: 'New York AM (09:30 - 11:30)', label: '🇺🇸 New York AM (09:30 - 11:30)' },
  { value: 'New York PM (13:30 - 16:00)', label: '🇺🇸 New York PM (13:30 - 16:00)' },
  { value: 'London sessiyasi (London Open)', label: '🇬🇧 London sessiyasi (03:00 - 11:30)' },
  { value: 'Asia / Osiyo sessiyasi', label: '🌏 Asia / Osiyo sessiyasi (20:00 - 02:00)' },
  { value: 'Pre-Market (08:30 - 09:30)', label: '⚡ Pre-Market (08:30 - 09:30)' },
  { value: 'CUSTOM', label: '✏️ Boshqa sessiya (qo‘lda yozish)' },
];

const getLocalDateStr = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const getLocalTimeStr = (): string => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const BUILTIN_ICT_IDS = new Set([
  'session-sweep',
  'htf-zone',
  'ltf-confirmation',
  'clear-target',
  'risk-and-shield',
]);

const NEW_TRADE_DRAFT_KEY = 'traderank_new_trade_draft_v1';

interface NewTradeDraft {
  activeTab?: 'main' | 'checklist' | 'notion' | 'photos';
  accountId?: string;
  orderName?: string;
  instrument?: string;
  isCustomInstrument?: boolean;
  date?: string;
  time?: string;
  direction?: TradeDirection;
  quantity?: number;
  entryPrice?: string;
  stopLoss?: string;
  exitPrice?: string;
  grossPnl?: string;
  commission?: string;
  netPnl?: string;
  duration?: string;
  riskPercent?: number;
  slPips?: string;
  rrRatio?: string;
  followedRules?: boolean;
  pnlPercent?: string;
  resultTag?: ResultTag;
  mentalState?: MentalState;
  asiaSweep?: boolean;
  londonSweep?: boolean;
  nySweep?: boolean;
  sessionSweep?: boolean;
  htfFvgOb?: boolean;
  ltfConfirmation?: boolean;
  clearTarget?: boolean;
  riskShieldOk?: boolean;
  entryReason?: string;
  slReason?: string;
  tradingSession?: string;
  isCustomSession?: boolean;
  news?: string;
  mistakeCategory?: string;
  htfTrend?: string;
  smtDivergence?: string;
  smtNq?: string;
  smtEs?: string;
  chartUrl?: string;
  beforePhoto?: string;
  inTradePhoto?: string;
  afterPhoto?: string;
  notes?: string;
  customCheckMap?: Record<string, boolean>;
  selectedStrategyId?: string;
}

const loadNewTradeDraft = (): NewTradeDraft | null => {
  try {
    const raw = localStorage.getItem(NEW_TRADE_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as NewTradeDraft) : null;
  } catch {
    return null;
  }
};

const clearNewTradeDraft = (): void => {
  try {
    localStorage.removeItem(NEW_TRADE_DRAFT_KEY);
  } catch {
    // ignore storage error
  }
};

export const NewTradeModal: React.FC<NewTradeModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editTrade,
  accounts,
  activeAccountId,
  prefillChecklistScore = 0,
  prefillChecklistTotal = 7,
  prefillSessionSweep = false,
  checklistItems = [],
  strategyType = 'ict',
  strategyName = 'ICT Smart Money',
  strategies = [],
  activeStrategyId,
}) => {
  const { tr } = useLanguage();
  // Active Tab inside modal
  const [activeTab, setActiveTab] = useState<'main' | 'checklist' | 'notion' | 'photos'>('main');
  const [selectedStrategyId, setSelectedStrategyId] = useState<string>(
    activeStrategyId || strategies[0]?.id || 'strat-1'
  );

  // Account
  const resolvedDefaultAccountId =
    accounts.find((a) => a.id === activeAccountId)?.id || accounts[0]?.id || 'acc-tradify';
  const [accountId, setAccountId] = useState(resolvedDefaultAccountId);

  // Selected Account & Backtest detection
  const selectedAccount = accounts.find((a) => a.id === accountId);
  const selectedMarket = detectAccountMarket(selectedAccount);
  const isBacktest = selectedMarket === 'backtest';
  const isForexMarket = selectedMarket === 'forex' || selectedMarket === 'backtest';
  const isPerpsMarket = selectedMarket === 'perps';
  const marketInstruments = isForexMarket
    ? FX_INSTRUMENTS
    : isPerpsMarket
    ? PERPS_INSTRUMENTS
    : FUTURES_INSTRUMENTS;

  // Order Name
  const [orderName, setOrderName] = useState('Order');
  const [instrument, setInstrument] = useState('MNQ');
  const [isCustomInstrument, setIsCustomInstrument] = useState(false);
  const [isCustomSession, setIsCustomSession] = useState(false);
  const [date, setDate] = useState(getLocalDateStr);
  const [time, setTime] = useState(getLocalTimeStr);
  const [direction, setDirection] = useState<TradeDirection>('Long');
  const [quantity, setQuantity] = useState(1);
  const [entryPrice, setEntryPrice] = useState<string>('');
  const [stopLoss, setStopLoss] = useState<string>('');
  const [exitPrice, setExitPrice] = useState<string>('');
  const [grossPnl, setGrossPnl] = useState<string>('');
  const [commission, setCommission] = useState<string>('1.24');
  const [netPnl, setNetPnl] = useState<string>('');
  const [duration, setDuration] = useState('12m 30s');

  // Notion-style fields
  const [riskPercent, setRiskPercent] = useState<number>(0.2);
  const [slPips, setSlPips] = useState<string>('0');
  const [rrRatio, setRrRatio] = useState<string>('2.1');
  const [followedRules, setFollowedRules] = useState<boolean>(true);
  const [pnlPercent, setPnlPercent] = useState<string>('');
  const [resultTag, setResultTag] = useState<ResultTag>('PROFIT');
  const [mentalState, setMentalState] = useState<MentalState>('NO');

  // Checklist Checkboxes (galochkalar - barchasi boshida belgilanmagan)
  const [asiaSweep, setAsiaSweep] = useState(false);
  const [londonSweep, setLondonSweep] = useState(false);
  const [nySweep, setNySweep] = useState(false);
  const [sessionSweep, setSessionSweep] = useState(false);
  const [htfFvgOb, setHtfFvgOb] = useState(false);
  const [ltfConfirmation, setLtfConfirmation] = useState(false);
  const [clearTarget, setClearTarget] = useState(false);
  const [riskShieldOk, setRiskShieldOk] = useState(false);

  // Notion Context & Reasons
  const [entryReason, setEntryReason] = useState('');
  const [slReason, setSlReason] = useState('');
  const [tradingSession, setTradingSession] = useState('После открытия рынка (9:30)');
  const [news, setNews] = useState('');
  const [mistakeCategory, setMistakeCategory] = useState('🟢 Нет ошибки (TP)');
  const [htfTrend, setHtfTrend] = useState('🟢 Bullish');
  const [smtDivergence, setSmtDivergence] = useState('');
  const [smtNq, setSmtNq] = useState('');
  const [smtEs, setSmtEs] = useState('');

  // Links & Photos
  const [chartUrl, setChartUrl] = useState('');
  const [beforePhoto, setBeforePhoto] = useState('');
  const [inTradePhoto, setInTradePhoto] = useState('');
  const [afterPhoto, setAfterPhoto] = useState('');
  const [notes, setNotes] = useState('');
  const [customCheckMap, setCustomCheckMap] = useState<Record<string, boolean>>({});

  const currentStrategyObj = useMemo(() => {
    if (strategies.length > 0) {
      return strategies.find((s) => s.id === selectedStrategyId) || strategies.find((s) => s.id === activeStrategyId) || strategies[0];
    }
    return null;
  }, [strategies, selectedStrategyId, activeStrategyId]);

  const effectiveStrategyType = currentStrategyObj?.type || strategyType;
  const effectiveStrategyName = currentStrategyObj?.name || strategyName;
  const effectiveStrategyItems = currentStrategyObj?.items || checklistItems;

  const activeStrategyItems = useMemo(
    () => effectiveStrategyItems.filter((it) => it.enabled),
    [effectiveStrategyItems]
  );
  const isCustomStrategyMode = effectiveStrategyType !== 'ict' && activeStrategyItems.length > 0;

  // Map any active checklist item to its checked state (supports BOTH built-in ICT controls & any user-added custom rules)
  const hasLiquiditySweep = Boolean(asiaSweep || londonSweep || nySweep || sessionSweep);
  const isChecklistItemChecked = (item: ChecklistItem): boolean => {
    if (!isCustomStrategyMode) {
      if (item.id === 'session-sweep') return hasLiquiditySweep;
      if (item.id === 'htf-zone') return htfFvgOb;
      if (item.id === 'ltf-confirmation') return ltfConfirmation;
      if (item.id === 'clear-target') return clearTarget;
      if (item.id === 'risk-and-shield') return riskShieldOk;
    }
    return Boolean(customCheckMap[item.id]);
  };

  const toggleChecklistItemById = (item: ChecklistItem) => {
    if (!isCustomStrategyMode) {
      if (item.id === 'htf-zone') {
        setHtfFvgOb((prev) => !prev);
        return;
      }
      if (item.id === 'ltf-confirmation') {
        setLtfConfirmation((prev) => !prev);
        return;
      }
      if (item.id === 'clear-target') {
        setClearTarget((prev) => !prev);
        return;
      }
      if (item.id === 'risk-and-shield') {
        setRiskShieldOk((prev) => !prev);
        return;
      }
    }
    setCustomCheckMap((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
  };

  const extraIctCustomItems = useMemo(
    () => activeStrategyItems.filter((it) => !BUILTIN_ICT_IDS.has(it.id)),
    [activeStrategyItems]
  );

  // Unified score & mandatory calculation across ICT + user-added custom rules, Classic, and Custom modes
  const ictDynamicScore =
    activeStrategyItems.length > 0
      ? activeStrategyItems.filter((it) => isChecklistItemChecked(it)).length
      : [hasLiquiditySweep, htfFvgOb, ltfConfirmation, clearTarget, riskShieldOk].filter(Boolean).length;

  const ictMandatoryItems = activeStrategyItems.filter((it) => it.is_mandatory);
  const ictDynamicMandatoryPassed =
    ictMandatoryItems.length > 0
      ? ictMandatoryItems.every((it) => isChecklistItemChecked(it))
      : hasLiquiditySweep;

  const customMandatoryItems = activeStrategyItems.filter((it) => it.is_mandatory);
  const customMandatoryPassed =
    customMandatoryItems.length > 0
      ? customMandatoryItems.every((it) => Boolean(customCheckMap[it.id]))
      : true;
  const customCheckScore = activeStrategyItems.filter((it) => Boolean(customCheckMap[it.id])).length;

  const currentCheckScore = isCustomStrategyMode ? customCheckScore : ictDynamicScore;
  const currentCheckTotal = isCustomStrategyMode
    ? activeStrategyItems.length
    : activeStrategyItems.length > 0
    ? activeStrategyItems.length
    : 5;
  const effectiveMandatoryPassed = isCustomStrategyMode
    ? customMandatoryPassed
    : ictDynamicMandatoryPassed;

  // Selected Account details for dynamic % calculation
  const currentAccountObj = useMemo(() => {
    return accounts.find((a) => a.id === accountId) || accounts.find((a) => a.id === activeAccountId) || accounts[0];
  }, [accounts, accountId, activeAccountId]);

  const currentAccountBalance = currentAccountObj?.initial_balance || 50000;

  const wasOpenRef = useRef(false);
  const lastEditIdRef = useRef<string | null>(null);
  const draftHydratedRef = useRef(false);

  // Sync state ONLY when modal opens from closed state or switches edited trade — NEVER reset on background re-renders/tab focus
  useEffect(() => {
    const editId = editTrade ? editTrade.id : null;
    const openingJustNow = isOpen && !wasOpenRef.current;
    const switchingTradeWhileOpen = isOpen && editId !== lastEditIdRef.current;
    wasOpenRef.current = isOpen;

    if (!isOpen) {
      draftHydratedRef.current = false;
      return;
    }

    if (!openingJustNow && !switchingTradeWhileOpen) {
      return;
    }

    lastEditIdRef.current = editId;

    if (editTrade) {
      draftHydratedRef.current = false;
      const targetAccId = editTrade.account_id || activeAccountId || 'acc-tradify';
      setAccountId(targetAccId);
      const targetAcc = accounts.find((a) => a.id === targetAccId);
      const targetBal = targetAcc?.initial_balance || 50000;

      setOrderName('Order');
      const isKnownInst = POPULAR_INSTRUMENTS.some((i) => i.symbol === editTrade.instrument);
      setInstrument(editTrade.instrument || 'MNQ');
      setIsCustomInstrument(!isKnownInst && !!editTrade.instrument);
      setDate(editTrade.date);
      const effectiveEditTimes = getEffectiveTradeTimes(editTrade.date, editTrade.time, editTrade.trading_session);
      setTime(effectiveEditTimes.uzbTimeStr || editTrade.time);
      setDirection(editTrade.direction);
      setQuantity(editTrade.quantity);
      setEntryPrice(editTrade.entry_price ? String(editTrade.entry_price) : '');
      setStopLoss(editTrade.stop_loss ? String(editTrade.stop_loss) : '');
      setExitPrice(editTrade.exit_price ? String(editTrade.exit_price) : '');
      setGrossPnl(String(editTrade.gross_pnl));
      setCommission(String(editTrade.commission));
      setNetPnl(String(editTrade.net_pnl));
      setDuration(editTrade.duration || '12m 30s');
      
      setRiskPercent(editTrade.risk_percent !== undefined ? editTrade.risk_percent : 0.2);
      setSlPips(editTrade.sl_pips !== undefined ? String(editTrade.sl_pips) : '0');
      setRrRatio(editTrade.rr_ratio !== undefined ? String(editTrade.rr_ratio) : '2.1');
      setFollowedRules(editTrade.followed_rules !== undefined ? editTrade.followed_rules : true);
      
      // Calculate % based on actual target account balance
      if (editTrade.net_pnl !== undefined) {
        const pct = (editTrade.net_pnl / targetBal) * 100;
        setPnlPercent(`${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`);
      } else {
        setPnlPercent(editTrade.pnl_percent !== undefined ? String(editTrade.pnl_percent) : '');
      }

      setResultTag(editTrade.result_tag || (editTrade.net_pnl > 0 ? 'PROFIT' : editTrade.net_pnl < 0 ? 'LOSS' : 'BE'));
      setMentalState(editTrade.mental_state || 'NO');

      setAsiaSweep(editTrade.asia_sweep !== undefined ? editTrade.asia_sweep : true);
      setLondonSweep(editTrade.london_sweep !== undefined ? editTrade.london_sweep : true);
      setNySweep(editTrade.ny_sweep !== undefined ? editTrade.ny_sweep : true);
      setSessionSweep(editTrade.session_sweep !== undefined ? editTrade.session_sweep : true);
      setHtfFvgOb(editTrade.htf_fvg_ob !== undefined ? editTrade.htf_fvg_ob : true);
      setLtfConfirmation(editTrade.ltf_confirmation !== undefined ? editTrade.ltf_confirmation : true);
      setClearTarget(editTrade.clear_target !== undefined ? editTrade.clear_target : true);
      setRiskShieldOk(editTrade.risk_shield_ok !== undefined ? editTrade.risk_shield_ok : true);

      setEntryReason(editTrade.entry_reason || '');
      setSlReason(editTrade.sl_reason || '');
      const isKnownSess = SESSION_OPTIONS.some((s) => s.value === editTrade.trading_session);
      setTradingSession(editTrade.trading_session || 'После открытия рынка (9:30)');
      setIsCustomSession(!isKnownSess && !!editTrade.trading_session);
      setNews(editTrade.news || '');
      setMistakeCategory(editTrade.mistake_category || (editTrade.net_pnl >= 0 ? '🟢 Нет ошибки (TP)' : 'Fomo / Shoshilish'));
      const rawHtf = (editTrade.htf_trend || '').toLowerCase();
      setHtfTrend(
        rawHtf.includes('bearish')
          ? '🔴 Bearish'
          : rawHtf.includes('range') || rawHtf.includes('choppy')
          ? '⚪ Range / Choppy'
          : '🟢 Bullish'
      );
      setSmtDivergence(editTrade.smt_divergence || '');
      setSmtNq(editTrade.smt_nq || '');
      setSmtEs(editTrade.smt_es || '');

      setChartUrl(editTrade.chart_url || '');
      setBeforePhoto(editTrade.before_photo || '');
      setInTradePhoto(editTrade.in_trade_photo || '');
      setAfterPhoto(editTrade.after_photo || '');
      setNotes(editTrade.notes || '');
      if (editTrade.strategy_id && strategies.some((s) => s.id === editTrade.strategy_id)) {
        setSelectedStrategyId(editTrade.strategy_id);
      } else {
        setSelectedStrategyId(activeStrategyId || strategies[0]?.id || 'strat-1');
      }
      if (isCustomStrategyMode || extraIctCustomItems.length > 0) {
        const initialMap: Record<string, boolean> = {};
        const totalForEdit = activeStrategyItems.length > 0 ? activeStrategyItems.length : 5;
        const passedAll = editTrade.checklist_score >= totalForEdit || editTrade.discipline === 'A_PLUS';
        activeStrategyItems.forEach((it, idx) => {
          initialMap[it.id] = passedAll || idx < (editTrade.checklist_score || 0);
        });
        setCustomCheckMap(initialMap);
      }
    } else {
      const savedDraft = loadNewTradeDraft();
      setActiveTab(savedDraft?.activeTab || 'main');
      const initialAccId =
        (savedDraft?.accountId && accounts.some((a) => a.id === savedDraft.accountId)
          ? savedDraft.accountId
          : accounts.find((a) => a.id === activeAccountId)?.id) ||
          accounts[0]?.id ||
          'acc-tradify';
      const initialAccObj = accounts.find((a) => a.id === initialAccId);
      const initialMarket = detectAccountMarket(initialAccObj);
      setAccountId(initialAccId);
      setOrderName(savedDraft?.orderName ?? 'Order');
      setInstrument(savedDraft?.instrument ?? getDefaultInstrumentForMarket(initialMarket));
      setIsCustomInstrument(savedDraft?.isCustomInstrument ?? false);
      const initDate = savedDraft?.date ?? getLocalDateStr();
      const initTime = savedDraft?.time ?? getLocalTimeStr();
      setDate(initDate);
      setTime(initTime);
      setDirection(savedDraft?.direction ?? 'Long');
      setQuantity(savedDraft?.quantity ?? 1);
      setEntryPrice(savedDraft?.entryPrice ?? '');
      setStopLoss(savedDraft?.stopLoss ?? '');
      setExitPrice(savedDraft?.exitPrice ?? '');
      setGrossPnl(savedDraft?.grossPnl ?? '');
      setCommission(savedDraft?.commission ?? (initialMarket === 'futures' ? '1.24' : '0'));
      setNetPnl(savedDraft?.netPnl ?? '');
      setDuration(savedDraft?.duration ?? '12m 30s');

      setRiskPercent(savedDraft?.riskPercent ?? 0.2);
      setSlPips(savedDraft?.slPips ?? '0');
      setRrRatio(savedDraft?.rrRatio ?? '2.1');
      setFollowedRules(savedDraft?.followedRules ?? true);
      setPnlPercent(savedDraft?.pnlPercent ?? '');
      setResultTag(savedDraft?.resultTag ?? 'PROFIT');
      setMentalState(savedDraft?.mentalState ?? 'NO');

      setAsiaSweep(savedDraft?.asiaSweep ?? false);
      setLondonSweep(savedDraft?.londonSweep ?? false);
      setNySweep(savedDraft?.nySweep ?? false);
      setSessionSweep(savedDraft?.sessionSweep ?? (prefillSessionSweep || false));
      setHtfFvgOb(savedDraft?.htfFvgOb ?? false);
      setLtfConfirmation(savedDraft?.ltfConfirmation ?? false);
      setClearTarget(savedDraft?.clearTarget ?? false);
      setRiskShieldOk(savedDraft?.riskShieldOk ?? false);

      const autoMacroInit = detectMacroFromUzbTime(
        savedDraft?.date ?? getLocalDateStr(),
        savedDraft?.time ?? getLocalTimeStr()
      );
      setEntryReason(savedDraft?.entryReason ?? '');
      setSlReason(savedDraft?.slReason ?? '');
      setTradingSession(savedDraft?.tradingSession ?? autoMacroInit.sessionValue);
      setIsCustomSession(savedDraft?.isCustomSession ?? false);
      setNews(savedDraft?.news ?? '');
      setMistakeCategory(savedDraft?.mistakeCategory ?? '🟢 Нет ошибки (TP)');
      setHtfTrend(savedDraft?.htfTrend ?? '🟢 Bullish');
      setSmtDivergence(savedDraft?.smtDivergence ?? '');
      setSmtNq(savedDraft?.smtNq ?? '');
      setSmtEs(savedDraft?.smtEs ?? '');

      setChartUrl(savedDraft?.chartUrl ?? '');
      setBeforePhoto(savedDraft?.beforePhoto ?? '');
      setInTradePhoto(savedDraft?.inTradePhoto ?? '');
      setAfterPhoto(savedDraft?.afterPhoto ?? '');
      setNotes(savedDraft?.notes ?? '');
      if (savedDraft?.selectedStrategyId && strategies.some((s) => s.id === savedDraft.selectedStrategyId)) {
        setSelectedStrategyId(savedDraft.selectedStrategyId);
      } else {
        setSelectedStrategyId(activeStrategyId || strategies[0]?.id || 'strat-1');
      }
      if (savedDraft?.customCheckMap) {
        setCustomCheckMap(savedDraft.customCheckMap);
      } else if (isCustomStrategyMode) {
        const preMap: Record<string, boolean> = {};
        activeStrategyItems.forEach((it, idx) => {
          preMap[it.id] = prefillChecklistScore > 0 && idx < prefillChecklistScore;
        });
        setCustomCheckMap(preMap);
      } else {
        setCustomCheckMap({});
      }
      draftHydratedRef.current = true;
    }
  }, [editTrade, isOpen, activeAccountId, prefillSessionSweep, prefillChecklistScore, isCustomStrategyMode, activeStrategyItems, accounts]);

  // Persist in-progress new trade draft automatically so switching screens/apps or tab reloads never lose typed text or links
  useEffect(() => {
    if (!isOpen || editTrade || !draftHydratedRef.current) return;
    const draft: NewTradeDraft = {
      activeTab,
      accountId,
      orderName,
      instrument,
      isCustomInstrument,
      date,
      time,
      direction,
      quantity,
      entryPrice,
      stopLoss,
      exitPrice,
      grossPnl,
      commission,
      netPnl,
      duration,
      riskPercent,
      slPips,
      rrRatio,
      followedRules,
      pnlPercent,
      resultTag,
      mentalState,
      asiaSweep,
      londonSweep,
      nySweep,
      sessionSweep,
      htfFvgOb,
      ltfConfirmation,
      clearTarget,
      riskShieldOk,
      entryReason,
      slReason,
      tradingSession,
      isCustomSession,
      news,
      mistakeCategory,
      htfTrend,
      smtDivergence,
      smtNq,
      smtEs,
      chartUrl,
      beforePhoto,
      inTradePhoto,
      afterPhoto,
      notes,
      customCheckMap,
      selectedStrategyId,
    };
    try {
      localStorage.setItem(NEW_TRADE_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage quota errors
    }
  }, [
    isOpen,
    editTrade,
    activeTab,
    accountId,
    orderName,
    instrument,
    isCustomInstrument,
    date,
    time,
    direction,
    quantity,
    entryPrice,
    stopLoss,
    exitPrice,
    grossPnl,
    commission,
    netPnl,
    duration,
    riskPercent,
    slPips,
    rrRatio,
    followedRules,
    pnlPercent,
    resultTag,
    mentalState,
    asiaSweep,
    londonSweep,
    nySweep,
    sessionSweep,
    htfFvgOb,
    ltfConfirmation,
    clearTarget,
    riskShieldOk,
    entryReason,
    slReason,
    tradingSession,
    isCustomSession,
    news,
    mistakeCategory,
    htfTrend,
    smtDivergence,
    smtNq,
    smtEs,
    chartUrl,
    beforePhoto,
    inTradePhoto,
    afterPhoto,
    notes,
    customCheckMap,
    selectedStrategyId,
  ]);

  const liveMacroDetection = useMemo(
    () => detectMacroFromUzbTime(date, time),
    [date, time]
  );

  const macroEval = useMemo(
    () => evaluateMacroEntry(date, time, tradingSession),
    [date, time, tradingSession]
  );

  if (!isOpen) return null;

  // Auto-calculate P&L
  const handleAutoCalculate = () => {
    const entry = parseFloat(entryPrice);
    const exit = parseFloat(exitPrice);
    const comm = parseFloat(commission) || 0;
    const qty = quantity || 1;

    if (!isNaN(entry) && !isNaN(exit)) {
      const diff = direction === 'Long' ? exit - entry : entry - exit;
      const inst = instrument.trim().toUpperCase();
      let pointVal = 2; // MNQ
      if (inst.startsWith('MNQ')) pointVal = 2;
      else if (inst.startsWith('MES')) pointVal = 5;
      else if (inst.startsWith('MGC')) pointVal = 10;
      else if (inst.startsWith('NQ')) pointVal = 20;
      else if (inst.startsWith('ES')) pointVal = 50;
      else if (inst === 'GC' || inst.startsWith('GC')) pointVal = 100;
      else if (inst === 'XAUUSD') pointVal = 100;
      else if (inst === 'EURUSD' || inst === 'GBPUSD') pointVal = 100000;
      else if (inst.includes('NAS') || inst.includes('US100') || inst.includes('US30') || inst.includes('SPX')) pointVal = 1;
      else if (inst.endsWith('USDT') || inst.endsWith('USDC') || inst.includes('PERP') || inst === 'BTC' || inst === 'ETH' || inst === 'SOL') pointVal = 1;

      const calcGross = diff * pointVal * qty;
      const calcNet = calcGross - comm;
      setGrossPnl(calcGross.toFixed(2));
      setNetPnl(calcNet.toFixed(2));

      // Calculate % of selected account balance (not hardcoded 50k)
      const safeBal = currentAccountBalance > 0 ? currentAccountBalance : 50000;
      const pnlPct = (calcNet / safeBal) * 100;
      setPnlPercent(`${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(2)}%`);

      if (calcNet > 0) setResultTag('PROFIT');
      else if (calcNet < 0) setResultTag('LOSS');
      else setResultTag('BE');
    }
  };

  const handleGrossChange = (val: string) => {
    setGrossPnl(val);
    const g = parseFloat(val);
    const c = parseFloat(commission) || 0;
    if (!isNaN(g)) {
      const n = g - c;
      setNetPnl(n.toFixed(2));
      const pnlPct = (n / currentAccountBalance) * 100;
      setPnlPercent(`${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(2)}%`);
      if (n > 0) setResultTag('PROFIT');
      else if (n < 0) setResultTag('LOSS');
      else setResultTag('BE');
    }
  };

  const handleUzbTimeChange = (nextTime: string) => {
    setTime(nextTime);
    if (!isBacktest && /^\d{1,2}:\d{2}$/.test(nextTime)) {
      const detected = detectMacroFromUzbTime(date, nextTime);
      setTradingSession(detected.sessionValue);
      setIsCustomSession(false);
    }
  };

  const handleNyTimeChange = (nextNyTime: string) => {
    if (!/^\d{1,2}:\d{2}$/.test(nextNyTime)) return;
    const { uzbTimeStr } = convertNyToUzbTime(date, nextNyTime);
    setTime(uzbTimeStr);
    if (!isBacktest) {
      const detected = detectMacroFromUzbTime(date, uzbTimeStr);
      setTradingSession(detected.sessionValue);
      setIsCustomSession(false);
    }
  };

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    if (!isBacktest && /^\d{4}-\d{2}-\d{2}$/.test(nextDate) && /^\d{1,2}:\d{2}$/.test(time)) {
      const detected = detectMacroFromUzbTime(nextDate, time);
      setTradingSession(detected.sessionValue);
    }
  };

  const handleSelectMacroOrSession = (nextSession: string) => {
    setTradingSession(nextSession);
    setIsCustomSession(false);
    if (!isBacktest) {
      const resolved = resolveUzbTimeForSessionSelection(date, nextSession, time);
      if (resolved) {
        setTime(resolved.uzbTime);
      }
    }
  };

  const handleCustomSessionInputChange = (rawText: string) => {
    setTradingSession(rawText);
    if (!isBacktest) {
      const resolved = resolveUzbTimeForSessionSelection(date, rawText);
      if (resolved) {
        setTime(resolved.uzbTime);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const finalComm = parseFloat(commission) || 0;
    const finalNet = parseFloat(netPnl) || 0;
    const finalGross = parseFloat(grossPnl) || (finalNet + finalComm);

    const activeAccObj = accounts.find((a) => a.id === accountId);

    // 100% checklist mukofot animatsiyasi (Confetti)
    if (effectiveMandatoryPassed && currentCheckScore >= currentCheckTotal) {
      try {
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (err) {
        // safe fallback
      }
    }

    const newTrade: Trade = {
      id: editTrade ? editTrade.id : `tr-${Date.now()}`,
      account_id: accountId,
      account_name: activeAccObj ? activeAccObj.name : 'Tradify 50K',
      strategy_id: currentStrategyObj?.id || selectedStrategyId,
      strategy_name: effectiveStrategyName,
      date,
      time: isBacktest 
        ? '' 
        : (/^\d{1,2}:\d{2}$/.test(time) ? time : (editTrade?.time || getLocalTimeStr())),
      instrument: instrument.trim().toUpperCase(),
      direction,
      quantity: Number(quantity) || 1,
      entry_price: parseFloat(entryPrice) || 0,
      stop_loss: parseFloat(stopLoss) || 0,
      exit_price: parseFloat(exitPrice) || 0,
      gross_pnl: finalGross,
      commission: finalComm,
      net_pnl: finalNet,
      duration: duration.trim() || '10m',
      checklist_score: currentCheckScore,
      checklist_total: currentCheckTotal,
      discipline:
        effectiveMandatoryPassed && currentCheckScore >= currentCheckTotal
          ? 'A_PLUS'
          : effectiveMandatoryPassed
          ? 'PARTIAL'
          : 'RULE_VIOLATION',
      session_sweep: effectiveMandatoryPassed,
      mental_state: mentalState,
      notes: notes.trim(),
      chart_url: chartUrl.trim() || beforePhoto.trim() || '',
      created_at: editTrade ? editTrade.created_at : new Date().toISOString(),

      // Notion properties
      risk_percent: Number(riskPercent) || 0.2,
      sl_pips: parseFloat(slPips) || 0,
      rr_ratio: parseFloat(rrRatio) || 0,
      followed_rules: followedRules,
      pnl_percent: (() => {
        const accBal = activeAccObj?.initial_balance || currentAccountBalance || 50000;
        if (accBal > 0) return Number(((finalNet / accBal) * 100).toFixed(2));
        return parseFloat(pnlPercent.replace('%', '')) || 0;
      })(),
      result_tag: resultTag,
      before_photo: beforePhoto.trim(),
      in_trade_photo: inTradePhoto.trim(),
      after_photo: afterPhoto.trim(),
      entry_reason: entryReason.trim(),
      sl_reason: slReason.trim(),
      trading_session: tradingSession.trim(),
      news: news.trim(),
      mistake_category: mistakeCategory.trim(),
      htf_trend: htfTrend.trim(),
      smt_divergence: smtDivergence.trim(),
      smt_nq: smtNq.trim(),
      smt_es: smtEs.trim(),

      // Specific checklist checkmarks
      asia_sweep: asiaSweep,
      london_sweep: londonSweep,
      ny_sweep: nySweep,
      htf_fvg_ob: htfFvgOb,
      ltf_confirmation: ltfConfirmation,
      clear_target: clearTarget,
      risk_shield_ok: riskShieldOk,
    };

    if (!editTrade) {
      clearNewTradeDraft();
    }
    onSave(newTrade);
    onClose();
  };

  const handleDiscardAndClose = () => {
    if (!editTrade) {
      clearNewTradeDraft();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-[#0b0f19] border border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-[#070b14] flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                {editTrade ? tr('Sdelkani Tahrirlash', 'Редактировать сделку', 'Edit Trade') : tr('+ Yangi Sdelka Qo‘shish (Notion)', '+ Добавить сделку (Notion)', '+ Log New Trade (Notion)')}
                <span className="text-xs bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded-full border border-slate-700">
                  {orderName}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                {tr('Savdo jurnali va umumiy hisobot uchun barcha maydonlar va strategiya shartlari', 'Все поля журнала и условия вашей стратегии', 'All journal fields and strategy checklist rules')}
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={handleDiscardAndClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="flex items-center px-6 border-b border-slate-800 bg-[#070b14]/70 overflow-x-auto text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('main')}
            className={`py-3 px-4 border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'main'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" /> {tr('Asosiy & Narxlar', 'Основное и цены', 'Core & Prices')}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('checklist')}
            className={`py-3 px-4 border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'checklist'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" /> {tr('Strategiya Galochkalari', 'Чек-лист стратегии', 'Strategy Rules')} ({currentCheckScore}/{currentCheckTotal})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notion')}
            className={`py-3 px-4 border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'notion'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Brain className="w-3.5 h-3.5" /> {tr('Sabablar & Xatolar', 'Причины и ошибки', 'Reasons & Notes')}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('photos')}
            className={`py-3 px-4 border-b-2 flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === 'photos'
                ? 'border-emerald-500 text-emerald-400 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" /> {tr('Rasm & Grafik Linklari', 'Скрины и графики', 'Charts & Links')}
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          <div className="p-6 max-h-[70vh] overflow-y-auto space-y-5 custom-scrollbar text-xs">

            {/* TAB 1: ASOSIY & NARXLAR */}
            {activeTab === 'main' && (
              <div className="space-y-4">
                
                {/* Prop Account & Instrument Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      Prop Hisob <span className="text-cyan-400">*</span>
                    </label>
                    <select
                      value={accountId}
                      onChange={(e) => {
                        const newAccId = e.target.value;
                        setAccountId(newAccId);
                        const targetAcc = accounts.find((a) => a.id === newAccId);
                        const newMarket = detectAccountMarket(targetAcc);
                        if (!editTrade) {
                          if (instrument === 'MNQ' || instrument === 'NAS100' || instrument === 'BTCUSDT') {
                            setInstrument(getDefaultInstrumentForMarket(newMarket));
                          }
                          if (commission === '1.24' || commission === '0') {
                            setCommission(newMarket === 'futures' ? '1.24' : '0');
                          }
                        }
                        const newBal = targetAcc?.initial_balance || 50000;
                        if (netPnl) {
                          const n = parseFloat(netPnl) || 0;
                          const pct = (n / newBal) * 100;
                          setPnlPercent(`${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`);
                        }
                      }}
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-cyan-500"
                    >
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name} (${acc.initial_balance?.toLocaleString()})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1 flex items-center justify-between">
                      <span>Пара (Instrument) <span className="text-emerald-400">*</span></span>
                      {instrument && (
                        <span className="text-[10px] text-emerald-400 font-mono font-bold">
                          {instrument}
                        </span>
                      )}
                    </label>

                    {/* Instrument Selector Dropdown (strictly filtered by account market) */}
                    <select
                      value={
                        marketInstruments.some((i) => i.symbol === instrument && i.symbol !== 'CUSTOM')
                          ? instrument
                          : 'CUSTOM'
                      }
                      onChange={(e) => {
                        if (e.target.value !== 'CUSTOM') {
                          setInstrument(e.target.value);
                          setIsCustomInstrument(false);
                        } else {
                          setIsCustomInstrument(true);
                        }
                      }}
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-emerald-500 font-medium"
                    >
                      {marketInstruments.map((inst) => (
                        <option key={inst.symbol} value={inst.symbol}>
                          {inst.name}
                        </option>
                      ))}
                    </select>

                    {/* Custom input if "CUSTOM" or custom ticker entered */}
                    {(isCustomInstrument || !marketInstruments.some((i) => i.symbol === instrument && i.symbol !== 'CUSTOM')) && (
                      <input
                        type="text"
                        required
                        placeholder={
                          isForexMarket
                            ? 'Katirovkani kiriting: masalan NAS100, GBPUSD...'
                            : isPerpsMarket
                            ? 'Katirovkani kiriting: masalan BTCUSDT, AVAXUSDT...'
                            : 'Katirovkani kiriting: masalan MNQH7, SILVER...'
                        }
                        value={instrument}
                        onChange={(e) => setInstrument(e.target.value.toUpperCase())}
                        className="w-full mt-1.5 bg-[#131b2e] border border-cyan-500/60 rounded-xl px-3 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-cyan-400 animate-in fade-in duration-100"
                      />
                    )}

                    {/* Quick Select Badges */}
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {(isForexMarket
                        ? [
                            { s: 'NAS100', l: 'NAS100 (NASDAQ)' },
                            { s: 'XAUUSD', l: 'XAUUSD (Gold)' },
                            { s: 'EURUSD', l: 'EURUSD' },
                            { s: 'US30', l: 'US30' },
                          ]
                        : isPerpsMarket
                        ? [
                            { s: 'BTCUSDT', l: 'BTCUSDT' },
                            { s: 'ETHUSDT', l: 'ETHUSDT' },
                            { s: 'SOLUSDT', l: 'SOLUSDT' },
                          ]
                        : [
                            { s: 'MNQ', l: 'MNQ (Micro)' },
                            { s: 'NQ', l: 'NQ (Mini)' },
                            { s: 'MES', l: 'MES (Micro)' },
                            { s: 'MGC', l: 'MGC (Gold)' },
                          ]
                      ).map((item) => (
                        <button
                          key={item.s}
                          type="button"
                          onClick={() => {
                            setInstrument(item.s);
                            setIsCustomInstrument(false);
                          }}
                          className={`text-[10px] font-mono px-2.5 py-0.5 rounded-lg border transition ${
                            instrument === item.s
                              ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {item.l}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      Позиция (Yo‘nalish)
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDirection('Long')}
                        className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 border transition ${
                          direction === 'Long'
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" /> Long (Buy)
                      </button>
                      <button
                        type="button"
                        onClick={() => setDirection('Short')}
                        className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 border transition ${
                          direction === 'Short'
                            ? 'bg-rose-500/20 border-rose-500 text-rose-400'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        <ArrowDownRight className="w-3.5 h-3.5" /> Short (Sell)
                      </button>
                    </div>
                  </div>
                </div>

                {/* Date, Dual UZB <-> NY Time Inputs & Emotion */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      Дата (Sana) <span className="text-emerald-400">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => handleDateChange(e.target.value)}
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      Vaqt (UZB 🇺🇿)
                    </label>
                    <input
                      type="time"
                      value={time}
                      onChange={(e) => handleUzbTimeChange(e.target.value)}
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                    {!isBacktest && (
                      <span className="text-[10px] font-mono text-slate-400 mt-1 block truncate">
                        {liveMacroDetection.uzbRange}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      NY Vaqti ({liveMacroDetection.nyInfo.tzLabel} 🇺🇸)
                    </label>
                    <input
                      type="time"
                      value={liveMacroDetection.nyInfo.nyTimeStr}
                      onChange={(e) => handleNyTimeChange(e.target.value)}
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                    {!isBacktest && (
                      <span
                        className="text-[10px] font-mono text-emerald-400 mt-1 block truncate"
                        title={liveMacroDetection.sessionValue}
                      >
                        {liveMacroDetection.isMacro ? '⏰ ' : '📍 '}
                        {MACRO_DEFINITIONS.find((m) => m.value === liveMacroDetection.sessionValue)?.shortLabel || liveMacroDetection.sessionValue}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      Эмоция какая была?
                    </label>
                    <select
                      value={mentalState}
                      onChange={(e) => setMentalState(e.target.value as MentalState)}
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-emerald-500"
                    >
                      <option value="NO">NO (Neytral / Xotirjam)</option>
                      <option value="Xotirjam">Xotirjam (Reja bo‘yicha)</option>
                      <option value="Bozor ochilishiga shoshilish">Shoshilish (Open rush)</option>
                      <option value="Yurak siqildi">Yurak siqildi (Fomo)</option>
                      <option value="Asab / Alam olish">Asab / Alam olish (Revenge)</option>
                    </select>
                  </div>
                </div>

                {/* Live Macro Entry Verification Strip */}
                {!isBacktest && (
                  <div
                    className={`px-3.5 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
                      macroEval.inMacro
                        ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                        : macroEval.isNyOpenWindow
                        ? 'bg-cyan-950/30 border-cyan-500/40 text-cyan-300'
                        : 'bg-amber-950/25 border-amber-500/40 text-amber-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-medium">
                      <span>{macroEval.inMacro ? '✓' : macroEval.isNyOpenWindow ? '🔔' : '⚠'}</span>
                      <span>{macroEval.longStatusUz}</span>
                    </div>
                    {macroEval.sessionMismatch && (
                      <button
                        type="button"
                        onClick={() => {
                          const resolved = resolveUzbTimeForSessionSelection(date, tradingSession);
                          if (resolved) setTime(resolved.uzbTime);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-[11px] transition cursor-pointer"
                      >
                        {tr('Macro vaqtiga moslash', 'Подогнать под Macro', 'Sync to Macro')} ({macroEval.expectedSessionUzbRange})
                      </button>
                    )}
                  </div>
                )}

                {/* Notion Risk & R:R & Natija */}
                <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-slate-400 font-medium mb-1">
                      Риск (masalan: 0.2%)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      value={riskPercent}
                      onChange={(e) => setRiskPercent(Number(e.target.value))}
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 font-medium mb-1">
                      SL (0 yoki -1)
                    </label>
                    <input
                      type="text"
                      value={slPips}
                      onChange={(e) => setSlPips(e.target.value)}
                      placeholder="0 yoki -1"
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 font-medium mb-1">
                      R:R (masalan: 2.1, 4, -1)
                    </label>
                    <input
                      type="text"
                      value={rrRatio}
                      onChange={(e) => setRrRatio(e.target.value)}
                      placeholder="2.1"
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 font-medium mb-1">
                      Результат
                    </label>
                    <select
                      value={resultTag}
                      onChange={(e) => setResultTag(e.target.value as ResultTag)}
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                    >
                      <option value="PROFIT">Прибыльная (TP)</option>
                      <option value="LOSS">Убыточная (SL)</option>
                      <option value="BE">БУ (Bezubitok)</option>
                    </select>
                  </div>
                </div>

                {/* Asosiy Sof Foyda / Zarar (Net P&L) */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-950 border-2 border-emerald-500/40 shadow-xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1">
                      <label className="block text-slate-200 font-bold mb-1 text-xs flex items-center gap-1.5">
                        <DollarSign className="w-4 h-4 text-emerald-400" />
                        <span>Чистый P&L ($)</span>
                        <span className="text-emerald-400 font-bold">*</span>
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        placeholder="+301.41 yoki -100"
                        value={netPnl}
                        onChange={(e) => {
                          setNetPnl(e.target.value);
                          if (!grossPnl) setGrossPnl(e.target.value);
                          const n = parseFloat(e.target.value) || 0;
                          const pct = (n / currentAccountBalance) * 100;
                          setPnlPercent(`${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`);
                          if (n > 0) setResultTag('PROFIT');
                          else if (n < 0) setResultTag('LOSS');
                        }}
                        className="w-full bg-[#131b2e] border border-emerald-500/60 rounded-xl px-3.5 py-2.5 text-white font-mono font-bold text-sm tracking-tight focus:outline-none focus:border-emerald-400 shadow-inner"
                      />
                    </div>

                    <div className="sm:w-56 flex flex-col justify-end">
                      <span className="text-[11px] text-slate-400 block mb-1">
                        P&L Foizi ({currentAccountObj ? currentAccountObj.name : 'Balansdan'}):
                      </span>
                      <div className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono font-bold text-xs text-center text-emerald-400">
                        {pnlPercent || (netPnl ? `${((parseFloat(netPnl) || 0) / (currentAccountBalance / 100)).toFixed(2)}%` : '+0.00%')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Qo'shimcha narxlar va parametrlar (Ixtiyoriy yashirin quti) */}
                <details className="p-3 rounded-xl bg-slate-900/40 border border-slate-800 text-xs text-slate-400 group">
                  <summary className="cursor-pointer text-[11px] font-semibold text-slate-400 hover:text-slate-200 flex items-center justify-between select-none">
                    <span>
                      {isForexMarket
                        ? '⚙️ Qo‘shimcha narxlar va lot (ixtiyoriy)'
                        : isPerpsMarket
                        ? '⚙️ Qo‘shimcha narxlar va hajm (ixtiyoriy)'
                        : '⚙️ Qo‘shimcha narxlar va kontrakt (ixtiyoriy)'}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono group-open:rotate-180 transition-transform">▼</span>
                  </summary>
                  
                  <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5">
                          {isForexMarket ? 'Lot (Volume):' : isPerpsMarket ? 'Hajm (Coin):' : 'Kontrakt (Qty):'}
                        </label>
                        <input
                          type="number"
                          step={isForexMarket ? '0.01' : isPerpsMarket ? '0.001' : '1'}
                          min={isForexMarket ? 0.01 : isPerpsMarket ? 0.001 : 1}
                          value={quantity}
                          onChange={(e) => setQuantity(Number(e.target.value))}
                          className="w-full bg-[#131b2e] border border-slate-700 rounded-lg px-2 py-1 text-white font-mono text-[11px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5">Komissiya ($):</label>
                        <input
                          type="number"
                          step="0.01"
                          value={commission}
                          onChange={(e) => setCommission(e.target.value)}
                          className="w-full bg-[#131b2e] border border-slate-700 rounded-lg px-2 py-1 text-white font-mono text-[11px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5">Yalpi Gross ($):</label>
                        <input
                          type="number"
                          step="0.01"
                          value={grossPnl}
                          onChange={(e) => setGrossPnl(e.target.value)}
                          className="w-full bg-[#131b2e] border border-slate-700 rounded-lg px-2 py-1 text-white font-mono text-[11px]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5">Kirish narxi:</label>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="31198.75"
                          value={entryPrice}
                          onChange={(e) => setEntryPrice(e.target.value)}
                          className="w-full bg-[#131b2e] border border-slate-700 rounded-lg px-2 py-1 text-white font-mono text-[11px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5">Stop Loss narxi:</label>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="31183.75"
                          value={stopLoss}
                          onChange={(e) => setStopLoss(e.target.value)}
                          className="w-full bg-[#131b2e] border border-slate-700 rounded-lg px-2 py-1 text-white font-mono text-[11px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5">Chiqish narxi:</label>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="31350.50"
                          value={exitPrice}
                          onChange={(e) => setExitPrice(e.target.value)}
                          className="w-full bg-[#131b2e] border border-slate-700 rounded-lg px-2 py-1 text-white font-mono text-[11px]"
                        />
                      </div>
                    </div>
                  </div>
                </details>

              </div>
            )}

            {/* TAB 2: STRATEGIYA CHECKLISTI & GALOCHKALAR */}
            {activeTab === 'checklist' && (
              <div className="space-y-4">
                {strategies.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-300">
                      {tr('Qaysi strategiya bo‘yicha kirildi?', 'По какой стратегии открыта сделка?', 'Which strategy was used?')}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {strategies.map((strat) => {
                        const isSel = strat.id === (currentStrategyObj?.id || selectedStrategyId);
                        return (
                          <button
                            key={strat.id}
                            type="button"
                            onClick={() => {
                              setSelectedStrategyId(strat.id);
                              setCustomCheckMap({});
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer flex items-center gap-1 ${
                              isSel
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            <span>{strat.type === 'ict' ? '⚡' : strat.type === 'classic' ? '📊' : '✨'}</span>
                            <span>{strat.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-white text-sm flex items-center gap-2">
                      <CheckSquare className="w-4 h-4 text-emerald-400" />
                      {isCustomStrategyMode ? `${effectiveStrategyName} — ${tr('Strategiya Shartlari', 'Условия стратегии', 'Strategy Rules')}` : `${effectiveStrategyName} — ${tr('Savdodan Oldingi Shartlar', 'Условия перед сделкой', 'Pre-Trade Rules')}`}
                    </span>
                    <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
                      currentCheckScore === currentCheckTotal
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                        : currentCheckScore >= Math.max(1, currentCheckTotal - 1)
                          ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}>
                      {currentCheckScore} / {currentCheckTotal} {currentCheckScore === currentCheckTotal ? '✨ IDEAL SETUP (100%)' : tr('bajarildi', 'выполнено', 'checked')}
                    </span>
                  </div>

                  {isCustomStrategyMode ? (
                    <div className="space-y-2.5">
                      <p className="text-slate-400 text-xs mb-3">
                        {tr(
                          `Tanlangan "${effectiveStrategyName}" strategiyangiz bo‘yicha bajarilgan shartlarni belgilang:`,
                          `Отметьте выполненные условия по стратегии "${effectiveStrategyName}":`,
                          `Check the completed rules for your "${effectiveStrategyName}" strategy:`
                        )}
                      </p>
                      {activeStrategyItems.map((item, idx) => {
                        const checked = Boolean(customCheckMap[item.id]);
                        return (
                          <div
                            key={item.id}
                            onClick={() =>
                              setCustomCheckMap((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                            className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                              checked
                                ? 'bg-emerald-950/20 border-emerald-500/40 text-white'
                                : 'bg-slate-900/40 border-slate-800 text-slate-400'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              {checked ? (
                                <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-600 shrink-0" />
                              )}
                              <div>
                                <strong className="block text-xs flex items-center gap-1.5">
                                  <span>{idx + 1}. {item.title}</span>
                                  {item.is_mandatory && (
                                    <span className="text-[10px] bg-rose-500/20 text-rose-300 px-1.5 py-0.2 rounded font-mono">
                                      Majburiy
                                    </span>
                                  )}
                                </strong>
                                <span className="text-[11px] text-slate-400">{item.description}</span>
                              </div>
                            </div>
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded shrink-0 ${
                                checked ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'
                              }`}
                            >
                              {checked ? 'HA' : 'YO‘Q'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <>
                      <p className="text-slate-400 text-xs mb-3">
                        Har bir shartni tekshirib galochka qo‘ying. <strong>Asia yoki London sessiyalaridan kamida 1 tasida likvidlik (sweep) olinsa yetarli</strong> — to‘liq 5/5 Ideal Setup hisoblanadi!
                      </p>

                  {/* Liquidity Sweep Status Banner */}
                  <div className={`mb-3 p-2.5 rounded-xl border flex items-center justify-between transition ${
                    hasLiquiditySweep 
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300' 
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}>
                    <div className="flex items-center gap-2 text-xs">
                      {hasLiquiditySweep ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-600 shrink-0" />
                      )}
                      <span>
                        {hasLiquiditySweep ? (
                          <>
                            <strong>Sessiya Likvidligi Olingan:</strong>{' '}
                            {[
                              asiaSweep && 'Asia',
                              londonSweep && 'London',
                              nySweep && 'New York',
                              !asiaSweep && !londonSweep && !nySweep && sessionSweep && 'Sessiya',
                            ]
                              .filter(Boolean)
                              .join(', ')}{' '}
                            likvidligi olindi (Ideal setup uchun yetarli)
                          </>
                        ) : (
                          <><strong>Likvidlik Sweepi Kerak:</strong> Kamida Asia, London yoki New York sessiyasidan likvidlik olingan bo‘lishi lozim</>
                        )}
                      </span>
                    </div>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                      hasLiquiditySweep ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'
                    }`}>
                      {hasLiquiditySweep ? '1/1 BALL' : '0/1 BALL'}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    
                    {/* 1. Asia Sweep */}
                    <div 
                      onClick={() => {
                        const nextVal = !asiaSweep;
                        setAsiaSweep(nextVal);
                        if (nextVal) setSessionSweep(true);
                      }}
                      className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                        asiaSweep ? 'bg-emerald-950/20 border-emerald-500/40 text-white' : 'bg-slate-900/40 border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {asiaSweep ? <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" /> : <Square className="w-4 h-4 text-slate-600 shrink-0" />}
                        <div>
                          <strong className="block text-xs flex items-center gap-1.5">
                            1. Asia Sweep (Osiyo sessiyasi High / Low sweep bo‘ldimi?)
                            <span className="text-[10px] bg-cyan-500/20 text-cyan-400 px-1.5 py-0.2 rounded font-mono">1 ta sweep yetarli</span>
                          </strong>
                          <span className="text-[11px] text-slate-400">Osiyo likvidligi yechilgan bo‘lsa belgilang</span>
                        </div>
                      </div>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${asiaSweep ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
                        {asiaSweep ? 'SWEEP BOR' : 'YO‘Q'}
                      </span>
                    </div>

                    {/* 2. London Sweep */}
                    <div 
                      onClick={() => {
                        const nextVal = !londonSweep;
                        setLondonSweep(nextVal);
                        if (nextVal) setSessionSweep(true);
                      }}
                      className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                        londonSweep ? 'bg-emerald-950/20 border-emerald-500/40 text-white' : 'bg-slate-900/40 border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {londonSweep ? <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" /> : <Square className="w-4 h-4 text-slate-600 shrink-0" />}
                        <div>
                          <strong className="block text-xs flex items-center gap-1.5">
                            2. London Sweep (London sessiyasi High / Low sweep bo‘ldimi?)
                            <span className="text-[10px] bg-cyan-500/20 text-cyan-400 px-1.5 py-0.2 rounded font-mono">1 ta sweep yetarli</span>
                          </strong>
                          <span className="text-[11px] text-slate-400">London likvidligi yechilgan bo‘lsa belgilang</span>
                        </div>
                      </div>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${londonSweep ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
                        {londonSweep ? 'SWEEP BOR' : 'YO‘Q'}
                      </span>
                    </div>

                    {/* 3. New York Sweep */}
                    <div 
                      onClick={() => {
                        const nextVal = !nySweep;
                        setNySweep(nextVal);
                        if (nextVal) setSessionSweep(true);
                      }}
                      className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                        nySweep ? 'bg-emerald-950/20 border-emerald-500/40 text-white' : 'bg-slate-900/40 border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {nySweep ? <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" /> : <Square className="w-4 h-4 text-slate-600 shrink-0" />}
                        <div>
                          <strong className="block text-xs flex items-center gap-1.5">
                            3. New York Sweep (New York sessiyasi High / Low sweep bo‘ldimi?)
                            <span className="text-[10px] bg-cyan-500/20 text-cyan-400 px-1.5 py-0.2 rounded font-mono">1 ta sweep yetarli</span>
                          </strong>
                          <span className="text-[11px] text-slate-400">NY AM / NY PM yoki NY High/Low likvidligi yechilgan bo‘lsa belgilang</span>
                        </div>
                      </div>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${nySweep ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
                        {nySweep ? 'SWEEP BOR' : 'YO‘Q'}
                      </span>
                    </div>

                    {/* 4. Session Sweep (Boshqa / Pre-market) */}
                    <div 
                      onClick={() => setSessionSweep(!sessionSweep)}
                      className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                        sessionSweep ? 'bg-emerald-950/20 border-emerald-500/40 text-white' : 'bg-slate-900/40 border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {sessionSweep ? <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" /> : <Square className="w-4 h-4 text-slate-600 shrink-0" />}
                        <div>
                          <strong className="block text-xs flex items-center gap-1.5">
                            4. Pre-Market yoki Oldingi Kun Sweepi
                            <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded font-mono">Qo‘shimcha</span>
                          </strong>
                          <span className="text-[11px] text-slate-400">Pre-market yoki oldingi kun (PDH/PDL) likvidligi olingan bo‘lsa</span>
                        </div>
                      </div>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${sessionSweep ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'}`}>
                        {sessionSweep ? 'SWEEP BOR' : 'YO‘Q'}
                      </span>
                    </div>

                    {/* Barcha qolgan faol ICT va qo‘shimcha shartlar (Sozlamalardan tahrirlangan/qo‘shilganlar ham shu yerda chiqadi) */}
                    {activeStrategyItems
                      .filter((it) => it.id !== 'session-sweep')
                      .map((item, idx) => {
                        const checked = isChecklistItemChecked(item);
                        return (
                          <div
                            key={item.id}
                            onClick={() => toggleChecklistItemById(item)}
                            className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                              checked
                                ? 'bg-emerald-950/20 border-emerald-500/40 text-white'
                                : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              {checked ? (
                                <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-600 shrink-0" />
                              )}
                              <div>
                                <strong className="block text-xs flex items-center gap-1.5 flex-wrap">
                                  <span>{5 + idx}. {item.title}</span>
                                  {item.is_mandatory && (
                                    <span className="text-[10px] bg-rose-500/20 text-rose-300 px-1.5 py-0.2 rounded font-mono border border-rose-500/30">
                                      Majburiy
                                    </span>
                                  )}
                                </strong>
                                <span className="text-[11px] text-slate-400">{item.description}</span>
                              </div>
                            </div>
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded shrink-0 ${
                                checked ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500'
                              }`}
                            >
                              {checked ? 'HA' : 'YO‘Q'}
                            </span>
                          </div>
                        );
                      })}

                  </div>
                    </>
                  )}
                </div>

                {/* Followed Rules Switcher (Соблюдал ли ты правила?) */}
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
                  <div>
                    <strong className="text-white block text-xs">Соблюдал ли ты правила? (Qoidaga amal qildingizmi?)</strong>
                    <span className="text-slate-400 text-[11px]">Notion jadvalida DA yoki NET belgisi chiqadi</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFollowedRules(true)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold border transition ${
                        followedRules 
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' 
                          : 'bg-slate-900 border-slate-800 text-slate-500'
                      }`}
                    >
                      ДА
                    </button>
                    <button
                      type="button"
                      onClick={() => setFollowedRules(false)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold border transition ${
                        !followedRules 
                          ? 'bg-rose-500/20 border-rose-500 text-rose-400' 
                          : 'bg-slate-900 border-slate-800 text-slate-500'
                      }`}
                    >
                      НЕТ
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* TAB 3: NOTION SABABLAR & TAHLIL */}
            {activeTab === 'notion' && (
              <div className="space-y-4">
                
                {/* Kirish sababi */}
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Причины сделки (Kirish sababi)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="masalan: Trend Buy edi va tepadagi Daily FVG ga intilayotgan edi, M1 da iFVG tasdiqlandi..."
                    value={entryReason}
                    onChange={(e) => setEntryReason(e.target.value)}
                    className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Stop Loss sababi */}
                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Причины Stop Loss (Agar SL urgan bo‘lsa)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="masalan: bozor yurmadi umuman pastga, sababi bozor 9:30 da ochilgandan keyin katta sham berdi..."
                    value={slReason}
                    onChange={(e) => setSlReason(e.target.value)}
                    className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-rose-500"
                  />
                </div>

                {/* Sessiya va Xatolar */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-slate-300 font-medium">
                        Торговая сессия
                      </label>
                      {tradingSession && (
                        <span className="text-[10px] text-cyan-400 font-medium truncate max-w-[140px]">
                          {tradingSession}
                        </span>
                      )}
                    </div>

                    {/* Session Dropdown */}
                    <select
                      value={
                        SESSION_OPTIONS.some((s) => s.value === tradingSession)
                          ? tradingSession
                          : 'CUSTOM'
                      }
                      onChange={(e) => {
                        if (e.target.value !== 'CUSTOM') {
                          handleSelectMacroOrSession(e.target.value);
                        } else {
                          setIsCustomSession(true);
                        }
                      }}
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-emerald-500 font-medium"
                    >
                      {SESSION_OPTIONS.map((opt) => {
                        const def = MACRO_DEFINITIONS.find((m) => m.value === opt.value);
                        const uzbSuffix = def ? ` (${formatMacroUzbRange(date, def)})` : '';
                        return (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}{uzbSuffix}
                          </option>
                        );
                      })}
                    </select>

                    {/* Custom input if "CUSTOM" or not in predefined list */}
                    {(isCustomSession || !SESSION_OPTIONS.some((s) => s.value === tradingSession)) && (
                      <div className="mt-1.5 space-y-1">
                        <input
                          type="text"
                          placeholder="UZB yoki Macro vaqtini yozing: masalan 19:50-20:10 yoki 20:55..."
                          value={tradingSession}
                          onChange={(e) => handleCustomSessionInputChange(e.target.value)}
                          className="w-full bg-[#131b2e] border border-cyan-500/60 rounded-xl px-3 py-1.5 text-white text-xs focus:outline-none focus:border-cyan-400 animate-in fade-in duration-100"
                        />
                        {/\d{1,2}[:.]\d{2}/.test(tradingSession) && (
                          <div className="text-[10px] font-mono text-emerald-400 flex items-center justify-between px-1">
                            <span>
                              ✓ Avto hisoblandi: {time} UZB ({convertUzbToNyTime(date, time).nyTimeStr}{' '}
                              {convertUzbToNyTime(date, time).tzLabel})
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const detected = detectMacroFromUzbTime(date, time);
                                setTradingSession(detected.sessionValue);
                                setIsCustomSession(false);
                              }}
                              className="underline text-cyan-400 cursor-pointer"
                            >
                              {MACRO_DEFINITIONS.find((m) => m.value === detectMacroFromUzbTime(date, time).sessionValue)?.shortLabel} ni qo‘llash
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Quick Session & Macro Badges (UZB + NY auto sync) */}
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {[
                        { v: 'После открытия рынка (9:30)', l: '9:30 Open' },
                        { v: '09:50 – 10:10 EST (NY AM Open Macro)', l: '09:50-10:10 Macro' },
                        { v: '10:50 – 11:10 EST (NY AM Continuation Macro)', l: '10:50-11:10 Macro' },
                        { v: '13:10 – 13:40 EST (NY Afternoon Macro)', l: '13:10-13:40 Macro' },
                        { v: '13:50 – 14:10 EST (NY PM Continuation Macro)', l: '13:50-14:10 Macro' },
                        { v: 'London sessiyasi (London Open)', l: 'London' },
                      ].map((s) => {
                        const def = MACRO_DEFINITIONS.find((m) => m.value === s.v);
                        const uzbTitle = def ? formatMacroUzbRange(date, def) : s.v;
                        return (
                          <button
                            key={s.v}
                            type="button"
                            title={uzbTitle}
                            onClick={() => handleSelectMacroOrSession(s.v)}
                            className={`text-[9.5px] px-2 py-0.5 rounded-lg border transition cursor-pointer ${
                              tradingSession === s.v
                                ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            {s.l} {def ? `(${uzbTitle.replace(' UZB', '')})` : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      Категория ошибки
                    </label>
                    <input
                      type="text"
                      placeholder="🟢 Нет ошибки (TP), 9:30 Open Stock market, Fomo..."
                      value={mistakeCategory}
                      onChange={(e) => setMistakeCategory(e.target.value)}
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                    />
                  </div>
                </div>

                {/* HTF Trend va Yangiliklar */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      HTF Trend
                    </label>
                    <select
                      value={htfTrend}
                      onChange={(e) => setHtfTrend(e.target.value)}
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                    >
                      <option value="🟢 Bullish">🟢 Bullish</option>
                      <option value="🔴 Bearish">🔴 Bearish</option>
                      <option value="⚪ Range / Choppy">⚪ Range / Choppy</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      Сегодня какие новости
                    </label>
                    <input
                      type="text"
                      placeholder="CPI, NFP, FOMC yoki Yangiliksiz..."
                      value={news}
                      onChange={(e) => setNews(e.target.value)}
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                    />
                  </div>
                </div>

                {/* SMT Divergence */}
                <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">
                      SMT Divergence about (Tavsif)
                    </label>
                    <input
                      type="text"
                      placeholder="masalan: Silver uje sweep qilib bo‘lgan edi, ES esa low olmadi..."
                      value={smtDivergence}
                      onChange={(e) => setSmtDivergence(e.target.value)}
                      className="w-full bg-[#131b2e] border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-400 font-medium mb-1">
                        SMT Divergence NQ (Link)
                      </label>
                      <input
                        type="url"
                        placeholder="tradingview.com/x/... yoki fxreplay.com..."
                        value={smtNq}
                        onChange={(e) => setSmtNq(e.target.value)}
                        className="w-full bg-[#131b2e] border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-medium mb-1">
                        SMT Divergence ES (Link)
                      </label>
                      <input
                        type="url"
                        placeholder="tradingview.com/x/... yoki fxreplay.com..."
                        value={smtEs}
                        onChange={(e) => setSmtEs(e.target.value)}
                        className="w-full bg-[#131b2e] border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* TAB 4: RASM & GRAFIK LINKLARI */}
            {activeTab === 'photos' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-cyan-950/20 border border-cyan-500/30 text-cyan-300 text-xs">
                  💡 TradingView, FxReplay yoki rasm hosting (ibb.co, Lightshot, Imgur) havolalarini qo‘ying.
                  Jadvaldagi sdelkani bosganingizda rasm va grafik to‘g‘ridan-to‘g‘ri dastur ichida ochiladi!
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1 flex items-center gap-1.5">
                    <LinkIcon className="w-3.5 h-3.5 text-emerald-400" /> Asosiy Grafik Havolasi (URL)
                  </label>
                  <input
                    type="url"
                    placeholder="https://www.tradingview.com/x/... yoki https://fxreplay.com/..."
                    value={chartUrl}
                    onChange={(e) => setChartUrl(e.target.value)}
                    className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Before Trade / Photo (Savdodan oldingi tahlil rasmi URL)
                  </label>
                  <input
                    type="url"
                    placeholder="https://fxreplay.com/s/... yoki https://ibb.co/..."
                    value={beforePhoto}
                    onChange={(e) => setBeforePhoto(e.target.value)}
                    className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    In Trade Photo (Savdo davomidagi holat URL)
                  </label>
                  <input
                    type="url"
                    placeholder="https://fxreplay.com/s/... yoki https://tradingview.com/x/..."
                    value={inTradePhoto}
                    onChange={(e) => setInTradePhoto(e.target.value)}
                    className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    After Trade / Photo (Savdo yakunlanganidan keyingi rasm URL)
                  </label>
                  <input
                    type="url"
                    placeholder="https://fxreplay.com/s/... yoki https://ibb.co/..."
                    value={afterPhoto}
                    onChange={(e) => setAfterPhoto(e.target.value)}
                    className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Qo‘shimcha Izoh (Notes)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Sdelka haqida xulosangiz..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full bg-[#131b2e] border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                  />
                </div>
              </div>
            )}

          </div>

          {/* Modal Footer */}
          <div className="p-4 px-6 border-t border-slate-800 bg-[#070b14] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-lg border ${
                effectiveMandatoryPassed
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
              }`}>
                {isCustomStrategyMode
                  ? effectiveMandatoryPassed
                    ? tr('✓ Asosiy Shartlar Tasdiqlangan', '✓ Основные условия выполнены', '✓ Core Rules Confirmed')
                    : tr('⚠ Diqqat: Majburiy shart bajarilmagan!', '⚠ Внимание: обязательное условие не выполнено!', '⚠ Warning: Mandatory rule missing!')
                  : effectiveMandatoryPassed
                  ? tr('✓ Sweep Tasdiqlangan', '✓ Свип подтверждён', '✓ Sweep Confirmed')
                  : tr('⚠ Diqqat: Sweep bo‘lmagan!', '⚠ Внимание: нет свипа!', '⚠ Warning: No sweep yet!')}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleDiscardAndClose}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs transition"
              >
                {tr('Bekor qilish', 'Отмена', 'Cancel')}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition shadow-lg shadow-emerald-500/20"
              >
                <Check className="w-4 h-4" /> {tr('Sdelkani Saqlash', 'Сохранить сделку', 'Save Trade')}
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  );
};
