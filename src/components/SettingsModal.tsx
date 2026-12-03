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
import { ChecklistItem, UserSettings } from '../types/journal';
import { testSupabaseConnection } from '../services/supabase';
import { WorkspaceBackupPayload } from '../services/storage';
import { DEFAULT_CHECKLIST_ITEMS, CLASSIC_CHECKLIST_ITEMS } from '../constants/initialData';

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
  const [activeTab, setActiveTab] = useState<'risk' | 'checklist' | 'supabase'>('risk');
  const effectiveTab = !canManageSupabase && activeTab === 'supabase' ? 'risk' : activeTab;
  const [formSettings, setFormSettings] = useState<UserSettings>({ ...settings });
  const [items, setItems] = useState<ChecklistItem[]>([...checklistItems]);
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
      setFormSettings({
        ...settings,
        strategy_type: settings.strategy_type || 'ict',
        strategy_name: settings.strategy_name || 'ICT Smart Money',
      });
      setItems([...checklistItems]);
      setEditingItemId(null);
      setBackupMessage(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, settings, checklistItems]);

  if (!isOpen) return null;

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
    if (type === 'ict') {
      setFormSettings((prev) => ({
        ...prev,
        strategy_type: 'ict',
        strategy_name: 'ICT Smart Money',
        min_checklist_score: 4,
      }));
      if (items.length === 0 || window.confirm('ICT Smart Money standart shartlarini yuklaymi? (Hozirgi shartlar o‘rniga ICT shartlari qo‘yiladi)')) {
        setItems(DEFAULT_CHECKLIST_ITEMS.map((it) => ({ ...it })));
      }
    } else if (type === 'classic') {
      setFormSettings((prev) => ({
        ...prev,
        strategy_type: 'classic',
        strategy_name: 'Classic Texnik Tahlil',
        min_checklist_score: 4,
      }));
      if (items.length === 0 || window.confirm('Classic Texnik Tahlil (Trend, S/R, Breakout/Retest, Volume, 1:2 R:R) shartlarini yuklaymi?')) {
        setItems(CLASSIC_CHECKLIST_ITEMS.map((it) => ({ ...it })));
      }
    } else {
      setFormSettings((prev) => ({
        ...prev,
        strategy_type: 'custom',
        strategy_name: prev.strategy_name && prev.strategy_name !== 'ICT Smart Money' && prev.strategy_name !== 'Classic Texnik Tahlil'
          ? prev.strategy_name
          : 'Mening Maxsus Strategiyam',
      }));
    }
  };

  const handleAddChecklistItem = () => {
    if (!newChecklistTitle.trim()) return;
    const newItem: ChecklistItem = {
      id: `custom-${Date.now()}`,
      title: newChecklistTitle.trim(),
      description: newChecklistDesc.trim() || 'Foydalanuvchi strategiya sharti',
      is_mandatory: newChecklistMandatory,
      enabled: true,
    };
    setItems([...items, newItem]);
    setNewChecklistTitle('');
    setNewChecklistDesc('');
    setNewChecklistMandatory(false);
  };

  const handleToggleItemEnabled = (id: string) => {
    setItems(items.map((it) => (it.id === id ? { ...it, enabled: !it.enabled } : it)));
  };

  const handleToggleItemMandatory = (id: string) => {
    setItems(items.map((it) => (it.id === id ? { ...it, is_mandatory: !it.is_mandatory } : it)));
  };

  const handleUpdateItemField = (id: string, field: 'title' | 'description', value: string) => {
    setItems(items.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  };

  const handleDeleteItem = (id: string) => {
    if (items.length <= 1) {
      alert('Strategiyada kamida 1 ta shart bo‘lishi kerak!');
      return;
    }
    setItems(items.filter((it) => it.id !== id));
  };

  const handleSave = () => {
    let finalItems = items;
    if (newChecklistTitle.trim()) {
      finalItems = [
        ...items,
        {
          id: `custom-${Date.now()}`,
          title: newChecklistTitle.trim(),
          description: newChecklistDesc.trim() || 'Foydalanuvchi strategiya sharti',
          is_mandatory: newChecklistMandatory,
          enabled: true,
        },
      ];
      setItems(finalItems);
      setNewChecklistTitle('');
      setNewChecklistDesc('');
      setNewChecklistMandatory(false);
    }
    onSaveSettings(formSettings);
    onSaveChecklistItems(finalItems);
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
              <span>Dastur va Hisob Sozlamalari</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {canManageSupabase
                ? 'Risk parametrlari, Pre-Trade checklist va Supabase ulanishi'
                : 'Risk parametrlari va Pre-Trade checklist sozlamalari'}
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
            <span>Balans & Risk</span>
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
            <span>Strategiya & Shartlar</span>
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
              <span>Supabase Ulanishi</span>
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
                    Boshlang‘ich Balans ($)
                  </label>
                  <input
                    type="number"
                    value={formSettings.initial_balance}
                    onChange={(e) => setFormSettings({ ...formSettings, initial_balance: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">Standart: $50,000 (prop/futures hisob)</span>
                </div>

                <div>
                  <label className="text-xs text-rose-400 block mb-1.5 font-medium">
                    Maksimal Drawdown / Sliv Chegarasi ($)
                  </label>
                  <input
                    type="number"
                    value={formSettings.max_drawdown_limit}
                    onChange={(e) => setFormSettings({ ...formSettings, max_drawdown_limit: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-rose-300 focus:outline-none focus:border-rose-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">Ushbu narxdan pastga tushsa qat’iy qizil ogohlantirish beriladi</span>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5 font-medium">
                    Kunlik Maksimal Zarar Limiti ($)
                  </label>
                  <input
                    type="number"
                    value={formSettings.max_daily_loss}
                    onChange={(e) => setFormSettings({ ...formSettings, max_daily_loss: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">Kunlik zararga yetganda qalqon savdoni bloklaydi</span>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5 font-medium">
                    Kunlik Maksimal Sdelkalar Soni
                  </label>
                  <input
                    type="number"
                    value={formSettings.max_daily_trades}
                    onChange={(e) => setFormSettings({ ...formSettings, max_daily_trades: parseInt(e.target.value) || 1 })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">Overtradingdan saqlovchi limit (masalan: 3 ta)</span>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5 font-medium">
                    1 ta Sdelkadagi O‘rtacha Risk ($)
                  </label>
                  <input
                    type="number"
                    value={formSettings.risk_per_trade}
                    onChange={(e) => setFormSettings({ ...formSettings, risk_per_trade: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">1 mikro kontrakt uchun ~$40-$45</span>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5 font-medium">
                    Yashil Ruxsat Uchun Minimal Ball
                  </label>
                  <select
                    value={Math.min(formSettings.min_checklist_score, Math.max(1, items.filter((it) => it.enabled).length))}
                    onChange={(e) => setFormSettings({ ...formSettings, min_checklist_score: parseInt(e.target.value) || 1 })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    {Array.from(
                      { length: Math.max(1, items.filter((it) => it.enabled).length) },
                      (_, i) => items.filter((it) => it.enabled).length - i
                    ).map((val) => (
                      <option key={val} value={val}>
                        {val} ta shart {val === items.filter((it) => it.enabled).length ? '(100% A+ Setup)' : ''}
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
                        Ma’lumotlar Xavfsizligi & Zaxira Nusxa (Backup)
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
                        ? `${pendingSyncCount} ta bulutga kutilmoqda`
                        : '✓ Bulut bilan 100% saqlangan'}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Barcha sdelkalar, hisoblar va strategiya shartlari ikki tomonlama lokal zaxira va Supabase bulutida saqlanadi. Xohlagan vaqtda to‘liq `.json` zaxira nusxasini yuklab olishingiz yoki qayta tiklashingiz mumkin.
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
                            setBackupMessage({ ok: true, text: 'Bulut bilan sinxronizatsiya bajarildi!' });
                          } catch {
                            setBackupMessage({ ok: false, text: 'Sinxronlashda xatolik yuz berdi.' });
                          } finally {
                            setIsSyncingNow(false);
                          }
                        }}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isSyncingNow ? 'animate-spin' : ''}`} />
                        <span>{isSyncingNow ? 'Sinxronlanmoqda...' : 'Bulutga Sinxronlash'}</span>
                      </button>
                    )}

                    {onExportBackup && (
                      <button
                        type="button"
                        onClick={onExportBackup}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-semibold transition cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>To‘liq Zaxira (.json)</span>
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
                                setBackupMessage({ ok: false, text: 'Noto‘g‘ri zaxira fayl formati!' });
                                return;
                              }
                              await onRestoreBackup(parsed);
                              setBackupMessage({ ok: true, text: 'Zaxira nusxadagi barcha ma’lumotlar tiklandi!' });
                            } catch {
                              setBackupMessage({ ok: false, text: 'Faylni o‘qishda xatolik yuz berdi.' });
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
                          <span>Zaxiradan Tiklash</span>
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

          {/* TAB 2: Individual Strategiya & Shartlar */}
          {effectiveTab === 'checklist' && (
            <div className="space-y-4">
              {/* Strategy Type Presets (ICT / Classic / Custom) */}
              <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    1. Strategiya Turini Tanlang (Har bir foydalanuvchi uchun individual)
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    {formSettings.strategy_type === 'classic'
                      ? 'Classic'
                      : formSettings.strategy_type === 'custom'
                      ? 'Maxsus'
                      : 'ICT'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectStrategyTemplate('ict')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      (formSettings.strategy_type || 'ict') === 'ict'
                        ? 'bg-emerald-950/40 border-emerald-500/60 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                      <Zap className="w-3.5 h-3.5" />
                      <span>ICT Smart Money</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Sweep, FVG/OB, MSS/iFVG shablonini yuklash
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectStrategyTemplate('classic')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      formSettings.strategy_type === 'classic'
                        ? 'bg-cyan-950/40 border-cyan-500/60 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400">
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>Classic Tahlil</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Trend, S/R, Breakout/Retest, Volume & R:R
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectStrategyTemplate('custom')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      formSettings.strategy_type === 'custom'
                        ? 'bg-amber-950/40 border-amber-500/60 text-white'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Maxsus Strategiya</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      O‘zingizning shaxsiy shartlaringizni yozing
                    </p>
                  </button>
                </div>

                <div>
                  <label className="text-[11px] text-slate-400 block mb-1 font-medium">
                    Strategiya Nomi:
                  </label>
                  <input
                    type="text"
                    value={formSettings.strategy_name || ''}
                    onChange={(e) => setFormSettings({ ...formSettings, strategy_name: e.target.value })}
                    placeholder="Masalan: Mening Classic Breakout Strategiyam"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <p className="text-xs text-slate-400">
                2. Strategiyangiz shartlarini tahrirlang, majburiy/ixtiyoriy belgilang yoki yangi qoida qo‘shing:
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
                                  title="Majburiy / Ixtiyoriy holatini almashtirish"
                                  className={`text-[10px] px-2 py-0.5 rounded border cursor-pointer transition ${
                                    it.is_mandatory
                                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                                  }`}
                                >
                                  {it.is_mandatory ? 'Majburiy' : 'Ixtiyoriy'}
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
                            title={isEditing ? 'Tayyor' : 'Shartni tahrirlash'}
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
                            {it.enabled ? 'Faol' : 'O‘chirilgan'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteItem(it.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 cursor-pointer"
                            title="Shartni o‘chirish"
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
                  <span>Yangi Strategiya Sharti Qo‘shish</span>
                </span>
                <input
                  type="text"
                  placeholder="Shart nomi (masalan: EMA 50 ustida retest bo‘ldimi?)"
                  value={newChecklistTitle}
                  onChange={(e) => setNewChecklistTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  placeholder="Qisqacha tavsifi (qachon bajarilgan hisoblanadi)"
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
                    <span>Majburiy shart (bajarilmasa kirish taqiqlanadi)</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleAddChecklistItem}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition-colors cursor-pointer"
                  >
                    Shartni Ro‘yxatga Qo‘shish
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
            <span className="text-[11px] text-slate-500">Shaxsiy risk va checklist sozlamalari</span>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
            >
              Bekor Qilish
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-lg shadow-emerald-950/40"
            >
              <Save className="w-4 h-4" />
              <span>Saqlash</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
