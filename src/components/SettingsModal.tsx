import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Save, 
  Database, 
  Copy, 
  Check, 
  RotateCcw, 
  Shield, 
  ShieldCheck,
  ListChecks, 
  AlertCircle,
  ExternalLink,
  Plus,
  Trash2,
  Zap,
  BarChart3,
  Sparkles,
  Pencil,
  Download,
  Upload,
  RefreshCw
} from 'lucide-react';
import { ChecklistItem, UserSettings, StrategyProfile } from '../types/journal';
import { testSupabaseConnection } from '../services/supabase';
import { WorkspaceBackupPayload, resolveStrategies } from '../services/storage';
import { DEFAULT_CHECKLIST_ITEMS, CLASSIC_CHECKLIST_ITEMS } from '../constants/initialData';
import { useLanguage } from '../contexts/LanguageContext';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  checklistItems: ChecklistItem[];
  onSaveSettings: (newSettings: UserSettings) => void;
  onSaveChecklistItems: (newItems: ChecklistItem[]) => void;
  onResetDemo: () => void;
  canManageSupabase?: boolean;
  pendingSyncCount?: number;
  onExportBackup?: () => void;
  onRestoreBackup?: (payload: WorkspaceBackupPayload) => Promise<void>;
  onSyncNow?: () => Promise<void>;
}

const SUPABASE_SQL_SCRIPT = `-- SUPABASE SQL SCHEMA: TradeRank & Intizom Qalqoni
CREATE TABLE IF NOT EXISTS public.sdelkalar (
    id TEXT PRIMARY KEY,
    date DATE NOT NULL,
    time TEXT DEFAULT '12:00',
    instrument TEXT NOT NULL,
    direction TEXT NOT NULL CHECK (direction IN ('Long', 'Short')),
    quantity NUMERIC DEFAULT 1,
    entry_price NUMERIC NOT NULL,
    stop_loss NUMERIC NOT NULL,
    exit_price NUMERIC NOT NULL,
    gross_pnl NUMERIC DEFAULT 0,
    commission NUMERIC DEFAULT 0,
    net_pnl NUMERIC DEFAULT 0,
    duration TEXT DEFAULT '0m',
    checklist_score INTEGER DEFAULT 0,
    checklist_total INTEGER DEFAULT 5,
    discipline TEXT DEFAULT 'PARTIAL',
    session_sweep BOOLEAN DEFAULT false,
    mental_state TEXT DEFAULT 'Xotirjam',
    notes TEXT,
    chart_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sozlamalar (
    id TEXT PRIMARY KEY DEFAULT 'user_settings',
    initial_balance NUMERIC DEFAULT 50000,
    max_drawdown_limit NUMERIC DEFAULT 48000,
    max_daily_loss NUMERIC DEFAULT 300,
    max_daily_trades INTEGER DEFAULT 3,
    risk_per_trade NUMERIC DEFAULT 45,
    min_checklist_score INTEGER DEFAULT 4,
    require_session_sweep BOOLEAN DEFAULT true,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.sdelkalar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sozlamalar ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Barchaga sdelkalarni o‘qish va yozish ruxsati" ON public.sdelkalar FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Barchaga sozlamalarni o‘qish va yozish ruxsati" ON public.sozlamalar FOR ALL USING (true) WITH CHECK (true);
`;

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  checklistItems,
  onSaveSettings,
  onSaveChecklistItems,
  onResetDemo,
  canManageSupabase = false,
  pendingSyncCount = 0,
  onExportBackup,
  onRestoreBackup,
  onSyncNow,
}) => {
  const { tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<'risk' | 'checklist' | 'supabase'>('risk');
  const effectiveTab = !canManageSupabase && activeTab === 'supabase' ? 'risk' : activeTab;
  const [formSettings, setFormSettings] = useState<UserSettings>({ ...settings });
  const [strategies, setStrategies] = useState<StrategyProfile[]>(() =>
    resolveStrategies(settings, checklistItems).strategies
  );
  const [editingStrategyId, setEditingStrategyId] = useState<string>(() =>
    resolveStrategies(settings, checklistItems).activeStrategy.id
  );
  const [activeStrategyId, setActiveStrategyId] = useState<string>(() =>
    resolveStrategies(settings, checklistItems).activeStrategy.id
  );
  const [showNewStrategyForm, setShowNewStrategyForm] = useState(false);
  const [newStrategyName, setNewStrategyName] = useState('');
  const [newStrategyType, setNewStrategyType] = useState<'ict' | 'classic' | 'custom'>('custom');

  const [copiedSql, setCopiedSql] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [isSyncingNow, setIsSyncingNow] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);
  const [newChecklistTitle, setNewChecklistTitle] = useState('');
  const [newChecklistDesc, setNewChecklistDesc] = useState('');
  const [newChecklistMandatory, setNewChecklistMandatory] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const resolved = resolveStrategies(settings, checklistItems);
      setFormSettings({
        ...settings,
        strategy_type: resolved.activeStrategy.type,
        strategy_name: resolved.activeStrategy.name,
        active_strategy_id: resolved.activeStrategy.id,
        strategies: resolved.strategies,
      });
      setStrategies(resolved.strategies);
      setActiveStrategyId(resolved.activeStrategy.id);
      setEditingStrategyId(resolved.activeStrategy.id);
      setShowNewStrategyForm(false);
      setNewStrategyName('');
      setEditingItemId(null);
      setBackupMessage(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, settings, checklistItems]);

  if (!isOpen) return null;

  const currentStrategy =
    strategies.find((s) => s.id === editingStrategyId) || strategies[0];
  const items = currentStrategy?.items || [];

  const updateCurrentStrategy = (updater: (strat: StrategyProfile) => StrategyProfile) => {
    setStrategies((prev) =>
      prev.map((s) => (s.id === currentStrategy.id ? updater(s) : s))
    );
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCRIPT);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const handleTestSupabase = async () => {
    setIsTesting(true);
    setTestResult(null);
    const res = await testSupabaseConnection(formSettings.supabase_url, formSettings.supabase_anon_key);
    setTestResult(res);
    setIsTesting(false);
  };

  const handleSelectStrategyTemplate = (type: 'ict' | 'classic' | 'custom') => {
    if (!currentStrategy) return;
    if (type === 'ict') {
      const shouldReplace =
        items.length === 0 ||
        window.confirm(
          tr(
            'ICT Smart Money standart shartlarini yuklaymi? (Hozirgi shartlar o‘rniga ICT shartlari qo‘yiladi)',
            'Загрузить стандартные правила ICT Smart Money? (Текущие пункты будут заменены)',
            'Load standard ICT Smart Money rules? (Replaces current rules in this strategy)'
          )
        );
      updateCurrentStrategy((s) => ({
        ...s,
        type: 'ict',
        name:
          !s.name || s.name === 'Classic Texnik Tahlil' || s.name === 'Mening Maxsus Strategiyam'
            ? 'ICT Smart Money'
            : s.name,
        min_checklist_score: 4,
        items: shouldReplace ? DEFAULT_CHECKLIST_ITEMS.map((it) => ({ ...it })) : s.items,
      }));
    } else if (type === 'classic') {
      const shouldReplace =
        items.length === 0 ||
        window.confirm(
          tr(
            'Classic Texnik Tahlil (Trend, S/R, Breakout/Retest, Volume, 1:2 R:R) shartlarini yuklaymi?',
            'Загрузить шаблон Классического теханализа (Тренд, S/R, Пробой/Ретест, Объём, R:R 1:2)?',
            'Load Classic Technical Analysis rules (Trend, S/R, Breakout/Retest, Volume, 1:2 R:R)?'
          )
        );
      updateCurrentStrategy((s) => ({
        ...s,
        type: 'classic',
        name:
          !s.name || s.name === 'ICT Smart Money' || s.name === 'Mening Maxsus Strategiyam'
            ? 'Classic Texnik Tahlil'
            : s.name,
        min_checklist_score: 4,
        items: shouldReplace ? CLASSIC_CHECKLIST_ITEMS.map((it) => ({ ...it })) : s.items,
      }));
    } else {
      updateCurrentStrategy((s) => ({
        ...s,
        type: 'custom',
        name:
          s.name && s.name !== 'ICT Smart Money' && s.name !== 'Classic Texnik Tahlil'
            ? s.name
            : tr('Mening Maxsus Strategiyam', 'Моя личная стратегия', 'My Custom Strategy'),
      }));
    }
  };

  const handleCreateNewStrategy = () => {
    const trimmed = newStrategyName.trim();
    const defaultName =
      trimmed ||
      (newStrategyType === 'ict'
        ? `ICT Strategiya #${strategies.length + 1}`
        : newStrategyType === 'classic'
        ? `Classic Strategiya #${strategies.length + 1}`
        : `${tr('Strategiya', 'Стратегия', 'Strategy')} #${strategies.length + 1}`);

    const starterItems: ChecklistItem[] =
      newStrategyType === 'ict'
        ? DEFAULT_CHECKLIST_ITEMS.map((it) => ({ ...it, id: `${it.id}-${Date.now()}` }))
        : newStrategyType === 'classic'
        ? CLASSIC_CHECKLIST_ITEMS.map((it) => ({ ...it, id: `${it.id}-${Date.now()}` }))
        : [
            {
              id: `custom-rule-${Date.now()}-1`,
              title: tr('1. Asosiy Kirish Sharti (Trend / Zona)', '1. Основное условие входа', '1. Primary Setup Condition'),
              description: tr('Strategiyangiz bo‘yicha asosiy signal tasdiqlandimi?', 'Подтверждён ли главный сигнал вашей стратегии?', 'Is your primary strategy signal confirmed?'),
              is_mandatory: true,
              enabled: true,
            },
            {
              id: `custom-rule-${Date.now()}-2`,
              title: tr('2. Tasdiq va Risk Nazorati (SL & R:R)', '2. Подтверждение и риск (SL и R:R)', '2. Confirmation & Risk Rules'),
              description: tr('Stop Loss va foyda/risk nisbati belgilandimi?', 'Установлены ли Stop Loss и соотношение R:R?', 'Are Stop Loss and R:R target clearly set?'),
              is_mandatory: false,
              enabled: true,
            },
          ];

    const newStrat: StrategyProfile = {
      id: `strat-${Date.now()}`,
      name: defaultName,
      type: newStrategyType,
      min_checklist_score: Math.min(4, starterItems.length),
      items: starterItems,
    };

    setStrategies((prev) => [...prev, newStrat]);
    setEditingStrategyId(newStrat.id);
    setActiveStrategyId(newStrat.id);
    setShowNewStrategyForm(false);
    setNewStrategyName('');
  };

  const handleDeleteStrategy = (id: string) => {
    if (strategies.length <= 1) {
      alert(tr('Kamida 1 ta strategiya qolishi shart!', 'Должна остаться хотя бы 1 стратегия!', 'At least 1 strategy must remain!'));
      return;
    }
    const target = strategies.find((s) => s.id === id);
    if (
      !window.confirm(
        tr(
          `"${target?.name || 'Strategiya'}" ni o‘chirmoqchimisiz?`,
          `Удалить стратегию "${target?.name || 'Стратегия'}"?`,
          `Delete strategy "${target?.name || 'Strategy'}"?`
        )
      )
    ) {
      return;
    }
    const remaining = strategies.filter((s) => s.id !== id);
    setStrategies(remaining);
    if (editingStrategyId === id) {
      setEditingStrategyId(remaining[0].id);
    }
    if (activeStrategyId === id) {
      setActiveStrategyId(remaining[0].id);
    }
  };

  const handleAddChecklistItem = () => {
    if (!newChecklistTitle.trim()) return;
    const newItem: ChecklistItem = {
      id: `custom-${Date.now()}`,
      title: newChecklistTitle.trim(),
      description: newChecklistDesc.trim() || tr('Foydalanuvchi strategiya sharti', 'Условие стратегии пользователя', 'Custom strategy rule'),
      is_mandatory: newChecklistMandatory,
      enabled: true,
    };
    updateCurrentStrategy((s) => ({ ...s, items: [...s.items, newItem] }));
    setNewChecklistTitle('');
    setNewChecklistDesc('');
    setNewChecklistMandatory(false);
  };

  const handleToggleItemEnabled = (id: string) => {
    updateCurrentStrategy((s) => ({
      ...s,
      items: s.items.map((it) => (it.id === id ? { ...it, enabled: !it.enabled } : it)),
    }));
  };

  const handleToggleItemMandatory = (id: string) => {
    updateCurrentStrategy((s) => ({
      ...s,
      items: s.items.map((it) => (it.id === id ? { ...it, is_mandatory: !it.is_mandatory } : it)),
    }));
  };

  const handleUpdateItemField = (id: string, field: 'title' | 'description', value: string) => {
    updateCurrentStrategy((s) => ({
      ...s,
      items: s.items.map((it) => (it.id === id ? { ...it, [field]: value } : it)),
    }));
  };

  const handleDeleteItem = (id: string) => {
    if (items.length <= 1) {
      alert(tr('Strategiyada kamida 1 ta shart bo‘lishi kerak!', 'В стратегии должно быть минимум 1 правило!', 'A strategy must have at least 1 rule!'));
      return;
    }
    updateCurrentStrategy((s) => ({
      ...s,
      items: s.items.filter((it) => it.id !== id),
    }));
  };

  const handleSave = () => {
    let finalStrategies = strategies;
    if (newChecklistTitle.trim()) {
      const pendingItem: ChecklistItem = {
        id: `custom-${Date.now()}`,
        title: newChecklistTitle.trim(),
        description: newChecklistDesc.trim() || tr('Foydalanuvchi strategiya sharti', 'Условие стратегии пользователя', 'Custom strategy rule'),
        is_mandatory: newChecklistMandatory,
        enabled: true,
      };
      finalStrategies = strategies.map((s) =>
        s.id === currentStrategy.id ? { ...s, items: [...s.items, pendingItem] } : s
      );
      setStrategies(finalStrategies);
      setNewChecklistTitle('');
      setNewChecklistDesc('');
      setNewChecklistMandatory(false);
    }

    const activeStrat =
      finalStrategies.find((s) => s.id === activeStrategyId) || finalStrategies[0];
    const activeEnabledCount = Math.max(1, activeStrat.items.filter((it) => it.enabled).length);
    const clampedMinScore = Math.min(activeStrat.min_checklist_score || formSettings.min_checklist_score, activeEnabledCount);

    const nextSettings: UserSettings = {
      ...formSettings,
      strategy_type: activeStrat.type,
      strategy_name: activeStrat.name,
      min_checklist_score: clampedMinScore,
      active_strategy_id: activeStrat.id,
      strategies: finalStrategies,
    };

    onSaveSettings(nextSettings);
    onSaveChecklistItems(activeStrat.items);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8 z-10">
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
          <div>
            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              <span>{tr('Dastur va Hisob Sozlamalari', 'Настройки программы и счёта', 'App & Account Settings')}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {canManageSupabase
                ? tr('Risk parametrlari, Strategiyalar va Supabase ulanishi', 'Параметры риска, стратегии и Supabase', 'Risk limits, strategies & Supabase sync')
                : tr('Risk parametrlari va Pre-Trade strategiyalar', 'Параметры риска и стратегии', 'Risk parameters & pre-trade strategies')}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab selection */}
        <div className="flex border-b border-slate-800 bg-slate-950 px-6 pt-2">
          <button
            onClick={() => setActiveTab('risk')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'risk'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>{tr('Balans & Risk', 'Баланс и риск', 'Balance & Risk')}</span>
          </button>

          <button
            onClick={() => setActiveTab('checklist')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'checklist'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            <span>
              {tr('Strategiyalar & Shartlar', 'Стратегии и правила', 'Strategies & Rules')} ({strategies.length})
            </span>
          </button>

          {canManageSupabase && (
            <button
              onClick={() => setActiveTab('supabase')}
              className={`py-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                effectiveTab === 'supabase'
                  ? 'border-emerald-500 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Database className="w-4 h-4" />
              <span>{tr('Supabase Ulanishi', 'Подключение Supabase', 'Supabase Sync')}</span>
            </button>
          )}
        </div>

        {/* Tab Content */}
        <div className="p-6 max-h-[65vh] overflow-y-auto space-y-6">
          
          {/* TAB 1: Balans va Risk */}
          {effectiveTab === 'risk' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5 font-medium">
                    {tr('Boshlang‘ich Balans ($)', 'Начальный баланс ($)', 'Initial Balance ($)')}
                  </label>
                  <input
                    type="number"
                    value={formSettings.initial_balance}
                    onChange={(e) => setFormSettings({ ...formSettings, initial_balance: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">{tr('Standart: $50,000 (prop/futures hisob)', 'Стандарт: $50,000', 'Default: $50,000')}</span>
                </div>

                <div>
                  <label className="text-xs text-rose-400 block mb-1.5 font-medium">
                    {tr('Maksimal Drawdown / Sliv Chegarasi ($)', 'Макс. просадка / Лимит ($)', 'Max Drawdown Limit ($)')}
                  </label>
                  <input
                    type="number"
                    value={formSettings.max_drawdown_limit}
                    onChange={(e) => setFormSettings({ ...formSettings, max_drawdown_limit: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-rose-300 focus:outline-none focus:border-rose-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">{tr('Ushbu narxdan pastga tushsa qat’iy qizil ogohlantirish beriladi', 'При падении ниже этого уровня срабатывает тревога', 'Triggers red warning when balance drops below this')}</span>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5 font-medium">
                    {tr('Kunlik Maksimal Zarar Limiti ($)', 'Дневной лимит убытка ($)', 'Daily Max Loss Limit ($)')}
                  </label>
                  <input
                    type="number"
                    value={formSettings.max_daily_loss}
                    onChange={(e) => setFormSettings({ ...formSettings, max_daily_loss: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">{tr('Kunlik zararga yetganda qalqon savdoni bloklaydi', 'Щит блокирует торговлю при достижении лимита', 'Daily shield locks trading if hit')}</span>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5 font-medium">
                    {tr('Kunlik Maksimal Sdelkalar Soni', 'Макс. сделок в день', 'Max Daily Trades')}
                  </label>
                  <input
                    type="number"
                    value={formSettings.max_daily_trades}
                    onChange={(e) => setFormSettings({ ...formSettings, max_daily_trades: parseInt(e.target.value) || 1 })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">{tr('Overtradingdan saqlovchi limit (masalan: 3 ta)', 'Лимит от овертрейдинга (напр., 3)', 'Overtrading protection limit')}</span>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5 font-medium">
                    {tr('1 ta Sdelkadagi O‘rtacha Risk ($)', 'Риск на 1 сделку ($)', 'Risk Per Trade ($)')}
                  </label>
                  <input
                    type="number"
                    value={formSettings.risk_per_trade}
                    onChange={(e) => setFormSettings({ ...formSettings, risk_per_trade: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">{tr('1 mikro kontrakt uchun ~$40-$45', 'Для 1 микро-контракта ~$40-$45', '~$40-$45 per 1 micro contract')}</span>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5 font-medium">
                    {tr('Yashil Ruxsat Uchun Minimal Ball', 'Мин. баллов для допуска', 'Min Rules Score for Green Light')}
                  </label>
                  <select
                    value={Math.min(currentStrategy?.min_checklist_score || formSettings.min_checklist_score, Math.max(1, items.filter((it) => it.enabled).length))}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      setFormSettings({ ...formSettings, min_checklist_score: val });
                      updateCurrentStrategy((s) => ({ ...s, min_checklist_score: val }));
                    }}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    {Array.from(
                      { length: Math.max(1, items.filter((it) => it.enabled).length) },
                      (_, i) => items.filter((it) => it.enabled).length - i
                    ).map((val) => (
                      <option key={val} value={val}>
                        {val} {tr('ta shart', 'условий', 'rules')} {val === items.filter((it) => it.enabled).length ? '(100% A+ Setup)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Data Safety, Cloud Sync & Full JSON Backup */}
              {(onExportBackup || onSyncNow) && (
                <div className="p-4 rounded-2xl bg-slate-900/70 border border-emerald-500/25 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-bold text-white">
                        {tr('Ma’lumotlar Xavfsizligi & Zaxira Nusxa (Backup)', 'Безопасность данных и резервная копия', 'Data Security & Cloud Backup')}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-semibold ${
                        pendingSyncCount > 0
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      }`}
                    >
                      {pendingSyncCount > 0
                        ? `${pendingSyncCount} ${tr('ta bulutga kutilmoqda', 'в очереди облака', 'pending cloud sync')}`
                        : tr('✓ Bulut bilan 100% saqlangan', '✓ Синхронизировано с облаком', '✓ 100% Cloud Synced')}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {tr(
                      'Barcha sdelkalar, hisoblar va strategiya shartlari ikki tomonlama lokal zaxira va Supabase bulutida saqlanadi. Xohlagan vaqtda to‘liq .json zaxira nusxasini yuklab olishingiz yoki qayta tiklashingiz mumkin.',
                      'Все сделки, счета и стратегии защищены локально и в облаке Supabase. В любой момент можно скачать полную резервную копию .json.',
                      'All trades, accounts, and strategies are protected locally and in Supabase cloud. Export or restore a full .json backup anytime.'
                    )}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    {onSyncNow && (
                      <button
                        type="button"
                        disabled={isSyncingNow}
                        onClick={async () => {
                          setIsSyncingNow(true);
                          setBackupMessage(null);
                          try {
                            await onSyncNow();
                            setBackupMessage({ ok: true, text: tr('Bulut bilan sinxronizatsiya bajarildi!', 'Синхронизация выполнена!', 'Synced with cloud!') });
                          } catch {
                            setBackupMessage({ ok: false, text: tr('Sinxronlashda xatolik yuz berdi.', 'Ошибка синхронизации.', 'Sync failed.') });
                          } finally {
                            setIsSyncingNow(false);
                          }
                        }}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isSyncingNow ? 'animate-spin' : ''}`} />
                        <span>{isSyncingNow ? tr('Sinxronlanmoqda...', 'Синхронизация...', 'Syncing...') : tr('Bulutga Sinxronlash', 'Синхронизировать', 'Sync Now')}</span>
                      </button>
                    )}

                    {onExportBackup && (
                      <button
                        type="button"
                        onClick={onExportBackup}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-semibold transition cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{tr('To‘liq Zaxira (.json)', 'Полный бэкап (.json)', 'Full Backup (.json)')}</span>
                      </button>
                    )}

                    {onRestoreBackup && (
                      <>
                        <input
                          ref={backupFileInputRef}
                          type="file"
                          accept=".json,application/json"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              const text = await file.text();
                              const parsed = JSON.parse(text) as WorkspaceBackupPayload;
                              if (!parsed || (!Array.isArray(parsed.trades) && !Array.isArray(parsed.accounts))) {
                                setBackupMessage({ ok: false, text: tr('Noto‘g‘ri zaxira fayl formati!', 'Неверный формат файла!', 'Invalid backup format!') });
                                return;
                              }
                              await onRestoreBackup(parsed);
                              setBackupMessage({ ok: true, text: tr('Zaxira nusxadagi barcha ma’lumotlar tiklandi!', 'Данные из резервной копии восстановлены!', 'Backup restored successfully!') });
                            } catch {
                              setBackupMessage({ ok: false, text: tr('Faylni o‘qishda xatolik yuz berdi.', 'Ошибка чтения файла.', 'Failed to read file.') });
                            } finally {
                              e.target.value = '';
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => backupFileInputRef.current?.click()}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 text-amber-400" />
                          <span>{tr('Zaxiradan Tiklash', 'Восстановить', 'Restore Backup')}</span>
                        </button>
                      </>
                    )}
                  </div>

                  {backupMessage && (
                    <p className={`text-[11px] font-medium ${backupMessage.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {backupMessage.text}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Multi-Strategy Playbooks & Checklist Rules */}
          {effectiveTab === 'checklist' && (
            <div className="space-y-4">
              {/* 0. Saved Strategies Switcher + Add 2nd/3rd Strategy */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/25 via-slate-900/90 to-cyan-950/20 border border-emerald-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                      {tr('Mening Strategiyalarim (2+ Playbook)', 'Мои стратегии (2+ плейбука)', 'My Strategies (2+ Playbooks)')}
                    </span>
                    <p className="text-[11px] text-slate-400">
                      {tr(
                        'Istalgancha strategiya qo‘shing va birini faol qilib tanlang',
                        'Добавляйте несколько стратегий и переключайтесь между ними в 1 клик',
                        'Add 2 or more strategies and switch between them anytime'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNewStrategyForm((prev) => !prev)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>{tr('+ Yangi Strategiya Qo‘shish', '+ Добавить стратегию', '+ Add New Strategy')}</span>
                  </button>
                </div>

                {/* Strategy Selector Pills */}
                <div className="flex flex-wrap gap-2">
                  {strategies.map((strat) => {
                    const isEditingThis = strat.id === currentStrategy?.id;
                    const isActiveThis = strat.id === activeStrategyId;
                    return (
                      <div
                        key={strat.id}
                        className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs transition ${
                          isEditingThis
                            ? 'bg-emerald-500/15 border-emerald-400 text-white shadow-sm'
                            : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStrategyId(strat.id);
                            setActiveStrategyId(strat.id);
                            setEditingItemId(null);
                          }}
                          className="flex items-center gap-1.5 text-left cursor-pointer"
                        >
                          <span>{strat.type === 'ict' ? '⚡' : strat.type === 'classic' ? '📊' : '✨'}</span>
                          <span className="font-bold">{strat.name}</span>
                          <span className="text-[10px] font-mono text-slate-400">({strat.items.length})</span>
                          {isActiveThis && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono font-bold uppercase">
                              {tr('Faol', 'Активна', 'Active')}
                            </span>
                          )}
                        </button>
                        {strategies.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteStrategy(strat.id)}
                            className="ml-1 p-0.5 rounded text-slate-500 hover:text-rose-400 cursor-pointer"
                            title={tr('Strategiyani o‘chirish', 'Удалить стратегию', 'Delete strategy')}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Inline New Strategy Creator */}
                {showNewStrategyForm && (
                  <div className="p-3.5 rounded-xl bg-slate-950/90 border border-cyan-500/35 space-y-3">
                    <span className="text-xs font-bold text-cyan-300 block">
                      {tr('2-chi / Yangi Strategiya Yaratish', 'Создать новую стратегию', 'Create New Strategy')}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={newStrategyName}
                        onChange={(e) => setNewStrategyName(e.target.value)}
                        placeholder={tr('Masalan: Silver Bullet, ORB 15m, Scalping...', 'Напр.: Silver Bullet, ORB 15m, Скальпинг...', 'e.g., Silver Bullet, ORB 15m, Swing...')}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                      />
                      <select
                        value={newStrategyType}
                        onChange={(e) => setNewStrategyType(e.target.value as 'ict' | 'classic' | 'custom')}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                      >
                        <option value="custom">{tr('✨ Maxsus / Bo‘sh shablon (o‘zim yozaman)', '✨ Своя стратегия (пустой шаблон)', '✨ Custom / Blank rules')}</option>
                        <option value="classic">{tr('📊 Classic Texnik Tahlil andozasi', '📊 Шаблон Классического теханализа', '📊 Classic Technical Analysis preset')}</option>
                        <option value="ict">{tr('⚡ ICT Smart Money andozasi', '⚡ Шаблон ICT Smart Money', '⚡ ICT Smart Money preset')}</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowNewStrategyForm(false)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300 hover:bg-slate-700 cursor-pointer"
                      >
                        {tr('Bekor', 'Отмена', 'Cancel')}
                      </button>
                      <button
                        type="button"
                        onClick={handleCreateNewStrategy}
                        className="px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer"
                      >
                        {tr('Yaratish va Tanlash', 'Создать и выбрать', 'Create & Select')}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Strategy Type Presets (ICT / Classic / Custom) for Selected Strategy */}
              <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    {tr('1. Tanlangan Strategiya Turini Sozlang', '1. Настройте выбранную стратегию', '1. Configure Selected Strategy')}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    {currentStrategy?.type === 'classic'
                      ? 'Classic'
                      : currentStrategy?.type === 'custom'
                      ? tr('Maxsus', 'Своя', 'Custom')
                      : 'ICT'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectStrategyTemplate('ict')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      (currentStrategy?.type || 'ict') === 'ict'
                        ? 'bg-emerald-950/40 border-emerald-500/60 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                      <Zap className="w-3.5 h-3.5" />
                      <span>ICT Smart Money</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      {tr('Sweep, FVG/OB, MSS/iFVG shablonini yuklash', 'Загрузить шаблон Sweep, FVG/OB, MSS/iFVG', 'Load Sweep, FVG/OB, MSS/iFVG preset')}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectStrategyTemplate('classic')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      currentStrategy?.type === 'classic'
                        ? 'bg-cyan-950/40 border-cyan-500/60 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400">
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>{tr('Classic Tahlil', 'Классический ТА', 'Classic TA')}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Trend, S/R, Breakout/Retest, Volume & R:R
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectStrategyTemplate('custom')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      currentStrategy?.type === 'custom'
                        ? 'bg-amber-950/40 border-amber-500/60 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{tr('Maxsus Strategiya', 'Своя стратегия', 'Custom Strategy')}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      {tr('O‘zingizning shaxsiy shartlaringizni yozing', 'Напишите свои правила входа', 'Write your own custom rules')}
                    </p>
                  </button>
                </div>

                <div>
                  <label className="text-[11px] text-slate-400 block mb-1 font-medium">
                    {tr('Strategiya Nomi:', 'Название стратегии:', 'Strategy Name:')}
                  </label>
                  <input
                    type="text"
                    value={currentStrategy?.name || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateCurrentStrategy((s) => ({ ...s, name: val }));
                    }}
                    placeholder={tr('Masalan: Mening Classic Breakout Strategiyam', 'Напр.: Пробой уровня 15м', 'e.g., My Classic Breakout Strategy')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <p className="text-xs text-slate-400">
                {tr(
                  `2. "${currentStrategy?.name}" shartlarini tahrirlang, majburiy/ixtiyoriy belgilang yoki yangi qoida qo‘shing:`,
                  `2. Редактируйте условия для "${currentStrategy?.name}" или добавьте новое правило:`,
                  `2. Edit rules for "${currentStrategy?.name}", toggle required/optional, or add new rules:`
                )}
              </p>

              <div className="space-y-2">
                {items.map((it) => {
                  const isEditing = editingItemId === it.id;
                  return (
                    <div key={it.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          {isEditing ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={it.title}
                                onChange={(e) => handleUpdateItemField(it.id, 'title', e.target.value)}
                                className="w-full bg-slate-950 border border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                              />
                              <input
                                type="text"
                                value={it.description}
                                onChange={(e) => handleUpdateItemField(it.id, 'description', e.target.value)}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-300 focus:outline-none"
                              />
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-white">{it.title}</span>
                                <button
                                  type="button"
                                  onClick={() => handleToggleItemMandatory(it.id)}
                                  title={tr('Majburiy / Ixtiyoriy holatini almashtirish', 'Переключить обязательность', 'Toggle required / optional')}
                                  className={`text-[10px] px-2 py-0.5 rounded border cursor-pointer transition ${
                                    it.is_mandatory
                                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                                  }`}
                                >
                                  {it.is_mandatory ? tr('Majburiy', 'Обязательно', 'Required') : tr('Ixtiyoriy', 'Опционально', 'Optional')}
                                </button>
                              </div>
                              <p className="text-[11px] text-slate-400 mt-0.5">{it.description}</p>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingItemId(isEditing ? null : it.id)}
                            className={`p-1.5 rounded-lg border text-xs transition cursor-pointer ${
                              isEditing
                                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                            }`}
                            title={isEditing ? tr('Tayyor', 'Готово', 'Done') : tr('Shartni tahrirlash', 'Редактировать', 'Edit rule')}
                          >
                            {isEditing ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleItemEnabled(it.id)}
                            className={`text-xs px-2.5 py-1 rounded-lg border font-medium cursor-pointer ${
                              it.enabled
                                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                                : 'bg-slate-800 border-slate-700 text-slate-500'
                            }`}
                          >
                            {it.enabled ? tr('Faol', 'Вкл', 'Active') : tr('O‘chirilgan', 'Выкл', 'Disabled')}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteItem(it.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 cursor-pointer"
                            title={tr('Shartni o‘chirish', 'Удалить правило', 'Delete rule')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Custom Item */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-3">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{tr('Yangi Strategiya Sharti Qo‘shish', 'Добавить условие стратегии', 'Add New Strategy Rule')}</span>
                </span>
                <input
                  type="text"
                  placeholder={tr('Shart nomi (masalan: EMA 50 ustida retest bo‘ldimi?)', 'Название правила (напр.: Ретест EMA 50?)', 'Rule title (e.g., Price above VWAP?)')}
                  value={newChecklistTitle}
                  onChange={(e) => setNewChecklistTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  placeholder={tr('Qisqacha tavsifi (qachon bajarilgan hisoblanadi)', 'Краткое описание', 'Short description')}
                  value={newChecklistDesc}
                  onChange={(e) => setNewChecklistDesc(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={newChecklistMandatory}
                      onChange={(e) => setNewChecklistMandatory(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-emerald-500"
                    />
                    <span>{tr('Majburiy shart (bajarilmasa kirish taqiqlanadi)', 'Обязательное условие (без него вход запрещён)', 'Mandatory rule (blocks entry if unchecked)')}</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleAddChecklistItem}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition-colors cursor-pointer"
                  >
                    {tr('Shartni Ro‘yxatga Qo‘shish', 'Добавить правило', 'Add Rule')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Supabase Ulanishi (Owner only) */}
          {canManageSupabase && effectiveTab === 'supabase' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 text-xs text-emerald-300 space-y-1">
                <strong>Supabase Bulut Bazasi:</strong>
                <p className="text-slate-300">
                  Ma’lumotlaringiz xavfsiz PostgreSQL bazasida saqlanishi uchun Supabase loyihangiz ma’lumotlarini kiriting.
                </p>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Supabase Project URL (VITE_SUPABASE_URL)
                </label>
                <input
                  type="url"
                  placeholder="https://xyzcompany.supabase.co"
                  value={formSettings.supabase_url}
                  onChange={(e) => setFormSettings({ ...formSettings, supabase_url: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  Supabase Anon Key (VITE_SUPABASE_ANON_KEY)
                </label>
                <input
                  type="password"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                  value={formSettings.supabase_anon_key}
                  onChange={(e) => setFormSettings({ ...formSettings, supabase_anon_key: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleTestSupabase}
                  disabled={isTesting}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white transition-colors"
                >
                  {isTesting ? 'Tekshirilmoqda...' : 'Ulanishni Sinab Ko‘rish'}
                </button>

                {testResult && (
                  <span className={`text-xs font-medium ${testResult.success ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {testResult.message}
                  </span>
                )}
              </div>

              {/* SQL Schema Preview & Copy */}
              <div className="mt-4 pt-4 border-t border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-300">
                    Supabase SQL Skripti (Jadvallarni yaratish uchun)
                  </span>
                  <button
                    onClick={handleCopySql}
                    className="flex items-center gap-1 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-mono transition-colors"
                  >
                    {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSql ? 'Nusxalandi!' : 'Kodni Nusxalash'}</span>
                  </button>
                </div>

                <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-400 overflow-x-auto max-h-40">
                  {SUPABASE_SQL_SCRIPT}
                </pre>
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Ushbu kodni Supabase &gt; SQL Editor bo‘limiga tashlab "Run" tugmasini bosing.
                </span>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-800 bg-slate-900/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {canManageSupabase ? (
            <button
              onClick={() => {
                if (
                  window.confirm('Diqqat! Barcha lokal ma’lumotlarni standart demo holatiga qaytarmoqchimisiz? (Avval avtomatik zaxira olinadi)') &&
                  window.confirm('Tasdiqlang: lokal kesh demo ma’lumotlarga almashtirilsinmi?')
                ) {
                  onResetDemo();
                  onClose();
                }
              }}
              className="flex items-center gap-1.5 text-xs text-rose-400 hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Demo Ma’lumotlarni Qaytarish</span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-500">{tr('Shaxsiy risk va checklist sozlamalari', 'Личные настройки риска и чек-листа', 'Personal risk & checklist settings')}</span>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
            >
              {tr('Bekor Qilish', 'Отмена', 'Cancel')}
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-lg shadow-emerald-950/40"
            >
              <Save className="w-4 h-4" />
              <span>{tr('Saqlash', 'Сохранить', 'Save')}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
