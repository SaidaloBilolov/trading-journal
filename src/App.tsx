import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Header } from './components/Header';
import { PreTradeChecklist } from './components/PreTradeChecklist';
import { DailyShieldWidget } from './components/DailyShieldWidget';
import { NotionJournalTable } from './components/NotionJournalTable';
import { TradifyDashboard } from './components/TradifyDashboard';
import { TradeDetailDrawer } from './components/TradeDetailDrawer';
import { NewTradeModal } from './components/NewTradeModal';
import { AnalyticsCharts } from './components/AnalyticsCharts';
import { SettingsModal } from './components/SettingsModal';
import { PropAccountModal } from './components/PropAccountModal';
import { DisciplineGamificationHub } from './components/DisciplineGamificationHub';
import { Trade, UserSettings, ChecklistItem, PropAccount } from './types/journal';
import { 
  fetchAllTrades, 
  createTradeRecord, 
  updateTradeRecord, 
  deleteTradeRecord, 
  deleteTradesByIds,
  getLocalSettings, 
  setLocalSettings, 
  getLocalChecklistItems, 
  setLocalChecklistItems,
  getLocalPropAccounts,
  setLocalPropAccounts,
  recoverAccountsFromTrades,
  getActiveAccountId,
  setActiveAccountId,
  getLocalTrades,
  setLocalTrades,
  resetAllToDemo,
  flushPendingSync,
  getPendingSyncCount,
  saveSafetySnapshot,
  syncUserWorkspaceToCloud,
  hydrateUserWorkspaceFromCloud,
  buildFullBackupPayload,
  restoreWorkspaceBackup,
  WorkspaceBackupPayload,
} from './services/storage';
import { exportTradesToCSV } from './utils/excelExport';
import { exportTradesToPDF } from './utils/pdfExport';
import { Download, FileText, Check } from 'lucide-react';
import { AppUser } from './types/journal';
import { getActiveUser, logoutUser, setActiveUserSession, mapSupabaseUserToAppUser, signInWithGoogle, saveUserProfileOverride, OWNER_GOOGLE_EMAIL } from './services/auth';
import { getSupabaseClient } from './services/supabase';
import { getUserFilteredAccounts } from './services/storage';
import { LandingPage } from './components/LandingPage';
import { AccountOnboardingModal } from './components/AccountOnboardingModal';
import { ProfileModal } from './components/ProfileModal';

export function App() {
  const [activeTab, setActiveTab] = useState<'tradify' | 'notion' | 'checklist' | 'analytics' | 'gamification'>('tradify');
  // Auth state (Google OAuth only)
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => getActiveUser());
  const [trades, setTrades] = useState<Trade[]>(() => getLocalTrades());
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() => getPendingSyncCount());
  const [settings, setSettings] = useState<UserSettings>(() => getLocalSettings(getActiveUser()?.username));
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>(() =>
    getLocalChecklistItems(getActiveUser()?.username)
  );

  // Prop Accounts state
  const [accounts, setAccounts] = useState<PropAccount[]>(getLocalPropAccounts());
  const [activeAccountId, setActiveAccountIdState] = useState<string>(getActiveAccountId());
  const [isPropModalOpen, setIsPropModalOpen] = useState(false);
  
  // Modals & Drawers state
  const [isNewTradeModalOpen, setIsNewTradeModalOpen] = useState(false);
  const [selectedTradeForDetail, setSelectedTradeForDetail] = useState<Trade | null>(null);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  
  // Prefill state from checklist
  const [prefillChecklistScore, setPrefillChecklistScore] = useState(0);
  const [prefillChecklistTotal, setPrefillChecklistTotal] = useState(7);
  const [prefillSessionSweep, setPrefillSessionSweep] = useState(false);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const lastHydratedUserIdRef = useRef<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Initial load & Supabase Google OAuth session sync + auto-reconnect flush
  useEffect(() => {
    const loadData = async () => {
      const res = await fetchAllTrades(settings);
      setTrades(res.trades);
      setPendingSyncCount(getPendingSyncCount());
    };
    loadData();

    const handleOnline = async () => {
      const syncRes = await flushPendingSync(settings);
      setPendingSyncCount(syncRes.remainingCount);
      if (syncRes.syncedCount > 0) {
        const refreshed = await fetchAllTrades(settings);
        setTrades(refreshed.trades);
        showToast(`${syncRes.syncedCount} ta oflayn o‘zgarish bulutga saqlandi!`);
      }
    };
    window.addEventListener('online', handleOnline);

    const client = getSupabaseClient(settings.supabase_url, settings.supabase_anon_key);
    if (!client) {
      return () => {
        window.removeEventListener('online', handleOnline);
      };
    }

    const applyGoogleUser = (sbUser: NonNullable<Awaited<ReturnType<typeof client.auth.getSession>>['data']['session']>['user']) => {
      // Do NOT re-hydrate or replace React references on tab-focus SIGNED_IN / token refresh for the already-active user
      if (lastHydratedUserIdRef.current === sbUser.id) {
        return;
      }
      lastHydratedUserIdRef.current = sbUser.id;

      const mapped = mapSupabaseUserToAppUser(sbUser);
      setActiveUserSession(mapped);
      setCurrentUser(mapped);

      const hydrated = hydrateUserWorkspaceFromCloud(
        sbUser.user_metadata as Record<string, unknown> | undefined,
        mapped.username
      );
      setAccounts(hydrated.accountsMerged);
      setSettings(hydrated.settingsMerged);
      setChecklistItems(hydrated.checklistMerged);

      const userAccs = getUserFilteredAccounts(hydrated.accountsMerged, mapped.username);
      if (userAccs.length > 0) {
        const savedAccountId = getActiveAccountId();
        const matched = userAccs.find((a) => a.id === savedAccountId);
        if (matched) {
          setActiveAccountIdState(matched.id);
        } else {
          setActiveAccountIdState(userAccs[0].id);
          setActiveAccountId(userAccs[0].id);
        }
      }
      if (window.location.hash.includes('access_token') || window.location.search.includes('code=')) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    };

    client.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        applyGoogleUser(data.session.user);
      }
    });

    const { data: authListener } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        applyGoogleUser(session.user);
      } else if (event === 'SIGNED_OUT') {
        lastHydratedUserIdRef.current = null;
        setActiveUserSession(null);
        setCurrentUser((prev) => (prev?.auth_provider === 'google' ? null : prev));
      }
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Load per-user individual settings & strategy rules whenever currentUser changes
  useEffect(() => {
    const uname = currentUser?.username;
    setSettings(getLocalSettings(uname));
    setChecklistItems(getLocalChecklistItems(uname));
  }, [currentUser?.username]);

  // Recover only the currently logged-in user's own accounts from cloud trades
  useEffect(() => {
    if (!currentUser || trades.length === 0) return;
    setAccounts((prev) => {
      const merged = recoverAccountsFromTrades(prev, trades, currentUser.username);
      return merged.length !== prev.length ? merged : prev;
    });
  }, [currentUser, trades]);

  // Visible Prop Accounts for current user
  const visibleAccounts = useMemo(() => {
    if (!currentUser) return [];
    return getUserFilteredAccounts(accounts, currentUser.username);
  }, [accounts, currentUser]);

  // User-scoped trades (ensures new public users never touch or view another user's trades)
  const userTrades = useMemo(() => {
    if (!currentUser || visibleAccounts.length === 0) return [];
    const allowedIds = new Set(visibleAccounts.map((a) => a.id));
    return trades.filter((t) => allowedIds.has(t.account_id || 'acc-tradify'));
  }, [trades, visibleAccounts, currentUser]);

  // Active Prop Account
  const activeAccount = useMemo(() => {
    return visibleAccounts.find((a) => a.id === activeAccountId) || visibleAccounts[0] || {
      id: 'pending-onboarding',
      name: 'Yangi Hisob',
      firm: 'Tanlanmagan',
      initial_balance: 10000,
      trailing_drawdown_amount: 1000,
      daily_loss_limit: 500,
      max_contracts: 5,
      created_at: new Date().toISOString(),
    };
  }, [visibleAccounts, activeAccountId]);

  // Active Account Trades (Strictly isolated: 0 trades until user has created an account)
  const activeTrades = useMemo(() => {
    if (visibleAccounts.length === 0) return [];
    return userTrades.filter((t) => (t.account_id || 'acc-tradify') === activeAccount.id);
  }, [userTrades, activeAccount.id, visibleAccounts.length]);

  // Today's summary calculations for active account
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  
  const todayTrades = useMemo(() => {
    return activeTrades.filter((t) => t.date === todayStr);
  }, [activeTrades, todayStr]);

  const todayTradeCount = todayTrades.length;
  const todayNetPnl = useMemo(() => todayTrades.reduce((acc, t) => acc + t.net_pnl, 0), [todayTrades]);
  const todayWins = useMemo(() => todayTrades.filter((t) => t.net_pnl > 0).length, [todayTrades]);
  const todayLosses = useMemo(() => todayTrades.filter((t) => t.net_pnl < 0).length, [todayTrades]);

  // Balances for active account
  const activeInitialBalance = activeAccount.initial_balance || 50000;
  const activeTotalNetPnl = useMemo(() => activeTrades.reduce((acc, t) => acc + t.net_pnl, 0), [activeTrades]);
  const activeCurrentBalance = activeInitialBalance + activeTotalNetPnl;

  // Peak Balance for Trailing Drawdown
  const activePeakBalance = useMemo(() => {
    let running = activeInitialBalance;
    let peak = activeInitialBalance;
    const sorted = [...activeTrades].sort(
      (a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime()
    );
    sorted.forEach((t) => {
      running += t.net_pnl;
      if (running > peak) peak = running;
    });
    return peak;
  }, [activeTrades, activeInitialBalance]);

  // Handlers for Accounts
  const handleSelectAccount = (id: string) => {
    setActiveAccountIdState(id);
    setActiveAccountId(id);
    const target = accounts.find((a) => a.id === id);
    showToast(`"${target?.name || id}" hisobi faollashtirildi`);
  };

  const handleAddAccount = (acc: PropAccount) => {
    const updated = [...accounts, acc];
    setAccounts(updated);
    setLocalPropAccounts(updated);
    handleSelectAccount(acc.id);
    if (currentUser?.username) {
      const userAccs = getUserFilteredAccounts(updated, currentUser.username);
      void syncUserWorkspaceToCloud(currentUser.username, userAccs, settings, checklistItems);
    }
    showToast(`"${acc.name}" prop hisobi muvaffaqiyatli qo‘shildi!`);
  };

  const handleDeleteAccount = async (id: string) => {
    saveSafetySnapshot(`delete_account_${id}`);
    const deletedAcc = accounts.find((a) => a.id === id);
    const belongsToAccount = (t: Trade) =>
      t.account_id === id || (id === 'acc-tradify' && !t.account_id);
    const tradesToDelete = trades.filter(belongsToAccount);
    const remainingTrades = trades.filter((t) => !belongsToAccount(t));
    setTrades(remainingTrades);
    setLocalTrades(remainingTrades);

    const updated = accounts.filter((a) => a.id !== id);
    setAccounts(updated);
    setLocalPropAccounts(updated);

    if (activeAccountId === id) {
      const remainingVisible = getUserFilteredAccounts(updated, currentUser?.username || 'said');
      if (remainingVisible[0]?.id) {
        handleSelectAccount(remainingVisible[0].id);
      }
    }

    await deleteTradesByIds(tradesToDelete.map((t) => t.id), settings);
    if (currentUser?.username) {
      const userAccs = getUserFilteredAccounts(updated, currentUser.username);
      void syncUserWorkspaceToCloud(currentUser.username, userAccs, settings, checklistItems);
    }
    setPendingSyncCount(getPendingSyncCount());
    showToast(`"${deletedAcc?.name || 'Hisob'}" muvaffaqiyatli o‘chirildi`);
  };

  // Handlers for Trades
  const handleOpenTradeWithChecklist = (score: number, total: number, sweepPassed: boolean) => {
    setPrefillChecklistScore(score);
    setPrefillChecklistTotal(total);
    setPrefillSessionSweep(sweepPassed);
    setEditingTrade(null);
    setIsNewTradeModalOpen(true);
  };

  const handleOpenNewTrade = () => {
    setEditingTrade(null);
    setPrefillChecklistScore(0);
    setPrefillChecklistTotal(7);
    setPrefillSessionSweep(false);
    setIsNewTradeModalOpen(true);
  };

  const handleEditTrade = (trade: Trade) => {
    setEditingTrade(trade);
    setIsNewTradeModalOpen(true);
  };

  const handleSaveTrade = async (trade: Trade) => {
    if (trade.account_id && trade.account_id !== activeAccount.id) {
      handleSelectAccount(trade.account_id);
    }
    if (editingTrade) {
      setTrades((prev) => prev.map((t) => (t.id === trade.id ? trade : t)));
      const res = await updateTradeRecord(trade, settings);
      setPendingSyncCount(getPendingSyncCount());
      showToast(
        res.isSupabase
          ? 'Sdelka muvaffaqiyatli tahrirlandi va bulutga saqlandi!'
          : 'Sdelka lokal saqlandi (bulutga qayta sinxronlanadi)'
      );
    } else {
      setTrades((prev) => [trade, ...prev]);
      const res = await createTradeRecord(trade, settings);
      setPendingSyncCount(getPendingSyncCount());
      showToast(
        res.isSupabase
          ? 'Yangi sdelka jurnallandi va Supabase’ga saqlandi!'
          : 'Yangi sdelka lokal saqlandi (bulutga qayta sinxronlanadi)'
      );
    }
  };

  const handleDeleteTrade = async (id: string) => {
    await deleteTradeRecord(id, settings);
    setTrades((prev) => prev.filter((t) => t.id !== id));
    setPendingSyncCount(getPendingSyncCount());
    showToast('Sdelka o‘chirildi');
  };

  const handleSaveSettings = (newSettings: UserSettings) => {
    setSettings(newSettings);
    setLocalSettings(newSettings, currentUser?.username);
    if (currentUser?.username) {
      void syncUserWorkspaceToCloud(currentUser.username, visibleAccounts, newSettings, checklistItems);
    }
    showToast('Sozlamalar va strategiya saqlandi!');
  };

  const handleUpdateLink = async (tradeId: string, newUrl: string) => {
    const trade = trades.find((t) => t.id === tradeId);
    if (!trade) return;
    const updated = { ...trade, chart_url: newUrl, before_photo: newUrl };
    await updateTradeRecord(updated, settings);
    setPendingSyncCount(getPendingSyncCount());
    setTrades((prev) => prev.map((t) => (t.id === tradeId ? updated : t)));
    if (selectedTradeForDetail && selectedTradeForDetail.id === tradeId) {
      setSelectedTradeForDetail(updated);
    }
    showToast(newUrl ? 'Grafik havolasi saqlandi!' : 'Grafik havolasi o‘chirildi');
  };

  const handleSaveChecklistItems = (newItems: ChecklistItem[]) => {
    setChecklistItems(newItems);
    setLocalChecklistItems(newItems, currentUser?.username);
    if (currentUser?.username) {
      void syncUserWorkspaceToCloud(currentUser.username, visibleAccounts, settings, newItems);
    }
    showToast('Strategiya shartlari yangilandi!');
  };

  const handleExportFullBackup = () => {
    if (!currentUser) return;
    const payload = buildFullBackupPayload(
      currentUser.username,
      visibleAccounts,
      userTrades,
      settings,
      checklistItems
    );
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const dateStr = new Date().toISOString().split('T')[0];
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `TradeRank_Backup_${dateStr}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('To‘liq zaxira nusxa (.json) yuklab olindi!');
  };

  const handleRestoreFullBackup = async (payload: WorkspaceBackupPayload) => {
    if (!currentUser) return;
    const restored = await restoreWorkspaceBackup(payload, currentUser.username, settings);
    setAccounts(restored.accounts);
    setTrades(restored.trades);
    setSettings(restored.settings);
    setChecklistItems(restored.checklistItems);
    setPendingSyncCount(getPendingSyncCount());
    showToast('Zaxira nusxa muvaffaqiyatli tiklandi va bulutga saqlandi!');
  };

  const handleManualSyncNow = async () => {
    const syncRes = await flushPendingSync(settings);
    const refreshed = await fetchAllTrades(settings);
    setTrades(refreshed.trades);
    setPendingSyncCount(getPendingSyncCount());
    if (currentUser?.username) {
      await syncUserWorkspaceToCloud(currentUser.username, visibleAccounts, settings, checklistItems);
    }
    showToast(
      syncRes.remainingCount === 0
        ? 'Barcha ma’lumotlar bulut bilan 100% sinxronlandi!'
        : `${syncRes.syncedCount} ta saqlandi, ${syncRes.remainingCount} ta kutilmoqda`
    );
  };

  const handleExportExcel = () => {
    try {
      exportTradesToCSV(activeTrades, settings, activeAccount);
      showToast(`"${activeAccount.name}" bo‘yicha CSV (.csv) fayli yuklab olindi!`);
    } catch (e) {
      console.error(e);
      showToast('Eksportda xatolik yuz berdi');
    }
  };

  const handleExportPDF = () => {
    try {
      exportTradesToPDF(activeTrades, settings, activeAccount);
      showToast(`"${activeAccount.name}" bo‘yicha PDF (.pdf) hisoboti yuklab olindi!`);
    } catch (e) {
      console.error(e);
      showToast('PDF eksportida xatolik yuz berdi');
    }
  };

  const handleResetDemo = () => {
    resetAllToDemo();
    window.location.reload();
  };

  const handleSaveProfile = async (updates: {
    name: string;
    avatar: string;
    avatar_url: string;
    bio: string;
    trading_style: string;
    monthly_goal: number;
  }) => {
    if (!currentUser) return;
    const updatedUser = await saveUserProfileOverride(
      currentUser,
      updates,
      settings.supabase_url,
      settings.supabase_anon_key
    );
    setCurrentUser(updatedUser);
    showToast('Profil muvaffaqiyatli yangilandi!');
  };

  const handleLogout = async () => {
    await logoutUser(settings.supabase_url, settings.supabase_anon_key);
    setCurrentUser(null);
    showToast('Tizimdan chiqildi');
  };

  const isOwnerAccount = Boolean(
    currentUser?.auth_provider === 'google' &&
      currentUser?.email?.toLowerCase() === OWNER_GOOGLE_EMAIL
  );

  // Agar foydalanuvchi tizimga kirmagan bo'lsa, faqat Google kirishli Landing sahifasini ko'rsatamiz
  if (!currentUser) {
    return (
      <LandingPage
        onGoogleLogin={() => signInWithGoogle(settings.supabase_url, settings.supabase_anon_key)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 flex flex-col font-sans selection:bg-emerald-500/20 selection:text-emerald-300">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-emerald-500 text-slate-950 font-bold px-4 py-2.5 rounded-2xl shadow-2xl text-xs font-mono">
          <Check className="w-4 h-4 stroke-[3]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentBalance={activeCurrentBalance}
        totalNetPnl={activeTotalNetPnl}
        peakBalance={activePeakBalance}
        settings={settings}
        activeAccount={activeAccount}
        accounts={visibleAccounts}
        currentUser={currentUser}
        onSelectAccount={handleSelectAccount}
        onOpenPropModal={() => setIsPropModalOpen(true)}
        onOpenNewTrade={handleOpenNewTrade}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onLogout={handleLogout}
        onExportExcel={handleExportExcel}
        onExportPDF={handleExportPDF}
        showSupabaseMenu={isOwnerAccount}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {pendingSyncCount > 0 && (
          <div className="mb-5 p-3 rounded-2xl bg-amber-950/40 border border-amber-500/40 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-amber-200 font-medium">
              ⏳ <strong className="font-mono">{pendingSyncCount}</strong> ta sdelka hali bulutga (Supabase) sinxronlanmagan. Boshqa brauzerda ko‘rinishi uchun sinxronlang.
            </span>
            <button
              type="button"
              onClick={handleManualSyncNow}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition cursor-pointer shrink-0"
            >
              Hozir Sinxronlash
            </button>
          </div>
        )}

        {/* TAB 1: TRADIFY & P&L KALENDAR (SCREENSHOT 6) */}
        {activeTab === 'tradify' && (
          <TradifyDashboard
            trades={activeTrades}
            settings={settings}
            onSelectTrade={(t) => setSelectedTradeForDetail(t)}
            accountName={activeAccount.name}
            onAddTrade={handleOpenNewTrade}
            onExportPDF={handleExportPDF}
            onExportExcel={handleExportExcel}
            onNavigateToGamification={() => setActiveTab('gamification')}
            monthlyGoal={currentUser.monthly_goal}
          />
        )}

        {/* 🏆 TAB: INTIZOM VA GAMIFIKATSIYA MARKAZI (ONE GOOD TRADE PLAYBOOK) */}
        {activeTab === 'gamification' && (
          <DisciplineGamificationHub
            trades={activeTrades}
            accountName={activeAccount.name}
            onOpenNewTrade={handleOpenNewTrade}
            onSelectTrade={(t) => setSelectedTradeForDetail(t)}
            onExportPDF={handleExportPDF}
            onExportExcel={handleExportExcel}
          />
        )}

        {/* TAB 2: NOTION USLUBIDAGI TO'LIQ JURNAL (SCREENSHOTS 1-4) */}
        {activeTab === 'notion' && (
          <NotionJournalTable
            trades={activeTrades}
            initialBalance={activeInitialBalance}
            accounts={visibleAccounts}
            onSelectTrade={(t) => setSelectedTradeForDetail(t)}
            onEditTrade={handleEditTrade}
            onDeleteTrade={handleDeleteTrade}
            onOpenNewTrade={handleOpenNewTrade}
            onExportExcel={handleExportExcel}
            onExportPDF={handleExportPDF}
          />
        )}

        {/* TAB 3: NAZORAT & PRE-TRADE CHECKLIST */}
        {activeTab === 'checklist' && (
          <div className="space-y-6">
            {/* Daily Shield Monitor */}
            <DailyShieldWidget
              todayTradeCount={todayTradeCount}
              todayNetPnl={todayNetPnl}
              todayWins={todayWins}
              todayLosses={todayLosses}
              settings={settings}
            />

            {/* Pre-Trade Checklist & Status Banner */}
            <PreTradeChecklist
              items={checklistItems}
              settings={settings}
              todayTradeCount={todayTradeCount}
              todayNetPnl={todayNetPnl}
              onOpenTradeWithChecklist={handleOpenTradeWithChecklist}
            />

            {/* Quick Recent Trades List */}
            <div className="bg-[#0b101b] border border-slate-800/80 rounded-3xl p-5 sm:p-6 backdrop-blur-md shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    Oxirgi Qayd Etilgan Sdelkalar ({activeAccount.name})
                  </h3>
                  <p className="text-xs text-slate-400">Jurnalga kiritilgan eng so‘nggi savdo amallari</p>
                </div>
                <button
                  onClick={() => setActiveTab('notion')}
                  className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
                >
                  <span>Notion jadvalida ko‘rish</span>
                  <span>→</span>
                </button>
              </div>

              <div className="divide-y divide-slate-800/60 mt-2">
                {activeTrades.slice(0, 5).map((tr) => (
                  <div
                    key={tr.id}
                    onClick={() => setSelectedTradeForDetail(tr)}
                    className="py-3 flex items-center justify-between hover:bg-slate-900/60 px-2 rounded-xl cursor-pointer transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <span className="font-mono font-bold text-white text-xs px-2 py-1 bg-slate-800 rounded-lg">
                        {tr.instrument}
                      </span>
                      <span className={`text-xs font-semibold ${tr.direction === 'Long' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {tr.direction}
                      </span>
                      <span className="text-xs text-slate-400 font-mono hidden sm:inline">
                        {tr.date} • {tr.time}
                      </span>
                    </div>

                    <div className="flex items-center space-x-4">
                      <span className="text-xs font-mono text-slate-400 hidden sm:inline">
                        Ball: {tr.checklist_score}/{tr.checklist_total}
                      </span>
                      <span className={`text-sm font-mono font-bold ${tr.net_pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {tr.net_pnl >= 0 ? '+' : ''}${tr.net_pnl.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: STATISTIKA & TRAILING DRAWDOWN GRAFIGI */}
        {activeTab === 'analytics' && (
          <AnalyticsCharts
            trades={activeTrades}
            settings={settings}
            initialBalance={activeInitialBalance}
            trailingDrawdown={activeAccount.trailing_drawdown_amount}
            accountName={activeAccount.name}
            drawdownType={activeAccount.drawdown_type}
            marketType={activeAccount.market_type}
            firm={activeAccount.firm}
          />
        )}

      </main>

      {/* Slide-over Trade Detail Drawer */}
      <TradeDetailDrawer
        trade={selectedTradeForDetail}
        isOpen={Boolean(selectedTradeForDetail)}
        onClose={() => setSelectedTradeForDetail(null)}
        onEdit={handleEditTrade}
        onDelete={handleDeleteTrade}
        onUpdateLink={handleUpdateLink}
      />

      {/* New / Edit Trade Modal with all Notion fields & checkboxes */}
      <NewTradeModal
        isOpen={isNewTradeModalOpen}
        onClose={() => setIsNewTradeModalOpen(false)}
        onSave={handleSaveTrade}
        editTrade={editingTrade}
        accounts={visibleAccounts}
        activeAccountId={activeAccount.id}
        prefillChecklistScore={prefillChecklistScore}
        prefillChecklistTotal={prefillChecklistTotal}
        prefillSessionSweep={prefillSessionSweep}
        checklistItems={checklistItems}
        strategyType={settings.strategy_type}
        strategyName={settings.strategy_name}
      />

      {/* First-time Account Setup Wizard for new Google / registered users */}
      <AccountOnboardingModal
        isOpen={visibleAccounts.length === 0}
        currentUser={currentUser}
        onCreateAccount={handleAddAccount}
        onLogout={handleLogout}
      />

      {/* Prop Account Manager Modal */}
      <PropAccountModal
        isOpen={isPropModalOpen}
        onClose={() => setIsPropModalOpen(false)}
        accounts={visibleAccounts}
        activeAccountId={activeAccount.id}
        currentUser={currentUser}
        onSelectAccount={handleSelectAccount}
        onAddAccount={handleAddAccount}
        onDeleteAccount={handleDeleteAccount}
        allTrades={userTrades}
      />

      {/* User Profile Editor Modal */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentUser={currentUser}
        onSaveProfile={handleSaveProfile}
      />

      {/* Settings & Supabase Modal */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        settings={settings}
        checklistItems={checklistItems}
        onSaveSettings={handleSaveSettings}
        onSaveChecklistItems={handleSaveChecklistItems}
        onResetDemo={handleResetDemo}
        canManageSupabase={isOwnerAccount}
        pendingSyncCount={pendingSyncCount}
        onExportBackup={handleExportFullBackup}
        onRestoreBackup={handleRestoreFullBackup}
        onSyncNow={handleManualSyncNow}
      />

      {/* Footer in Uzbek */}
      <footer className="border-t border-slate-900 bg-[#070b14] py-6 mt-12 text-xs text-slate-500 text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 TradeRank. {activeAccount.name} bo‘yicha {activeTrades.length} ta sdelka va risk nazorati.</p>
          <div className="flex items-center gap-4">
            <button onClick={handleExportExcel} className="hover:text-emerald-400 flex items-center gap-1">
              <Download className="w-3.5 h-3.5" /> CSV (.csv)
            </button>
            <button onClick={handleExportPDF} className="hover:text-rose-400 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5" /> PDF (.pdf)
            </button>
            <button onClick={() => setIsPropModalOpen(true)} className="hover:text-cyan-400">
              Prop Hisoblar
            </button>
            {isOwnerAccount && (
              <button onClick={() => setIsSettingsModalOpen(true)} className="hover:text-slate-300">
                Supabase Sozlamalari
              </button>
            )}
          </div>
        </div>
      </footer>

    </div>
  );
}

export default App;
