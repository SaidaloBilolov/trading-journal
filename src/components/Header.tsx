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
  Pencil,
  Plus,
  Sun,
  Moon,
  Monitor,
  FileText,
  Download,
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
  themePref?: 'system' | 'light' | 'dark';
  resolvedTheme?: 'light' | 'dark';
  onChangeThemePref?: (pref: 'system' | 'light' | 'dark') => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  currentBalance,
  totalNetPnl,
  peakBalance,
  settings,
  activeAccount,
  currentUser,
  onOpenPropModal,
  onOpenNewTrade,
  onOpenSettings,
  onOpenProfile,
  onLogout,
  onExportExcel,
  onExportPDF,
  showSupabaseMenu = false,
  themePref = 'system',
  resolvedTheme = 'dark',
  onChangeThemePref,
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
  const drawdownLimit = isStaticDD ? initialBalance - drawdownAmount : effectivePeak - drawdownAmount;
  const remainingBuffer = Math.max(0, currentBalance - drawdownLimit);
  const bufferPercent = drawdownAmount > 0 ? Math.min(100, (remainingBuffer / drawdownAmount) * 100) : 100;

  const isBufferCritical = bufferPercent <= 25;
  const isBufferWarning = bufferPercent <= 50;
  const isCyanUser = currentUser?.username === 'shaxzod';

  const accountBadgeLabel =
    activeAccount?.account_type === 'real' || activeAccount?.name?.toLowerCase().includes('real')
      ? tr('Real Hisob', 'Реальный счёт', 'Real Account')
      : activeAccount?.firm === 'Backtest' || activeAccount?.account_type === 'backtest'
      ? 'Backtest'
      : isPerpsAccount
      ? 'Perps Prop'
      : isStaticDD
      ? 'FX Prop'
      : 'Futures Prop';

  const navItems: Array<{
    id: HeaderProps['activeTab'];
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    accent?: 'amber';
  }> = [
    {
      id: 'tradify',
      label: tr('Umumiy & Kalendar', 'Обзор и Календарь', 'Overview & Calendar'),
      shortLabel: tr('Kalendar', 'Календарь', 'Overview'),
      icon: <Calendar className="w-4 h-4" />,
    },
    {
      id: 'notion',
      label: tr('Savdo Jurnali (Notion)', 'Журнал сделок', 'Trade Journal'),
      shortLabel: tr('Jurnal', 'Журнал', 'Journal'),
      icon: <Table className="w-4 h-4" />,
    },
    {
      id: 'gamification',
      label: tr('Intizom & XP', 'Дисциплина и XP', 'Discipline & XP'),
      shortLabel: 'XP',
      icon: <Trophy className="w-4 h-4" />,
      accent: 'amber',
    },
    {
      id: 'checklist',
      label: tr('Nazorat & Checklist', 'Контроль и чек-лист', 'Checklist'),
      shortLabel: 'Checklist',
      icon: <ShieldCheck className="w-4 h-4" />,
    },
    {
      id: 'analytics',
      label: tr('Statistika & Drawdown', 'Статистика и график', 'Analytics'),
      shortLabel: tr('Statistika', 'Статистика', 'Analytics'),
      icon: <BarChart3 className="w-4 h-4" />,
    },
  ];

  const activeTitle = navItems.find((n) => n.id === activeTab)?.label || 'TradeRank';

  const renderUserCard = (compact = false) => (
    <button
      type="button"
      onClick={onOpenProfile}
      className={`group flex items-center gap-2.5 rounded-xl border transition text-left cursor-pointer ${
        compact ? 'px-2 py-1' : 'w-full px-3 py-2'
      } bg-slate-900/80 hover:bg-slate-800 border-slate-800`}
      title={tr('Profil rasmi, ism va maqsadni tahrirlash', 'Редактировать профиль и цель', 'Edit profile & goal')}
    >
      <div
        className={`rounded-lg flex items-center justify-center font-bold text-xs overflow-hidden shrink-0 ${
          compact ? 'w-6 h-6' : 'w-8 h-8'
        } ${
          isCyanUser
            ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
            : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
        }`}
      >
        {currentUser?.avatar_url || currentUser?.google_avatar_url ? (
          <img
            src={currentUser.avatar_url || currentUser.google_avatar_url}
            alt={currentUser.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{(currentUser?.name || currentUser?.username || 'T').slice(0, 1).toUpperCase()}</span>
        )}
      </div>
      {!compact && (
        <div className="min-w-0 flex-1">
          <span className="text-xs font-bold text-white flex items-center gap-1 truncate">
            <span className="truncate">{currentUser?.name || 'Trader'}</span>
            <Pencil className="w-2.5 h-2.5 text-slate-400 opacity-0 group-hover:opacity-100 transition shrink-0" />
          </span>
          <span className="text-[10px] text-slate-400 block truncate">
            {currentUser?.email || accountBadgeLabel}
          </span>
        </div>
      )}
    </button>
  );

  return (
    <>
      {/* ================================================================
          DESKTOP LEFT SIDEBAR (FundingPips / Modern SaaS Command Center)
          ================================================================ */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:flex-col z-40 bg-[#070b14] border-r border-slate-800/80 shadow-xl">
        {/* Brand Header */}
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 p-0.5 flex items-center justify-center shadow-sm shrink-0">
              <div className="h-full w-full bg-[#0b1220] rounded-[10px] flex items-center justify-center p-1 keep-dark-card">
                <img src="./traderank-logo.png" alt="TradeRank" className="h-full w-full object-contain" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-extrabold tracking-tight text-white">TradeRank</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold">
                  PRO
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block leading-tight">
                {tr('Savdo & Intizom', 'Трейдинг & Дисциплина', 'Journal & Discipline')}
              </span>
            </div>
          </div>

          {onChangeThemePref && (
            <div
              className="flex items-center p-0.5 rounded-xl bg-slate-900 border border-slate-800"
              title={tr('Mavzu: Avto (Kompyuter) / Oq / Qora', 'Тема: Авто (Система) / Светлая / Тёмная', 'Theme: Auto (System) / Light / Dark')}
            >
              <button
                type="button"
                onClick={() => onChangeThemePref('system')}
                className={`p-1.5 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                  themePref === 'system'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'text-slate-400 hover:text-white'
                }`}
                title={tr('Avto (Kompyuterga qarab)', 'Авто (как в системе)', 'Auto (OS theme)')}
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeThemePref('light')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  themePref === 'light'
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'text-slate-400 hover:text-white'
                }`}
                title={tr('Oq mavzu', 'Светлая тема', 'Light mode')}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeThemePref('dark')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  themePref === 'dark'
                    ? 'bg-cyan-500/20 text-cyan-400'
                    : 'text-slate-400 hover:text-white'
                }`}
                title={tr('Qora mavzu', 'Тёмная тема', 'Dark mode')}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Account Switcher & New Trade CTA */}
        <div className="p-4 space-y-2.5 border-b border-slate-800/80">
          <button
            type="button"
            onClick={onOpenPropModal}
            className="w-full p-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 transition text-left cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1">
                {activeAccount?.firm === 'Backtest' || activeAccount?.account_type === 'backtest' ? (
                  <FlaskConical className="w-3 h-3" />
                ) : (
                  <Building2 className="w-3 h-3" />
                )}
                {accountBadgeLabel}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:translate-y-0.5 transition-transform" />
            </div>
            <div className="text-sm font-bold text-white truncate mt-1">
              {activeAccount?.name || 'Tradify 50K'}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1 tabular-nums">
              <span>${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              <span className={`font-bold ${totalNetPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {totalNetPnl > 0 ? '+' : totalNetPnl < 0 ? '-' : ''}${Math.abs(totalNetPnl).toFixed(2)}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenNewTrade}
            className="w-full py-2.5 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 transition cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.8]" />
            <span>{tr('Yangi Sdelka Qo‘shish', 'Добавить сделку', 'Log New Trade')}</span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {tr('Asosiy Bo‘limlar', 'Навигация', 'Menu')}
          </div>
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? item.accent === 'amber'
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40 font-bold'
                      : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 font-bold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                }`}
              >
                <span className={isActive ? (item.accent === 'amber' ? 'text-amber-400' : 'text-emerald-400') : ''}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {tr('Hisobotlar', 'Экспорт', 'Exports')}
          </div>
          <div className="grid grid-cols-2 gap-1.5 px-1">
            <button
              type="button"
              onClick={onExportPDF}
              className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-300 transition cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-rose-400" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={onExportExcel}
              className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-300 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>CSV</span>
            </button>
          </div>
        </nav>

        {/* Bottom Controls: Language, Settings, Profile, Logout */}
        <div className="p-3 border-t border-slate-800/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition cursor-pointer"
              title={showSupabaseMenu ? tr('Sozlamalar va Supabase', 'Настройки и Supabase', 'Settings & Supabase') : tr('Sozlamalar', 'Настройки', 'Settings')}
            >
              <Settings className="w-4 h-4" />
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="p-2 rounded-xl bg-slate-900 hover:bg-rose-950/40 border border-slate-800 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                title={tr('Chiqish', 'Выйти', 'Log out')}
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
          {renderUserCard(false)}
        </div>
      </aside>

      {/* ================================================================
          TOP COMMAND BAR (Desktop right of sidebar + Mobile full width)
          ================================================================ */}
      <header className="sticky top-0 z-30 lg:pl-64 bg-[#070b14]/90 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
          <div className="flex items-center justify-between gap-3">
            {/* Left: Page Title (Desktop) OR Logo + Account (Mobile) */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden h-8 w-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 p-0.5 shrink-0">
                <div className="h-full w-full bg-[#0b1220] rounded-[9px] flex items-center justify-center p-1 keep-dark-card">
                  <img src="./traderank-logo.png" alt="TradeRank" className="h-full w-full object-contain" />
                </div>
              </div>
              <div className="hidden lg:block">
                <h1 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
                  {activeTitle}
                </h1>
                <span className="text-[11px] text-slate-400 block">
                  {activeAccount?.name} • {accountBadgeLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenPropModal}
                className="lg:hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-white"
              >
                <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                <span className="truncate max-w-[120px]">{activeAccount?.name}</span>
                <ChevronDown className="w-3 h-3 opacity-60" />
              </button>
            </div>

            {/* Center/Right: Live Balance + Buffer Strip */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Buffer Mini Monitor */}
              <div
                className={`hidden sm:flex items-center gap-3 px-3 py-1.5 rounded-xl border text-xs ${
                  isBufferCritical
                    ? 'bg-rose-950/30 border-rose-500/40'
                    : isBufferWarning
                    ? 'bg-amber-950/20 border-amber-500/35'
                    : 'bg-slate-900/90 border-slate-800'
                }`}
              >
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold block leading-none">
                    {tr('Qolgan Bufer', 'Буфер', 'Buffer')} ({isStaticDD ? tr('Statik', 'Статик', 'Static') : 'Trailing'})
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5 tabular-nums">
                    {isBufferCritical && <Flame className="w-3 h-3 text-rose-500" />}
                    <span className={`font-bold ${isBufferCritical ? 'text-rose-400' : 'text-emerald-400'}`}>
                      ${remainingBuffer.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      / {tr('Sliv', 'Лимит', 'Lim')}: ${drawdownLimit.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                </div>
                <div className="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isBufferCritical ? 'bg-rose-500' : isBufferWarning ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.max(5, Math.min(100, bufferPercent))}%` }}
                  />
                </div>
              </div>

              {/* Mobile quick controls */}
              <div className="flex lg:hidden items-center gap-1.5">
                {onChangeThemePref && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeThemePref(
                        themePref === 'system' ? 'light' : themePref === 'light' ? 'dark' : 'system'
                      )
                    }
                    className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
                    title={tr('Avto / Oq / Qora', 'Авто / Светлая / Тёмная', 'Auto / Light / Dark')}
                  >
                    {themePref === 'system' ? (
                      <Monitor className="w-3.5 h-3.5 text-emerald-400" />
                    ) : resolvedTheme === 'light' ? (
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                    ) : (
                      <Moon className="w-3.5 h-3.5 text-cyan-400" />
                    )}
                  </button>
                )}
                <LanguageSwitcher compact />
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
                {renderUserCard(true)}
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Desktop quick Add Trade */}
              <button
                type="button"
                onClick={onOpenNewTrade}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-sm transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
                <span>{tr('+ Sdelka', '+ Сделка', '+ Trade')}</span>
              </button>
            </div>
          </div>

          {/* Mobile Tab Bar */}
          <div className="flex lg:hidden items-center gap-1 pt-2 mt-2 border-t border-slate-800/80 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>
    </>
  );
};
