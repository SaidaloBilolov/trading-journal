import React, { useState, useMemo } from 'react';
import {
  Search,
  Download,
  FileText,
  ExternalLink,
  Trash2,
  Edit3,
  ArrowUpRight,
  ArrowDownRight,
  Image as ImageIcon,
  Share2,
  Columns3,
  LayoutList,
} from 'lucide-react';
import { Trade, PropAccount, DisciplineChallengeGoal } from '../types/journal';
import { calculateDisciplineGamification, evaluateTradeReward } from '../utils/disciplineGamification';
import { useLanguage } from '../contexts/LanguageContext';
import { getEffectiveTradeTimes, evaluateMacroEntry } from '../utils/macroTime';

interface NotionJournalTableProps {
  trades: Trade[];
  initialBalance?: number;
  accounts?: PropAccount[];
  challengeGoal?: DisciplineChallengeGoal;
  onSelectTrade: (trade: Trade) => void;
  onEditTrade: (trade: Trade) => void;
  onDeleteTrade: (id: string) => void;
  onShareTrade?: (trade: Trade) => void;
  onOpenNewTrade: () => void;
  onExportExcel: () => void;
  onExportPDF: () => void;
}

const normalizeChartUrl = (raw?: string): string | null => {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.includes('.')) return `https://${trimmed}`;
  return null;
};

export const NotionJournalTable: React.FC<NotionJournalTableProps> = ({
  trades,
  initialBalance = 50000,
  accounts,
  challengeGoal,
  onSelectTrade,
  onEditTrade,
  onDeleteTrade,
  onShareTrade,
  onExportExcel,
  onExportPDF,
}) => {
  const { tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<'ALL' | 'PROFIT' | 'LOSS' | 'BE' | 'CHART'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPair, setSelectedPair] = useState<string>('ALL');
  const [viewDensity, setViewDensity] = useState<'clean' | 'full'>('clean');

  const pairsList = useMemo(() => {
    return Array.from(new Set(trades.map((t) => t.instrument))).filter(Boolean);
  }, [trades]);

  // Chronological order number map so newest/oldest trades show tidy #1, #2, ... instead of raw timestamps
  const orderNumberMap = useMemo(() => {
    const chrono = [...trades].sort(
      (a, b) =>
        new Date(`${a.date}T${a.time || '12:00'}`).getTime() -
        new Date(`${b.date}T${b.time || '12:00'}`).getTime()
    );
    const map = new Map<string, number>();
    chrono.forEach((t, i) => map.set(t.id, i + 1));
    return map;
  }, [trades]);

  const filteredTrades = useMemo(() => {
    return trades.filter((trade) => {
      if (activeTab === 'PROFIT' && trade.net_pnl <= 0) return false;
      if (activeTab === 'LOSS' && trade.net_pnl >= 0) return false;
      if (activeTab === 'BE' && trade.net_pnl !== 0) return false;
      if (
        activeTab === 'CHART' &&
        !trade.chart_url &&
        !trade.before_photo &&
        !trade.in_trade_photo &&
        !trade.after_photo &&
        !trade.smt_nq &&
        !trade.smt_es
      ) {
        return false;
      }

      if (selectedPair !== 'ALL' && trade.instrument !== selectedPair) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          trade.instrument.toLowerCase().includes(q) ||
          trade.notes.toLowerCase().includes(q) ||
          (trade.entry_reason && trade.entry_reason.toLowerCase().includes(q)) ||
          (trade.sl_reason && trade.sl_reason.toLowerCase().includes(q)) ||
          (trade.chart_url && trade.chart_url.toLowerCase().includes(q));
        if (!match) return false;
      }

      return true;
    });
  }, [trades, activeTab, selectedPair, searchQuery]);

  const renderPairBadge = (sym: string) => {
    if (sym.includes('NAS') || sym.includes('MNQ') || sym.includes('NQ')) {
      return (
        <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-[#3b2d54] text-[#d8b4fe]">
          {sym}
        </span>
      );
    }
    if (sym.includes('MGC') || sym.includes('GC') || sym.includes('XAU')) {
      return (
        <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-[#423223] text-[#fed7aa]">
          {sym}
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-[#1e293b] text-[#cbd5e1]">
        {sym}
      </span>
    );
  };

  const getChartChips = (t: Trade) => {
    const rawList: Array<{ label: string; url: string | null }> = [
      { label: 'Before', url: normalizeChartUrl(t.before_photo) },
      { label: 'In', url: normalizeChartUrl(t.in_trade_photo) },
      { label: 'After', url: normalizeChartUrl(t.after_photo) },
      { label: 'Asosiy', url: normalizeChartUrl(t.chart_url) },
      { label: 'NQ', url: normalizeChartUrl(t.smt_nq) },
      { label: 'ES', url: normalizeChartUrl(t.smt_es) },
    ];
    const seen = new Set<string>();
    return rawList.filter((item): item is { label: string; url: string } => {
      if (!item.url || seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    });
  };

  const summaryStats = useMemo(() => {
    const count = filteredTrades.length;
    const winList = filteredTrades.filter((t) => t.net_pnl > 0);
    const lossList = filteredTrades.filter((t) => t.net_pnl < 0);
    const net = filteredTrades.reduce((acc, t) => acc + t.net_pnl, 0);
    const grossWin = winList.reduce((acc, t) => acc + t.net_pnl, 0);
    const grossLoss = Math.abs(lossList.reduce((acc, t) => acc + t.net_pnl, 0));
    const pf = grossLoss > 0 ? (grossWin / grossLoss).toFixed(2) : grossWin > 0 ? 'MAX' : '0.00';
    const wr = count > 0 ? ((winList.length / count) * 100).toFixed(1) : '0.0';
    const roi = ((net / (initialBalance || 50000)) * 100).toFixed(2);
    const gam = calculateDisciplineGamification(filteredTrades, challengeGoal);
    return { count, wins: winList.length, losses: lossList.length, net, pf, wr, roi, gam };
  }, [filteredTrades, initialBalance, challengeGoal]);

  return (
    <div className="space-y-4 font-sans">
      {/* Unified Clean Skymetrics Toolbar Card */}
      <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('ALL')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'ALL'
                  ? 'bg-slate-800 text-white font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <span>{tr('Barchasi', 'Все', 'All')}</span>
              <span className="text-[10px] font-mono text-slate-400">{trades.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('PROFIT')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'PROFIT'
                  ? 'bg-emerald-500/15 text-emerald-400 font-semibold'
                  : 'text-slate-400 hover:text-emerald-400 hover:bg-slate-900'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
              <span>{tr('Foyda', 'Профит', 'Profit')} ({trades.filter((t) => t.net_pnl > 0).length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('LOSS')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'LOSS'
                  ? 'bg-rose-500/15 text-rose-400 font-semibold'
                  : 'text-slate-400 hover:text-rose-400 hover:bg-slate-900'
              }`}
            >
              <ArrowDownRight className="w-3.5 h-3.5 text-rose-400" />
              <span>{tr('Zarar', 'Убыток', 'Loss')} ({trades.filter((t) => t.net_pnl < 0).length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('BE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'BE'
                  ? 'bg-slate-800 text-white font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <span>{tr('B/U', 'Б/У', 'BE')} ({trades.filter((t) => t.net_pnl === 0).length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('CHART')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === 'CHART'
                  ? 'bg-cyan-500/15 text-cyan-400 font-semibold'
                  : 'text-slate-400 hover:text-cyan-400 hover:bg-slate-900'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
              <span>
                {tr('Grafik', 'График', 'Chart')} (
                {
                  trades.filter((t) =>
                    Boolean(
                      t.chart_url ||
                        t.before_photo ||
                        t.in_trade_photo ||
                        t.after_photo ||
                        t.smt_nq ||
                        t.smt_es
                    )
                  ).length
                }
                )
              </span>
            </button>
          </div>

          {/* Search + Pair Filter + Compact/Full Toggle + Export */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={tr('Qidirish...', 'Поиск...', 'Search...')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#070b14] border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500/50"
              />
            </div>

            <select
              value={selectedPair}
              onChange={(e) => setSelectedPair(e.target.value)}
              className="bg-[#070b14] border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50 cursor-pointer"
            >
              <option value="ALL">{tr('Paralar', 'Пары', 'Pairs')} ({pairsList.length})</option>
              {pairsList.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>

            {/* Clean vs Full Column Density Switch */}
            <div className="flex items-center p-0.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px]">
              <button
                type="button"
                onClick={() => setViewDensity('clean')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  viewDensity === 'clean' ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400 hover:text-white'
                }`}
                title={tr('Ixcham toza ko‘rinish', 'Компактный вид', 'Compact clean view')}
              >
                <LayoutList className="w-3 h-3" />
                <span>{tr('Ixcham', 'Кратко', 'Clean')}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewDensity('full')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  viewDensity === 'full' ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400 hover:text-white'
                }`}
                title={tr('Barcha ustunlar (Notion)', 'Все колонки (Notion)', 'All columns')}
              >
                <Columns3 className="w-3 h-3" />
                <span>{tr('Batafsil', 'Подробно', 'Full')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onExportExcel}
              className="p-1.5 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 flex items-center gap-1 transition cursor-pointer"
              title={tr('CSV yuklab olish', 'Скачать CSV', 'Download CSV')}
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">CSV</span>
            </button>
            <button
              type="button"
              onClick={onExportPDF}
              className="p-1.5 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 flex items-center gap-1 transition cursor-pointer"
              title={tr('PDF Audit yuklab olish', 'Скачать PDF', 'Download PDF')}
            >
              <FileText className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Clean Table Card */}
      <div className="bg-[#0b101b] border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-[#070b14] text-[11px] font-medium text-slate-400 select-none whitespace-nowrap">
                <th className="py-3 px-4">{tr('Sdelka', 'Сделка', 'Order')}</th>
                <th className="py-3 px-3">{tr('Juftlik', 'Пара', 'Pair')}</th>
                <th className="py-3 px-3">{tr('Pozitsiya', 'Сторона', 'Side')}</th>
                <th className="py-3 px-3">{tr('Sana', 'Дата', 'Date')}</th>
                <th className="py-3 px-3 text-center">Risk / R:R</th>
                <th className="py-3 px-3 text-center">{tr('Intizom & XP', 'Дисциплина', 'Discipline')}</th>
                <th className="py-3 px-3">{tr('Trend', 'Тренд', 'HTF')}</th>
                <th className="py-3 px-3">{tr('Grafiklar', 'Графики', 'Charts')}</th>
                {viewDensity === 'full' && (
                  <>
                    <th className="py-3 px-3">{tr('Emotsiya', 'Эмоция', 'Emotion')}</th>
                    <th className="py-3 px-3">{tr('Sessiya', 'Сессия', 'Session')}</th>
                    <th className="py-3 px-3 min-w-[160px]">{tr('Kirish sababi', 'Причина входа', 'Entry reason')}</th>
                    <th className="py-3 px-3 min-w-[150px]">{tr('Stop Loss sababi', 'Причина SL', 'SL reason')}</th>
                  </>
                )}
                <th className="py-3 px-4 text-right">{tr('Natija', 'Итог', 'Net P&L')}</th>
                <th className="py-3 px-3 text-center">{tr('Amal', 'Действия', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTrades.length === 0 ? (
                <tr>
                  <td colSpan={viewDensity === 'full' ? 14 : 10} className="py-12 text-center text-slate-400">
                    <p className="text-sm font-semibold text-white">{tr('Birorta ham sdelka topilmadi', 'Сделки не найдены', 'No trades found')}</p>
                    <p className="text-xs text-slate-400 mt-1">{tr('Filtrlarni o‘zgartiring yoki yangi sdelkani qayd eting', 'Измените фильтры или добавьте новую сделку', 'Adjust filters or log a new trade')}</p>
                  </td>
                </tr>
              ) : (
                filteredTrades.map((t) => {
                  const isWin = t.net_pnl > 0;
                  const isLoss = t.net_pnl < 0;
                  const followedRules = t.followed_rules !== undefined ? t.followed_rules : t.session_sweep;
                  const reward = evaluateTradeReward(t);
                  const orderNum = orderNumberMap.get(t.id) || 1;
                  const chartChips = getChartChips(t);
                  const tradeAcc = accounts?.find((a) => a.id === t.account_id);
                  const tradeBal = tradeAcc?.initial_balance || initialBalance || 50000;
                  const pctStr = `${t.net_pnl > 0 ? '+' : ''}${((t.net_pnl / tradeBal) * 100).toFixed(2)}%`;

                  const rawTrend = (t.htf_trend || 'Bullish').trim();
                  const lowerTrend = rawTrend.toLowerCase();
                  const cleanTrend = rawTrend.replace(/^[🟢🔴⚪🟡]\s*/u, '').trim() || 'Bullish';
                  const macroEval = evaluateMacroEntry(t.date, t.time, t.trading_session);

                  return (
                    <tr
                      key={t.id}
                      onClick={() => onSelectTrade(t)}
                      className="hover:bg-slate-900/60 transition-colors cursor-pointer group"
                    >
                      {/* Clean Sequential Order # */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono font-semibold text-slate-300 flex items-center justify-center group-hover:border-emerald-500/40 transition-colors">
                            #{orderNum}
                          </span>
                          <span className="font-medium text-white hidden sm:inline">Order #{orderNum}</span>
                        </div>
                      </td>

                      {/* Pair */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {renderPairBadge(t.instrument)}
                      </td>

                      {/* Side */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {t.direction === 'Long' ? (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#14382c] text-[#6ee7b7]">
                            Long
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#1e2f4d] text-[#93c5fd]">
                            Short
                          </span>
                        )}
                      </td>

                      {/* Date + Time + Macro Status */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-mono text-xs text-white leading-tight">{t.date}</div>
                        {(() => {
                          const eff = getEffectiveTradeTimes(t.date, t.time, t.trading_session);
                          if (!eff.uzbTimeStr) return null;
                          return (
                            <div className="space-y-1 mt-0.5">
                              <div
                                className="font-mono text-[10px] text-slate-400 flex items-center gap-1"
                                title={macroEval.longStatusUz}
                              >
                                <span>{eff.uzbTimeStr}</span>
                                <span>•</span>
                                <span className="text-emerald-400">
                                  {eff.nyTimeStr} {eff.tzLabel}
                                </span>
                              </div>
                              <span
                                title={macroEval.longStatusUz}
                                className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                                  macroEval.inMacro
                                    ? 'bg-[#17382d] text-[#86efac]'
                                    : macroEval.isNyOpenWindow
                                    ? 'bg-[#1c2c44] text-[#93c5fd]'
                                    : macroEval.sessionMismatch
                                    ? 'bg-[#423223] text-amber-400'
                                    : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {macroEval.inMacro
                                  ? `✓ Macro (${macroEval.uzbRange.replace(' UZB', '')})`
                                  : macroEval.isNyOpenWindow
                                  ? '9:30 Open'
                                  : macroEval.sessionMismatch
                                  ? '⚠ Vaqt ≠ Macro'
                                  : 'Macro emas'}
                              </span>
                            </div>
                          );
                        })()}
                      </td>

                      {/* Risk & R:R Unified */}
                      <td className="py-3 px-3 text-center whitespace-nowrap font-mono">
                        <span className="text-slate-300 text-xs">{t.risk_percent ?? 0.5}%</span>
                        <span className="text-slate-500 mx-1">•</span>
                        <span className={`text-xs font-semibold ${isWin ? 'text-emerald-400' : isLoss ? 'text-rose-400' : 'text-slate-400'}`}>
                          {t.rr_ratio !== undefined ? `${t.rr_ratio}R` : isWin ? '2R' : isLoss ? '-1R' : '0R'}
                        </span>
                      </td>

                      {/* Discipline & XP Unified Pill */}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          title={reward.description}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold font-mono ${
                            reward.type === 'ONE_GOOD_TRADE'
                              ? 'bg-[#17382d] text-[#86efac]'
                              : reward.type === 'GOOD_LOSS'
                              ? 'bg-[#423223] text-amber-400'
                              : 'bg-[#43232c] text-[#fca5a5]'
                          }`}
                        >
                          <span>{followedRules ? '✓' : '✕'}</span>
                          <span>{reward.xp > 0 ? `+${reward.xp}` : reward.xp} XP</span>
                        </span>
                      </td>

                      {/* HTF Trend */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium ${
                            lowerTrend.includes('bearish')
                              ? 'bg-[#43232c] text-[#fca5a5]'
                              : lowerTrend.includes('range') || lowerTrend.includes('choppy')
                              ? 'bg-slate-800 text-slate-300'
                              : 'bg-[#143327] text-[#86efac]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              lowerTrend.includes('bearish')
                                ? 'bg-rose-400'
                                : lowerTrend.includes('range') || lowerTrend.includes('choppy')
                                ? 'bg-slate-400'
                                : 'bg-emerald-400'
                            }`}
                          />
                          <span>{cleanTrend}</span>
                        </span>
                      </td>

                      {/* Compact Multi-Chart Link Pills (No raw URL truncation!) */}
                      <td className="py-3 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {chartChips.length > 0 ? (
                          <div className="flex items-center flex-wrap gap-1 max-w-[190px]">
                            {chartChips.map((chip) => (
                              <a
                                key={chip.label}
                                href={chip.url}
                                target="_blank"
                                rel="noreferrer"
                                className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-[#1c2c44] text-[#93c5fd] hover:opacity-80 transition"
                              >
                                {chip.label}
                              </a>
                            ))}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectTrade(t)}
                            className="text-[11px] text-slate-400 hover:text-emerald-400 cursor-pointer"
                          >
                            + {tr('Havola', 'Ссылка', 'Add link')}
                          </button>
                        )}
                      </td>

                      {/* Optional Extended Notion Columns when user toggles "Batafsil" */}
                      {viewDensity === 'full' && (
                        <>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#1c2c44] text-[#93c5fd]">
                              {t.mental_state || 'NO'}
                            </span>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-md text-[11px] bg-[#271d3d] text-[#c084fc]">
                                {t.trading_session || 'NY Session'}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                  macroEval.inMacro
                                    ? 'bg-[#17382d] text-[#86efac]'
                                    : macroEval.isNyOpenWindow
                                    ? 'bg-[#1c2c44] text-[#93c5fd]'
                                    : 'bg-[#43232c] text-[#fca5a5]'
                                }`}
                              >
                                {macroEval.inMacro ? '✓ ' : ''}
                                {macroEval.longStatusUz}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-300 max-w-[200px] truncate">
                            {t.entry_reason || t.notes || '-'}
                          </td>
                          <td className="py-3 px-3 text-slate-400 max-w-[180px] truncate">
                            {t.sl_reason || '-'}
                          </td>
                        </>
                      )}

                      {/* Net P&L ($ & %) */}
                      <td className="py-3 px-4 font-mono text-right whitespace-nowrap">
                        <div
                          className={`text-[13px] font-bold tabular-nums leading-tight ${
                            isWin ? 'text-emerald-400' : isLoss ? 'text-rose-400' : 'text-slate-400'
                          }`}
                        >
                          {isWin ? '+' : isLoss ? '-' : ''}${Math.abs(t.net_pnl).toFixed(2)}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">{pctStr}</div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          {onShareTrade && (
                            <button
                              type="button"
                              onClick={() => onShareTrade(t)}
                              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-emerald-400 transition cursor-pointer"
                              title={tr('Post / Story kartasi', 'Карточка Пост/Сторис', 'Share Card')}
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectTrade(t)}
                            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                            title={tr('Tafsilotlar', 'Подробнее', 'Details')}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditTrade(t)}
                            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-emerald-400 transition cursor-pointer"
                            title={tr('Tahrirlash', 'Редактировать', 'Edit')}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(tr('Bu sdelkani o‘chirmoqchimisiz?', 'Удалить эту сделку?', 'Delete this trade?'))) {
                                onDeleteTrade(t.id);
                              }
                            }}
                            className="p-1.5 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                            title={tr('O‘chirish', 'Удалить', 'Delete')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Clean Skymetrics Summary Footer */}
        <div className="py-3 px-4 sm:px-5 bg-[#070b14] border-t border-slate-800 text-xs text-slate-400 flex flex-col md:flex-row items-center justify-between gap-2.5">
          <div className="flex items-center gap-3">
            <span>
              {tr('Sdelkalar:', 'Сделок:', 'Trades:')} <strong className="text-white font-mono">{summaryStats.count}</strong>
            </span>
            <span>•</span>
            <span>
              Win Rate: <strong className="text-white font-mono">{summaryStats.wr}%</strong>{' '}
              <span className="font-mono text-[11px]">({summaryStats.wins}W / {summaryStats.losses}L)</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span
              className={`px-2.5 py-1 rounded-lg font-semibold ${
                summaryStats.gam.totalXp < 0 ? 'bg-[#43232c] text-[#fca5a5]' : 'bg-[#17382d] text-[#86efac]'
              }`}
            >
              {tr('Intizom:', 'Дисциплина:', 'Discipline:')} {summaryStats.gam.disciplineScore}% ({summaryStats.gam.totalXp > 0 ? `+${summaryStats.gam.totalXp}` : summaryStats.gam.totalXp} XP)
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 font-semibold">
              PF: <strong className="text-white">{summaryStats.pf}</strong>
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg font-bold ${
                summaryStats.net >= 0 ? 'bg-[#17382d] text-[#86efac]' : 'bg-[#43232c] text-[#fca5a5]'
              }`}
            >
              {summaryStats.net > 0 ? '+' : summaryStats.net < 0 ? '-' : ''}${Math.abs(summaryStats.net).toFixed(2)} ({Number(summaryStats.roi) >= 0 ? '+' : ''}{summaryStats.roi}%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
