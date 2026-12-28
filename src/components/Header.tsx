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
  }> = [
    {
      id: 'tradify',
      label: tr('Umumiy Metrikalar', 'Общие метрики', 'General metrics'),
      shortLabel: tr('Umumiy', 'Обзор', 'Overview'),
      icon: <Calendar className="w-4 h-4" />,
    },
    {
      id: 'notion',
      label: tr('Savdo Jurnali', 'Журнал сделок', 'Trade Journal'),
      shortLabel: tr('Jurnal', 'Журнал', 'Journal'),
      icon: <Table className="w-4 h-4" />,
    },
    {
      id: 'gamification',
      label: tr('Intizom & XP', 'Дисциплина и XP', 'Discipline & XP'),
      shortLabel: 'XP',
      icon: <Trophy className="w-4 h-4" />,
    },
    {
      id: 'checklist',
      label: tr('Nazorat & Checklist', 'Чек-лист', 'Checklist'),
      shortLabel: 'Checklist',
      icon: <ShieldCheck className="w-4 h-4" />,
    },
    {
      id: 'analytics',
      label: tr('Statistika & Grafik', 'Аналитика и график', 'Analytics'),
      shortLabel: tr('Statistika', 'Аналитика', 'Analytics'),
      icon: <BarChart3 className="w-4 h-4" />,
    },
  ];

  const activeTitle = navItems.find((n) => n.id === activeTab)?.label || 'TradeRank';

  const renderUserCard = (compact = false) => (
    <button
      type="button"
      onClick={onOpenProfile}
      className={`group flex items-center gap-2.5 rounded-xl border transition text-left cursor-pointer ${
        compact ? 'px-2 py-1' : 'w-full px-2.5 py-2'
      } bg-[#0b101b] hover:bg-slate-800 border-slate-800`}
      title={tr('Profil sozlamalari', 'Настройки профиля', 'Profile settings')}
    >
      <div
        className={`rounded-lg flex items-center justify-center font-semibold text-xs overflow-hidden shrink-0 ${
          compact ? 'w-6 h-6' : 'w-7 h-7'
        } bg-emerald-500/15 text-emerald-400 border border-emerald-500/25`}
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
          <span className="text-xs font-semibold text-white flex items-center gap-1 truncate">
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
          DESKTOP LEFT SIDEBAR (Clean Skymetrics SaaS Sidebar)
          ================================================================ */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 lg:flex-col z-40 bg-[#070b14] border-r border-slate-800">
        {/* Brand + 3-way Theme Selector */}
        <div className="px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-[#161a1f] border border-slate-800 flex items-center justify-center p-1 keep-dark-card shrink-0">
              <img src="./traderank-logo.png" alt="TradeRank" className="h-full w-full object-contain" />
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-white">TradeRank</span>
          </div>

          {onChangeThemePref && (
            <div
              className="flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800"
              title={tr('Avto / Oq / Qora', 'Авто / Светлая / Тёмная', 'Auto / Light / Dark')}
            >
              <button
                type="button"
                onClick={() => onChangeThemePref('system')}
                className={`p-1 rounded-md transition cursor-pointer ${
                  themePref === 'system' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
                }`}
                title={tr('Avto (Kompyuterga qarab)', 'Авто (Система)', 'Auto (OS)')}
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeThemePref('light')}
                className={`p-1 rounded-md transition cursor-pointer ${
                  themePref === 'light' ? 'bg-slate-800 text-amber-400' : 'text-slate-400 hover:text-white'
                }`}
                title={tr('Oq mavzu', 'Светлая', 'Light')}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeThemePref('dark')}
                className={`p-1 rounded-md transition cursor-pointer ${
                  themePref === 'dark' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title={tr('Qora mavzu', 'Тёмная', 'Dark')}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Navigation Links (Flat, Clean Pill Active State) */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-800 text-white font-semibold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900 font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className={isActive ? 'text-emerald-400' : 'text-slate-400'}>{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </span>
                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />}
              </button>
            );
          })}

          <div className="pt-5 pb-1 px-3 text-[11px] font-medium text-slate-500">
            {tr('Hisobotlar', 'Отчёты', 'Reports')}
          </div>
          <button
            type="button"
            onClick={onExportPDF}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-slate-400 hover:text-white hover:bg-slate-900 transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>PDF Audit</span>
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-slate-400 hover:text-white hover:bg-slate-900 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>CSV Export</span>
          </button>
        </nav>

        {/* Bottom Utility Links + Profile */}
        <div className="p-3 border-t border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-1.5">
            <LanguageSwitcher compact />
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
              title={showSupabaseMenu ? tr('Sozlamalar va Supabase', 'Настройки и Supabase', 'Settings & Supabase') : tr('Sozlamalar', 'Настройки', 'Settings')}
            >
              <Settings className="w-4 h-4" />
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400 transition cursor-pointer"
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
          TOP COMMAND BAR (Clean Skymetrics Top Title & Filter Pills)
          ================================================================ */}
      <header className="sticky top-0 z-30 lg:pl-60 bg-[#030712]/90 backdrop-blur-xl border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between gap-3">
            {/* Left: Large Page Title (Desktop) OR Logo + Title (Mobile) */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="lg:hidden h-7 w-7 rounded-lg bg-[#161a1f] border border-slate-800 flex items-center justify-center p-1 keep-dark-card shrink-0">
                <img src="./traderank-logo.png" alt="TradeRank" className="h-full w-full object-contain" />
              </div>
              <div className="flex items-center gap-2.5 min-w-0">
                <h1 className="text-lg sm:text-[22px] font-semibold text-white tracking-tight truncate">
                  {activeTitle}
                </h1>
                <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-900 border border-slate-800 text-slate-400">
                  {accountBadgeLabel}
                </span>
              </div>
            </div>

            {/* Right Pill Controls (Account Picker + Buffer Pill + New Trade CTA) */}
            <div className="flex items-center gap-2">
              {/* Buffer Mini Pill */}
              <div
                className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
                  isBufferCritical
                    ? 'bg-rose-950/30 border-rose-500/40'
                    : isBufferWarning
                    ? 'bg-amber-950/20 border-amber-500/35'
                    : 'bg-[#0b101b] border-slate-800'
                }`}
              >
                {isBufferCritical && <Flame className="w-3.5 h-3.5 text-rose-400" />}
                <span className="text-slate-400">{tr('Bufer:', 'Буфер:', 'Buffer:')}</span>
                <span className={`font-semibold font-mono ${isBufferCritical ? 'text-rose-400' : 'text-emerald-400'}`}>
                  ${remainingBuffer.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  ({totalNetPnl > 0 ? '+' : totalNetPnl < 0 ? '-' : ''}${Math.abs(totalNetPnl).toFixed(2)})
                </span>
              </div>

              {/* Account Selector Dropdown Pill */}
              <button
                type="button"
                onClick={onOpenPropModal}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0b101b] hover:bg-slate-800 border border-slate-800 text-xs font-medium text-white transition cursor-pointer"
                title={tr('Hisobni almashtirish', 'Выбрать счёт', 'Switch account')}
              >
                {activeAccount?.firm === 'Backtest' || activeAccount?.account_type === 'backtest' ? (
                  <FlaskConical className="w-3.5 h-3.5 text-purple-400" />
                ) : (
                  <Building2 className="w-3.5 h-3.5 text-emerald-400" />
                )}
                <span className="truncate max-w-[115px] sm:max-w-[160px]">{activeAccount?.name || 'Tradify 50K'}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {/* Mobile Controls */}
              <div className="flex lg:hidden items-center gap-1">
                {onChangeThemePref && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeThemePref(
                        themePref === 'system' ? 'light' : themePref === 'light' ? 'dark' : 'system'
                      )
                    }
                    className="p-1.5 rounded-lg bg-[#0b101b] border border-slate-800 text-slate-300"
                  >
                    {themePref === 'system' ? (
                      <Monitor className="w-3.5 h-3.5 text-emerald-400" />
                    ) : resolvedTheme === 'light' ? (
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                    ) : (
                      <Moon className="w-3.5 h-3.5 text-white" />
                    )}
                  </button>
                )}
                <LanguageSwitcher compact />
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="p-1.5 rounded-lg bg-[#0b101b] border border-slate-800 text-slate-300"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
                {renderUserCard(true)}
              </div>

              {/* Log Trade CTA */}
              <button
                type="button"
                onClick={onOpenNewTrade}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">{tr('Yangi Sdelka', 'Новая сделка', 'New Trade')}</span>
              </button>
            </div>
          </div>

          {/* Mobile Nav Bar */}
          <div className="flex lg:hidden items-center gap-1 pt-2 mt-2 border-t border-slate-800 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap transition ${
                    isActive
                      ? 'bg-slate-800 text-white font-semibold'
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
