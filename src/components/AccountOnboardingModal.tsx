import React, { useState } from 'react';
import {
  Zap,
  Globe,
  Sparkles,
  FlaskConical,
  ArrowRight,
  ArrowLeft,
  DollarSign,
  ShieldAlert,
  Wallet,
  Building2,
  LogOut,
  CheckCircle2,
} from 'lucide-react';
import { AppUser, PropAccount } from '../types/journal';
import { buildAccountIdForUser } from '../services/storage';
import { useLanguage } from '../contexts/LanguageContext';

interface AccountOnboardingModalProps {
  isOpen: boolean;
  currentUser: AppUser;
  onCreateAccount: (account: PropAccount) => void;
  onLogout?: () => void;
}

type OnboardingPreset = 'futures' | 'forex' | 'perps' | 'real' | 'backtest';

const PRESET_CONFIG: Record<
  OnboardingPreset,
  {
    title: string;
    subtitle: string;
    accountType: 'prop' | 'real' | 'backtest';
    marketType: 'futures' | 'forex' | 'perps' | 'backtest';
    drawdownType: 'trailing' | 'static';
    defaultName: string;
    defaultFirm: string;
    firms: string[];
    defaultBalance: number;
    defaultDrawdown: number;
    defaultDailyLoss: number;
    defaultContracts: number;
    quickBalances: number[];
    descNote: string;
  }
> = {
  futures: {
    title: 'Futures Prop Hisob',
    subtitle: 'Tradify, Apex, Topstep, MyFundedFutures — Trailing Drawdown bilan',
    accountType: 'prop',
    marketType: 'futures',
    drawdownType: 'trailing',
    defaultName: 'Tradify 50K',
    defaultFirm: 'Tradify',
    firms: ['Tradify', 'Apex', 'Topstep', 'MyFundedFutures', 'Take Profit Trader', 'Boshqa Futures Prop'],
    defaultBalance: 50000,
    defaultDrawdown: 2000,
    defaultDailyLoss: 1000,
    defaultContracts: 5,
    quickBalances: [25000, 50000, 100000, 150000],
    descNote: 'Futures prop hisobi (Trailing DD)',
  },
  forex: {
    title: 'FX (Forex) Prop Hisob',
    subtitle: 'FTMO, FundedNext, FundingPips — Statik Drawdown bilan',
    accountType: 'prop',
    marketType: 'forex',
    drawdownType: 'static',
    defaultName: 'FTMO 10K (FX)',
    defaultFirm: 'FTMO',
    firms: ['FTMO', 'FundedNext', 'FundingPips', 'The5ers', 'Alpha Capital', 'Boshqa FX Prop'],
    defaultBalance: 10000,
    defaultDrawdown: 1000,
    defaultDailyLoss: 500,
    defaultContracts: 10,
    quickBalances: [5000, 10000, 25000, 50000, 100000],
    descNote: 'Forex / FX prop hisobi (Statik Drawdown)',
  },
  perps: {
    title: 'Perps Prop Hisob',
    subtitle: 'Tradeify Perps, HyroTrader, Breakout, CFT — Crypto Perpetuals',
    accountType: 'prop',
    marketType: 'perps',
    drawdownType: 'static',
    defaultName: 'Tradeify Perps 10K',
    defaultFirm: 'Tradeify Perps',
    firms: ['Tradeify Perps', 'HyroTrader', 'Breakout', 'Crypto Fund Trader', 'MyCryptoFunding', 'BrightFunded', 'Boshqa Perps Prop'],
    defaultBalance: 10000,
    defaultDrawdown: 1000,
    defaultDailyLoss: 500,
    defaultContracts: 5,
    quickBalances: [5000, 10000, 25000, 50000, 100000],
    descNote: 'Crypto Perps prop hisobi (BTCUSDT, ETHUSDT, SOLUSDT)',
  },
  real: {
    title: 'Shaxsiy Real Hisob',
    subtitle: 'O‘z shaxsiy depozitingiz — istalgan balans bilan jonli savdo',
    accountType: 'real',
    marketType: 'futures',
    drawdownType: 'static',
    defaultName: 'Mening Real Hisobim',
    defaultFirm: 'Shaxsiy / Live Broker',
    firms: ['Shaxsiy / Live Broker', 'Tradovate Live', 'Interactive Brokers', 'Exness / IC Markets', 'Boshqa Broker'],
    defaultBalance: 1000,
    defaultDrawdown: 200,
    defaultDailyLoss: 100,
    defaultContracts: 2,
    quickBalances: [500, 1000, 2500, 5000, 10000],
    descNote: 'Shaxsiy real depozit hisobi',
  },
  backtest: {
    title: 'Backtest Hisobi',
    subtitle: 'FxReplay, TradingView Bar Replay — strategiya sinov jurnali',
    accountType: 'backtest',
    marketType: 'backtest',
    drawdownType: 'trailing',
    defaultName: 'Backtest (FxReplay)',
    defaultFirm: 'Backtest',
    firms: ['FxReplay', 'TradingView Bar Replay', 'Backtest Jurnali', 'Boshqa Backtest'],
    defaultBalance: 50000,
    defaultDrawdown: 2000,
    defaultDailyLoss: 1000,
    defaultContracts: 5,
    quickBalances: [10000, 25000, 50000, 100000],
    descNote: 'Tarixiy test va strategiya backtest hisobi',
  },
};

export const AccountOnboardingModal: React.FC<AccountOnboardingModalProps> = ({
  isOpen,
  currentUser,
  onCreateAccount,
  onLogout,
}) => {
  const { tr } = useLanguage();
  const [selectedPreset, setSelectedPreset] = useState<OnboardingPreset | null>(null);
  const [name, setName] = useState('');
  const [firm, setFirm] = useState('');
  const [initialBalance, setInitialBalance] = useState<number>(50000);
  const [drawdownAmount, setDrawdownAmount] = useState<number>(2000);
  const [dailyLossLimit, setDailyLossLimit] = useState<number>(1000);

  if (!isOpen) return null;

  const handleChoosePreset = (presetKey: OnboardingPreset) => {
    const cfg = PRESET_CONFIG[presetKey];
    setSelectedPreset(presetKey);
    setName(cfg.defaultName);
    setFirm(cfg.defaultFirm);
    setInitialBalance(cfg.defaultBalance);
    setDrawdownAmount(cfg.defaultDrawdown);
    setDailyLossLimit(cfg.defaultDailyLoss);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPreset || !name.trim()) return;

    const cfg = PRESET_CONFIG[selectedPreset];
    const cleanUsername = (currentUser.username || 'said').toLowerCase();
    const ownerTag = `owner:${cleanUsername}`;

    const newAcc: PropAccount = {
      id: buildAccountIdForUser(cleanUsername),
      name: name.trim(),
      firm: firm.trim() || cfg.defaultFirm,
      market_type: cfg.marketType,
      account_type: cfg.accountType,
      drawdown_type: cfg.drawdownType,
      initial_balance: Number(initialBalance) || cfg.defaultBalance,
      trailing_drawdown_amount: Number(drawdownAmount) || cfg.defaultDrawdown,
      daily_loss_limit: Number(dailyLossLimit) || cfg.defaultDailyLoss,
      max_contracts: cfg.defaultContracts,
      created_at: new Date().toISOString(),
      is_active: true,
      description: `${ownerTag} | ${cfg.descNote}`,
    };

    onCreateAccount(newAcc);
  };

  const activeCfg = selectedPreset ? PRESET_CONFIG[selectedPreset] : null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#030712]/95 backdrop-blur-xl flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#0b101b] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="p-6 border-b border-slate-800/80 bg-gradient-to-r from-emerald-950/35 via-slate-900/90 to-cyan-950/35 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {currentUser.avatar_url ? (
              <img
                src={currentUser.avatar_url}
                alt={currentUser.name}
                className="w-11 h-11 rounded-2xl object-cover border border-emerald-500/40"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-300">
                {currentUser.avatar || 'TR'}
              </div>
            )}
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 block">
                {tr('Xush kelibsiz,', 'Добро пожаловать,', 'Welcome,')} {currentUser.name}! 👋
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-0.5">
                {selectedPreset ? tr('Hisob parametrlarini tasdiqlang', 'Подтвердите параметры счёта', 'Confirm Account Settings') : tr('Siz qanday hisob ochasiz?', 'Какой счёт вы хотите создать?', 'What kind of account will you trade?')}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {currentUser.email ? `${currentUser.email} • ` : ''}
                {tr('Shaxsiy savdo jurnalingizni boshlash uchun birinchi hisobingizni tanlang', 'Выберите первый счёт для старта вашего журнала', 'Pick your first account to launch your trading journal')}
              </p>
            </div>
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-rose-950/50 border border-slate-800 hover:border-rose-500/40 text-xs text-slate-400 hover:text-rose-300 transition flex items-center gap-1.5 shrink-0"
              title="Boshqa akkauntga o‘tish"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Chiqish</span>
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-6">
          {!selectedPreset ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* 1. Futures Prop */}
                <button
                  type="button"
                  onClick={() => handleChoosePreset('futures')}
                  className="text-left p-5 rounded-2xl bg-slate-950/90 hover:bg-cyan-950/25 border border-slate-800 hover:border-cyan-500/60 transition group cursor-pointer space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
                      <Zap className="w-5 h-5" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-white">⚡ Futures Prop Hisob</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {PRESET_CONFIG.futures.subtitle}
                    </p>
                  </div>
                </button>

                {/* 2. FX Prop */}
                <button
                  type="button"
                  onClick={() => handleChoosePreset('forex')}
                  className="text-left p-5 rounded-2xl bg-slate-950/90 hover:bg-emerald-950/25 border border-slate-800 hover:border-emerald-500/60 transition group cursor-pointer space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                      <Globe className="w-5 h-5" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-white">🌐 FX (Forex) Prop Hisob</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {PRESET_CONFIG.forex.subtitle}
                    </p>
                  </div>
                </button>

                {/* 2.5 Perps Prop */}
                <button
                  type="button"
                  onClick={() => handleChoosePreset('perps')}
                  className="text-left p-5 rounded-2xl bg-slate-950/90 hover:bg-orange-950/25 border border-slate-800 hover:border-orange-500/60 transition group cursor-pointer space-y-2.5 sm:col-span-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="p-2.5 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400 text-base">
                      🪙
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-orange-400 group-hover:translate-x-0.5 transition" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-white">🪙 Perps Prop Hisob (Crypto Perpetuals)</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {PRESET_CONFIG.perps.subtitle}
                    </p>
                  </div>
                </button>

                {/* 3. Real Personal */}
                <button
                  type="button"
                  onClick={() => handleChoosePreset('real')}
                  className="text-left p-5 rounded-2xl bg-slate-950/90 hover:bg-amber-950/25 border border-slate-800 hover:border-amber-500/60 transition group cursor-pointer space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-amber-400 group-hover:translate-x-0.5 transition" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-white">💎 Shaxsiy Real Hisob</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {PRESET_CONFIG.real.subtitle}
                    </p>
                  </div>
                </button>

                {/* 4. Backtest */}
                <button
                  type="button"
                  onClick={() => handleChoosePreset('backtest')}
                  className="text-left p-5 rounded-2xl bg-slate-950/90 hover:bg-purple-950/25 border border-slate-800 hover:border-purple-500/60 transition group cursor-pointer space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
                      <FlaskConical className="w-5 h-5" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-purple-400 group-hover:translate-x-0.5 transition" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-white">🧪 Backtest Hisobi</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {PRESET_CONFIG.backtest.subtitle}
                    </p>
                  </div>
                </button>
              </div>

              <div className="p-3 rounded-2xl bg-slate-900/70 border border-slate-800 text-[11px] text-slate-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Har bir foydalanuvchining hisoblari va sdelkalari alohida saqlanadi — keyinroq istalgancha qo‘shimcha hisob qo‘shishingiz mumkin.
                </span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedPreset(null)}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Hisob turini o‘zgartirish</span>
                </button>
                <span className="text-xs font-bold text-emerald-400">{activeCfg?.title}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Hisob Nomi <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Masalan: FTMO 10K yoki Tradify 50K"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Prop Firma / Broker</span>
                  </label>
                  <select
                    value={firm}
                    onChange={(e) => setFirm(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500"
                  >
                    {activeCfg?.firms.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5 text-amber-400" />
                      <span>Boshlang‘ich Balans ($)</span>
                    </span>
                    <span className="text-amber-400 font-mono font-bold">
                      ${Number(initialBalance || 0).toLocaleString()}
                    </span>
                  </label>

                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {activeCfg?.quickBalances.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setInitialBalance(amt)}
                        className={`flex-1 min-w-[55px] py-1.5 text-xs font-mono rounded-lg border transition cursor-pointer ${
                          initialBalance === amt
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                            : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                        }`}
                      >
                        ${amt >= 1000 ? `${amt / 1000}k` : amt}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type="number"
                      required
                      min={1}
                      step="any"
                      value={initialBalance || ''}
                      onChange={(e) => setInitialBalance(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-white text-sm font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                    <span>Maksimal Drawdown / Risk ($)</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={drawdownAmount}
                    onChange={(e) => setDrawdownAmount(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm font-mono focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Kunlik Zarar Limiti ($)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={dailyLossLimit}
                    onChange={(e) => setDailyLossLimit(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white text-sm font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPreset(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  {tr('Orqaga', 'Назад', 'Back')}
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/20 flex items-center gap-2 cursor-pointer"
                >
                  <span>{tr('Hisobni Ochish va Boshlash', 'Создать счёт и начать', 'Create Account & Start')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
