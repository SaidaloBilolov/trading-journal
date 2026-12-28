import React from 'react';
import { 
  ShieldCheck, 
  Table, 
  BarChart3, 
  Settings, 
  Flame,
  Calendar,
  Building2,
  ChevronDown,
  FlaskConical,
  LogOut,
  Sparkles,
  Trophy,
  Pencil
} from 'lucide-react';
import { UserSettings, PropAccount, AppUser } from '../types/journal';
import { useLanguage, LanguageSwitcher } from '../contexts/LanguageContext';

interface HeaderProps {
  activeTab: 'checklist' | 'notion' | 'tradify' | 'analytics' | 'gamification';
  setActiveTab: (tab: 'checklist' | 'notion' | 'tradify' | 'analytics' | 'gamification') => void;
  currentBalance: number;
  totalNetPnl: number;
  peakBalance?: number;
  settings: UserSettings;
  activeAccount?: PropAccount;
  accounts: PropAccount[];
  currentUser?: AppUser | null;
  onSelectAccount?: (id: string) => void;
  onOpenPropModal: () => void;
  onOpenNewTrade: () => void;
  onOpenSettings: () => void;
  onOpenProfile?: () => void;
  onLogout?: () => void;
  onExportExcel: () => void;
  onExportPDF: () => void;
  showSupabaseMenu?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  currentBalance,
  totalNetPnl,
  peakBalance,
  settings,
  activeAccount,
  accounts,
  currentUser,
  onSelectAccount,
  onOpenPropModal,
  onOpenNewTrade,
  onOpenSettings,
  onOpenProfile,
  onLogout,
  onExportExcel,
  onExportPDF,
  showSupabaseMenu = false,
}) => {
  const { tr } = useLanguage();
  const isPerpsAccount =
    activeAccount?.market_type === 'perps' ||
    activeAccount?.firm?.toLowerCase().includes('perp') ||
    activeAccount?.name?.toLowerCase().includes('perp');

  const isStaticDD =
    activeAccount?.drawdown_type === 'static' ||
    (activeAccount?.drawdown_type !== 'trailing' &&
      (activeAccount?.market_type === 'forex' ||
        activeAccount?.firm?.toLowerCase().includes('fx') ||
        activeAccount?.firm?.toLowerCase().includes('forex') ||
        activeAccount?.name?.toLowerCase().includes('fx') ||
        activeAccount?.name?.toLowerCase().includes('forex') ||
        activeAccount?.description?.toLowerCase().includes('fx') ||
        activeAccount?.description?.toLowerCase().includes('statik')));
  const drawdownAmount = activeAccount?.trailing_drawdown_amount || (isStaticDD ? 1000 : 2000);
  const initialBalance = activeAccount?.initial_balance || settings.initial_balance || 50000;
  const effectivePeak = peakBalance || Math.max(initialBalance, currentBalance);
  // Statik (Forex) bo'lsa sliv ko'tarilmaydi, initialBalance - drawdownAmount da qat'iy turadi.
  // Trailing (Futures) bo'lsa pik bilan birga ko'tariladi.
  const drawdownLimit = isStaticDD 
    ? (initialBalance - drawdownAmount) 
    : (effectivePeak - drawdownAmount);
  const remainingBuffer = Math.max(0, currentBalance - drawdownLimit);
  const bufferPercent = drawdownAmount > 0 ? Math.min(100, (remainingBuffer / drawdownAmount) * 100) : 100;

  // Buffer warning level (percentage-based so small $1k-$5k accounts behave accurately)
  const isBufferCritical = bufferPercent <= 25;
  const isBufferWarning = bufferPercent <= 50;

  const isCyanUser = currentUser?.username === 'shaxzod';

  const renderUserControls = (compact = false) => (
    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
      <LanguageSwitcher compact={compact} />
      <button
        onClick={onOpenSettings}
        className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-all shrink-0 cursor-pointer"
        title={showSupabaseMenu ? tr('Sozlamalar va Supabase', 'Настройки и Supabase', 'Settings & Supabase') : tr('Sozlamalar', 'Настройки', 'Settings')}
      >
        <Settings className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={onOpenProfile}
        className={`group flex items-center gap-2 rounded-2xl border transition shadow-sm text-left cursor-pointer ${
          compact ? 'px-2 py-1 rounded-xl' : 'px-2.5 py-1.5'
        } ${
          isCyanUser
            ? 'bg-cyan-950/40 hover:bg-cyan-900/40 border-cyan-500/50 text-cyan-200'
            : 'bg-emerald-950/30 hover:bg-emerald-900/40 border-emerald-500/40 hover:border-emerald-400/70 text-emerald-200'
        }`}
        title={tr('Profil rasmi, ism va maqsadni tahrirlash', 'Редактировать фото, имя и цель', 'Edit avatar, name & monthly goal')}
      >
        <div
          className={`rounded-lg flex items-center justify-center font-bold text-[10px] overflow-hidden shrink-0 ${
            compact ? 'w-6 h-6' : 'w-7 h-7'
          } ${
            isCyanUser
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
          }`}
        >
          {currentUser?.avatar_url ? (
            <img
              src={currentUser.avatar_url}
              alt={currentUser.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span>{currentUser?.avatar || 'TR'}</span>
          )}
        </div>
        <div className={compact ? 'min-w-0 max-w-[90px]' : 'min-w-0 max-w-[130px]'}>
          {!compact && (
            <span className="text-[9px] uppercase tracking-wider text-slate-400 block font-semibold leading-none truncate">
              {currentUser?.email ? currentUser.email : tr('Treyder', 'Трейдер', 'Trader')}
            </span>
          )}
          <span className="text-xs font-bold text-white flex items-center gap-1 leading-tight truncate">
            <span className="truncate">{currentUser?.name || tr('Treyder', 'Трейдер', 'Trader')}</span>
            {!compact && (
              <Pencil className="w-2.5 h-2.5 text-emerald-400 opacity-75 group-hover:opacity-100 transition shrink-0" />
            )}
          </span>
        </div>
      </button>

      {onLogout && (
        <button
          onClick={onLogout}
          className="p-2 rounded-xl bg-slate-900 hover:bg-rose-950/50 border border-slate-800 hover:border-rose-500/50 text-slate-400 hover:text-rose-400 transition shrink-0 cursor-pointer"
          title={tr('Hisobdan chiqish (Logout)', 'Выйти из аккаунта', 'Log out')}
        >
          <LogOut className="w-4 h-4" />
        </button>
      )}
    </div>
  );

  return (
    <header className="sticky top-0 z-40 bg-[#050914]/80 backdrop-blur-2xl border-b border-white/[0.07] shadow-[0_12px_40px_-15px_rgba(0,0,0,0.85)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between py-3 gap-2.5">
          
          {/* Logo & Platform Info */}
          <div className="flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2.5">
              <div className="h-9 w-9 rounded-2xl bg-gradient-to-br from-emerald-500/80 via-amber-400/60 to-teal-700/80 p-0.5 shadow-lg shadow-emerald-500/20 flex items-center justify-center shrink-0">
                <div className="h-full w-full bg-[#161a1f] rounded-[14px] flex items-center justify-center overflow-hidden p-1">
                  <img
                    src="./traderank-logo.png"
                    alt="TradeRank"
                    className="h-full w-full object-contain"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5 whitespace-nowrap">
                  <h1 className="text-sm sm:text-base font-bold tracking-tight text-white flex items-center gap-1.5">
                    <span>TradeRank</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-mono font-semibold">PRO</span>
                  </h1>
                </div>
                <p className="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                  {tr('Trading Journal & Intizom Nazorati', 'Торговый журнал и контроль дисциплины', 'Trading Journal & Discipline Control')}
                </p>
              </div>
            </div>

            {/* Mobile quick actions (top-right corner on mobile) */}
            <div className="lg:hidden">{renderUserControls(true)}</div>
          </div>

          {/* Quick Balance & Drawdown Buffer Monitor (Center) */}
          <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 py-0.5">
            {/* Account Switcher Pill (Prop / Perps / Real / Backtest) */}
            <button
              onClick={onOpenPropModal}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-2xl border transition shadow-sm text-left shrink-0 ${
                activeAccount?.account_type === 'real' || activeAccount?.name?.toLowerCase().includes('real')
                  ? 'bg-amber-950/30 hover:bg-amber-900/50 border-amber-500/50 text-amber-300'
                  : activeAccount?.firm === 'Backtest' || activeAccount?.account_type === 'backtest'
                  ? 'bg-purple-950/30 hover:bg-purple-900/50 border-purple-500/50 text-purple-300'
                  : isPerpsAccount
                  ? 'bg-orange-950/30 hover:bg-orange-900/50 border-orange-500/50 text-orange-300'
                  : 'bg-cyan-950/30 hover:bg-cyan-900/50 border-cyan-500/40 text-cyan-300 hover:border-cyan-400'
              }`}
              title={tr('Hisobni tanlash yoki yangi qo‘shish', 'Выбрать или добавить счёт', 'Select or add account')}
            >
              <div className={`p-1 rounded-lg shrink-0 ${
                activeAccount?.account_type === 'real' || activeAccount?.name?.toLowerCase().includes('real')
                  ? 'bg-amber-500/10 text-amber-400'
                  : activeAccount?.firm === 'Backtest' || activeAccount?.account_type === 'backtest'
                  ? 'bg-purple-500/10 text-purple-400'
                  : isPerpsAccount
                  ? 'bg-orange-500/10 text-orange-400'
                  : 'bg-cyan-500/10 text-cyan-400'
              }`}>
                {activeAccount?.account_type === 'real' || activeAccount?.name?.toLowerCase().includes('real') ? (
                  <Sparkles className="w-3.5 h-3.5" />
                ) : activeAccount?.firm === 'Backtest' || activeAccount?.account_type === 'backtest' ? (
                  <FlaskConical className="w-3.5 h-3.5" />
                ) : (
                  <Building2 className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="whitespace-nowrap">
                <span className={`text-[9px] uppercase tracking-wider block font-bold leading-none ${
                  activeAccount?.account_type === 'real' || activeAccount?.name?.toLowerCase().includes('real')
                    ? 'text-amber-400'
                    : activeAccount?.firm === 'Backtest' || activeAccount?.account_type === 'backtest'
                    ? 'text-purple-400'
                    : isPerpsAccount
                    ? 'text-orange-400'
                    : 'text-cyan-400/80'
                }`}>
                  {activeAccount?.account_type === 'real' || activeAccount?.name?.toLowerCase().includes('real')
                    ? tr('Real Hisob', 'Реальный счёт', 'Real Account')
                    : activeAccount?.firm === 'Backtest' || activeAccount?.account_type === 'backtest'
                    ? 'Backtest'
                    : isPerpsAccount
                    ? 'Perps Prop'
                    : tr('Prop Hisob', 'Проп-счёт', 'Prop Account')}
                </span>
                <span className="text-xs font-bold font-mono text-white flex items-center gap-1 leading-tight mt-0.5">
                  {activeAccount?.name || 'Tradify 50K'}
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </span>
              </div>
            </button>

            {/* Joriy Balans Card */}
            <div className="bg-[#0c1220]/90 border border-white/[0.08] rounded-xl px-3.5 py-1.5 shrink-0 whitespace-nowrap shadow-sm">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block leading-tight">
                {tr('Joriy Balans', 'Текущий баланс', 'Current Balance')}
              </span>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-sm sm:text-base font-bold text-white tabular-nums tracking-tight">
                  ${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className={`text-[11px] font-semibold tabular-nums ${totalNetPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {totalNetPnl > 0 ? '+' : totalNetPnl < 0 ? '-' : ''}${Math.abs(totalNetPnl).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Qolgan Xavfsiz Bufer Card (Trailing -2K / Statik) */}
            <div className={`border rounded-xl px-3.5 py-1.5 shrink-0 whitespace-nowrap transition-all shadow-sm ${
              isBufferCritical 
                ? 'bg-rose-950/40 border-rose-500/40 text-rose-300' 
                : isBufferWarning
                ? 'bg-amber-950/30 border-amber-500/40 text-amber-300'
                : 'bg-[#0c1220]/90 border-white/[0.08] text-emerald-400'
            }`}>
              <div className="flex items-center justify-between gap-3 text-[10px] uppercase tracking-wider font-semibold text-slate-400 leading-tight mb-0.5">
                <span className="flex items-center gap-1 shrink-0">
                  {isBufferCritical && <Flame className="w-3 h-3 text-rose-500 animate-pulse" />}
                  {tr('Qolgan Bufer', 'Остаток буфера', 'Remaining Buffer')}
                </span>
                <span className="tabular-nums text-slate-400/90 text-[10px] shrink-0 font-medium">
                  {tr('Sliv', 'Лимит', 'Limit')}: ${drawdownLimit.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} {isStaticDD ? tr('(Statik)', '(Статик)', '(Static)') : ''}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm sm:text-base font-bold tabular-nums tracking-tight">
                  ${remainingBuffer.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">{tr('erkin risk', 'свободный риск', 'free risk')}</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1 mt-1 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    isBufferCritical ? 'bg-rose-500' : isBufferWarning ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(5, Math.min(100, bufferPercent))}%` }}
                />
              </div>
            </div>
          </div>

          {/* Top-Right Corner: Settings, Profile (Name/Avatar) & Logout */}
          <div className="hidden lg:flex">{renderUserControls(false)}</div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 border-t border-white/[0.06] pt-2 pb-2.5 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('tradify')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'tradify'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35 shadow-[0_0_20px_-6px_rgba(16,185,129,0.45)]'
                : 'text-slate-400 border border-transparent hover:text-slate-100 hover:bg-white/[0.04]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{tr('Kalendar & Natijalar (P&L)', 'Календарь и результаты (P&L)', 'Calendar & Results (P&L)')}</span>
          </button>

          <button
            onClick={() => setActiveTab('notion')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'notion'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35 shadow-[0_0_20px_-6px_rgba(16,185,129,0.45)]'
                : 'text-slate-400 border border-transparent hover:text-slate-100 hover:bg-white/[0.04]'
            }`}
          >
            <Table className="w-3.5 h-3.5" />
            <span>{tr('Notion Jurnali (To‘liq Jadval)', 'Журнал Notion (Таблица)', 'Notion Journal (Full Table)')}</span>
          </button>

          {/* 🏆 Dedicated Intizom & Gamifikatsiya (XP) Tab */}
          <button
            onClick={() => setActiveTab('gamification')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer ${
              activeTab === 'gamification'
                ? 'bg-gradient-to-r from-amber-500/20 to-emerald-500/20 text-amber-200 border-amber-400/50 shadow-[0_0_24px_-6px_rgba(245,158,11,0.45)]'
                : 'text-amber-300/90 border-amber-500/25 bg-amber-500/[0.04] hover:bg-amber-500/10 hover:border-amber-400/40'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>{tr('Intizom & Gamifikatsiya (XP)', 'Дисциплина и XP', 'Discipline & XP')}</span>
          </button>

          <button
            onClick={() => setActiveTab('checklist')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'checklist'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35 shadow-[0_0_20px_-6px_rgba(16,185,129,0.45)]'
                : 'text-slate-400 border border-transparent hover:text-slate-100 hover:bg-white/[0.04]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{tr('Nazorat & Checklist', 'Контроль и чек-лист', 'Control & Checklist')}</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35 shadow-[0_0_20px_-6px_rgba(16,185,129,0.45)]'
                : 'text-slate-400 border border-transparent hover:text-slate-100 hover:bg-white/[0.04]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{tr('Statistika & Drawdown', 'Статистика и просадка', 'Analytics & Drawdown')}</span>
          </button>
        </div>

      </div>
    </header>
  );
};
