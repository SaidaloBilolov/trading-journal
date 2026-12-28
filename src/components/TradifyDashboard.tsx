import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Flame, 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  Info, 
  Award, 
  Zap, 
  ArrowUpRight, 
  ArrowDownRight,
  ShieldCheck,
  Target,
  Sparkles,
  Plus,
  FileText,
  Download,
  Trophy,
  Star,
  Share2
} from 'lucide-react';
import { Trade, UserSettings } from '../types/journal';
import { calculateDisciplineGamification } from '../utils/disciplineGamification';
import { useLanguage, MONTH_NAMES } from '../contexts/LanguageContext';
import { CalendarShareCardModal } from './CalendarShareCardModal';

interface TradifyDashboardProps {
  trades: Trade[];
  settings: UserSettings;
  onSelectTrade: (trade: Trade) => void;
  accountName?: string;
  onAddTrade?: () => void;
  onExportPDF?: () => void;
  onExportExcel?: () => void;
  onNavigateToGamification?: () => void;
  monthlyGoal?: number;
  userName?: string;
  userAvatar?: string;
  initialBalance?: number;
  currentBalance?: number;
  peakBalance?: number;
  drawdownLimit?: number;
  remainingBuffer?: number;
  drawdownAmount?: number;
  isStaticDD?: boolean;
  todayNetPnl?: number;
  todayTradeCount?: number;
}

export const TradifyDashboard: React.FC<TradifyDashboardProps> = ({
  trades,
  settings,
  onSelectTrade,
  accountName,
  onAddTrade,
  onExportPDF,
  onExportExcel,
  onNavigateToGamification,
  monthlyGoal = 0,
  userName,
  userAvatar,
  initialBalance = settings.initial_balance || 50000,
  currentBalance,
  peakBalance,
  drawdownLimit,
  remainingBuffer,
  drawdownAmount,
  isStaticDD = false,
  todayNetPnl = 0,
  todayTradeCount = 0,
}) => {
  const { tr, lang } = useLanguage();
  // Calendar month state: Always default to the current real-world month & year
  const [currentYear, setCurrentYear] = useState<number>(() => new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(() => new Date().getMonth());
  const [isCalendarShareOpen, setIsCalendarShareOpen] = useState(false);

  const todayDateStr = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const isViewingCurrentMonth = (() => {
    const d = new Date();
    return currentYear === d.getFullYear() && currentMonth === d.getMonth();
  })();

  const handleGoToToday = () => {
    const d = new Date();
    setCurrentYear(d.getFullYear());
    setCurrentMonth(d.getMonth());
  };

  const monthNames = MONTH_NAMES[lang];
  const weekdayLabels =
    lang === 'ru'
      ? ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
      : lang === 'en'
      ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      : ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];

  // Global calculations
  const totalTrades = trades.length;
  const wins = trades.filter((t) => t.net_pnl > 0);
  const losses = trades.filter((t) => t.net_pnl < 0);
  const breakevens = trades.filter((t) => t.net_pnl === 0);
  const totalNetPnl = trades.reduce((acc, t) => acc + t.net_pnl, 0);
  const winRate = totalTrades > 0 ? (wins.length / totalTrades) * 100 : 0;

  // Largest win & loss
  const largestWinTrade = useMemo(() => {
    if (wins.length === 0) return null;
    return [...wins].sort((a, b) => b.net_pnl - a.net_pnl)[0];
  }, [wins]);

  const largestLossTrade = useMemo(() => {
    if (losses.length === 0) return null;
    return [...losses].sort((a, b) => a.net_pnl - b.net_pnl)[0];
  }, [losses]);

  // Profit Factor & Expectancy (Hisobdagi barcha sof yutuq va zararlar asosida)
  const sumGrossProfit = wins.reduce((acc, t) => acc + (t.net_pnl > 0 ? t.net_pnl : 0), 0);
  const sumGrossLoss = Math.abs(losses.reduce((acc, t) => acc + (t.net_pnl < 0 ? t.net_pnl : 0), 0));
  
  const profitFactor = useMemo(() => {
    if (totalTrades === 0) return '0.00';
    if (sumGrossLoss === 0) return sumGrossProfit > 0 ? 'MAX' : '0.00';
    return (sumGrossProfit / sumGrossLoss).toFixed(2);
  }, [totalTrades, sumGrossLoss, sumGrossProfit]);

  const avgWin = wins.length > 0 ? sumGrossProfit / wins.length : 0;
  const avgLoss = losses.length > 0 ? sumGrossLoss / losses.length : 0;
  const avgNetTrade = totalTrades > 0 ? totalNetPnl / totalTrades : 0;
  const tradeExpectancy = totalTrades > 0
    ? (wins.length / totalTrades) * avgWin - (losses.length / totalTrades) * avgLoss
    : 0;

  // Streaks calculation (100% dynamic from current active trades)
  const { currentDayStreak, isWinStreak, dayWinsCount, dayLossesCount, tradeStreak, isTradeWinStreak } = useMemo(() => {
    if (trades.length === 0) {
      return {
        currentDayStreak: 0,
        isWinStreak: true,
        dayWinsCount: 0,
        dayLossesCount: 0,
        tradeStreak: 0,
        isTradeWinStreak: true,
      };
    }

    const sorted = [...trades].sort(
      (a, b) => new Date(`${a.date}T${a.time || '12:00'}`).getTime() - new Date(`${b.date}T${b.time || '12:00'}`).getTime()
    );

    // Trade streak
    let tStreak = 0;
    const lastTradeWin = sorted[sorted.length - 1].net_pnl >= 0;
    for (let i = sorted.length - 1; i >= 0; i--) {
      const isW = sorted[i].net_pnl >= 0;
      if (isW === lastTradeWin) {
        tStreak++;
      } else {
        break;
      }
    }

    // Day streak
    const dayPnlMap = new Map<string, number>();
    sorted.forEach((t) => {
      dayPnlMap.set(t.date, (dayPnlMap.get(t.date) || 0) + t.net_pnl);
    });
    const dayDates = Array.from(dayPnlMap.keys()).sort();
    let dStreak = 0;
    let dWin = true;
    let totalGreenDays = 0;
    let totalRedDays = 0;

    dayPnlMap.forEach((pnl) => {
      if (pnl > 0) totalGreenDays++;
      else if (pnl < 0) totalRedDays++;
    });

    if (dayDates.length > 0) {
      const lastDayPnl = dayPnlMap.get(dayDates[dayDates.length - 1]) || 0;
      dWin = lastDayPnl >= 0;
      for (let i = dayDates.length - 1; i >= 0; i--) {
        const pnl = dayPnlMap.get(dayDates[i]) || 0;
        const isW = pnl >= 0;
        if (isW === dWin) {
          dStreak++;
        } else {
          break;
        }
      }
    }

    return {
      currentDayStreak: dStreak,
      isWinStreak: dWin,
      dayWinsCount: totalGreenDays,
      dayLossesCount: totalRedDays,
      tradeStreak: tStreak,
      isTradeWinStreak: lastTradeWin,
    };
  }, [trades]);

  // Daily map of P&L and trade count
  const dailyDataMap = useMemo(() => {
    const map = new Map<string, { pnl: number; count: number; trades: Trade[] }>();
    trades.forEach((t) => {
      const existing = map.get(t.date) || { pnl: 0, count: 0, trades: [] };
      existing.pnl += t.net_pnl;
      existing.count += 1;
      existing.trades.push(t);
      map.set(t.date, existing);
    });
    return map;
  }, [trades]);

  // Calendar generation for currentMonth and currentYear
  const calendarWeeks = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay(); // 0 is Sunday
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    const weeks: Array<{
      days: Array<{ dayNumber: number; dateStr: string; pnl: number; count: number; inMonth: boolean } | null>;
      weeklyPnl: number;
      weeklyCount: number;
    }> = [];

    let currentWeek: Array<{ dayNumber: number; dateStr: string; pnl: number; count: number; inMonth: boolean } | null> = [];
    let weekPnl = 0;
    let weekCount = 0;

    // Fill leading empty days
    for (let i = 0; i < firstDayOfMonth; i++) {
      currentWeek.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const mStr = String(currentMonth + 1).padStart(2, '0');
      const dStr = String(day).padStart(2, '0');
      const dateStr = `${currentYear}-${mStr}-${dStr}`;
      const dayData = dailyDataMap.get(dateStr);
      const pnl = dayData ? dayData.pnl : 0;
      const count = dayData ? dayData.count : 0;

      weekPnl += pnl;
      weekCount += count;

      currentWeek.push({
        dayNumber: day,
        dateStr,
        pnl,
        count,
        inMonth: true,
      });

      if (currentWeek.length === 7) {
        weeks.push({
          days: currentWeek,
          weeklyPnl: weekPnl,
          weeklyCount: weekCount,
        });
        currentWeek = [];
        weekPnl = 0;
        weekCount = 0;
      }
    }

    // Fill trailing empty days
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) {
        currentWeek.push(null);
      }
      weeks.push({
        days: currentWeek,
        weeklyPnl: weekPnl,
        weeklyCount: weekCount,
      });
    }

    return weeks;
  }, [currentYear, currentMonth, dailyDataMap]);

  // Monthly totals for active calendar month
  const monthlyMetrics = useMemo(() => {
    let mPnl = 0;
    let mTrades = 0;
    let mWins = 0;
    let mLosses = 0;
    let mGrossProfit = 0;
    let mGrossLoss = 0;
    let greenDays = 0;
    let redDays = 0;

    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(currentMonth + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      const dateStr = `${currentYear}-${mStr}-${dStr}`;
      const dayData = dailyDataMap.get(dateStr);
      if (dayData && dayData.count > 0) {
        mPnl += dayData.pnl;
        mTrades += dayData.count;
        dayData.trades.forEach((trItem) => {
          if (trItem.net_pnl > 0) {
            mWins++;
            mGrossProfit += trItem.net_pnl;
          } else if (trItem.net_pnl < 0) {
            mLosses++;
            mGrossLoss += Math.abs(trItem.net_pnl);
          }
        });
        if (dayData.pnl >= 0) greenDays++;
        else redDays++;
      }
    }

    const mProfitFactor =
      mTrades === 0 ? '0.00' : mGrossLoss === 0 ? (mGrossProfit > 0 ? 'MAX' : '0.00') : (mGrossProfit / mGrossLoss).toFixed(2);

    return { mPnl, mTrades, mWins, mLosses, mProfitFactor, greenDays, redDays };
  }, [currentYear, currentMonth, dailyDataMap]);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // Gamification & Discipline metrics + FundingPips-style Diamond Radar Score
  const gamification = useMemo(() => calculateDisciplineGamification(trades), [trades]);

  const effectiveBalance = currentBalance ?? initialBalance + totalNetPnl;
  const effectivePeak = peakBalance ?? Math.max(initialBalance, effectiveBalance);
  const ddAmt = drawdownAmount ?? (isStaticDD ? 1000 : 2000);
  const ddLim = drawdownLimit ?? (isStaticDD ? initialBalance - ddAmt : effectivePeak - ddAmt);
  const safeBuffer = remainingBuffer ?? Math.max(0, effectiveBalance - ddLim);
  const bufferPct = ddAmt > 0 ? Math.min(100, Math.max(4, (safeBuffer / ddAmt) * 100)) : 100;
  const balanceGrowthPct =
    initialBalance > 0
      ? Math.min(100, Math.max(8, ((effectiveBalance - ddLim) / Math.max(1, effectivePeak - ddLim)) * 100))
      : 50;

  // Radar vertices (0.15 .. 1.0) for Consistency (top), SL Usage (right), WR (bottom), RR (left)
  const slUsedCount = trades.filter((t) => (t.stop_loss && t.stop_loss > 0) || t.risk_shield_ok || t.followed_rules).length;
  const slUsageRatio = totalTrades > 0 ? slUsedCount / totalTrades : 0.5;
  const consistencyRatio = totalTrades > 0 ? gamification.disciplineScore / 100 : 0.5;
  const wrRatio = totalTrades > 0 ? winRate / 100 : 0.5;
  const avgRrPositive = useMemo(() => {
    const validRrs = trades.filter((t) => (t.rr_ratio || 0) > 0).map((t) => t.rr_ratio || 0);
    if (validRrs.length === 0) return avgLoss > 0 ? avgWin / avgLoss : 1;
    return validRrs.reduce((a, b) => a + b, 0) / validRrs.length;
  }, [trades, avgWin, avgLoss]);
  const rrRatioNorm = totalTrades > 0 ? Math.min(1, avgRrPositive / 3) : 0.5;

  const radarScore =
    totalTrades > 0
      ? ((consistencyRatio * 0.35 + slUsageRatio * 0.25 + wrRatio * 0.2 + rrRatioNorm * 0.2) * 100).toFixed(2)
      : '0.00';

  const rScale = 52;
  const cx = 75;
  const cy = 70;
  const clampR = (val: number) => Math.max(0.14, Math.min(1, val)) * rScale;
  const radarPolyPoints = [
    `${cx},${cy - clampR(consistencyRatio)}`,
    `${cx + clampR(slUsageRatio)},${cy}`,
    `${cx},${cy + clampR(wrRatio)}`,
    `${cx - clampR(rrRatioNorm)},${cy}`,
  ].join(' ');

  return (
    <div className="space-y-6">

      {/* ⭐ 0. MODERN FINTECH BENTO OVERVIEW STRIP (4 Sleek Cards) ⭐ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-[#0b101d]/90 border border-white/[0.08] hover:border-emerald-500/30 transition-colors rounded-2xl p-4 shadow-lg">
          <span className="text-[11px] font-medium text-slate-400 block">
            {tr('Joriy Balans', 'Текущий баланс', 'Current Balance')}
          </span>
          <div className="text-xl sm:text-2xl font-extrabold text-white tabular-nums mt-1">
            ${effectiveBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">
            {tr('Boshlang‘ich:', 'Старт:', 'Start:')} ${initialBalance.toLocaleString('en-US')}
          </span>
        </div>

        <div className="bg-[#0b101d]/90 border border-white/[0.08] hover:border-emerald-500/30 transition-colors rounded-2xl p-4 shadow-lg">
          <span className="text-[11px] font-medium text-slate-400 block">
            {tr('Umumiy Sof Foyda', 'Общая прибыль', 'Total Net P&L')}
          </span>
          <div className={`text-xl sm:text-2xl font-extrabold tabular-nums mt-1 ${
            totalNetPnl > 0 ? 'text-emerald-400' : totalNetPnl < 0 ? 'text-rose-400' : 'text-white'
          }`}>
            {totalNetPnl > 0 ? '+' : totalNetPnl < 0 ? '-' : ''}${Math.abs(totalNetPnl).toFixed(2)}
          </div>
          <span className={`text-[11px] font-semibold mt-0.5 block tabular-nums ${totalNetPnl >= 0 ? 'text-emerald-400/90' : 'text-rose-400/90'}`}>
            {initialBalance > 0 ? `${((totalNetPnl / initialBalance) * 100) >= 0 ? '+' : ''}${((totalNetPnl / initialBalance) * 100).toFixed(2)}% ROI` : '0.00%'}
          </span>
        </div>

        <div className="bg-[#0b101d]/90 border border-white/[0.08] hover:border-cyan-500/30 transition-colors rounded-2xl p-4 shadow-lg">
          <span className="text-[11px] font-medium text-slate-400 block">
            {tr('Bugungi Natija', 'Итог за сегодня', "Today's P&L")}
          </span>
          <div className={`text-xl sm:text-2xl font-extrabold tabular-nums mt-1 ${
            todayNetPnl > 0 ? 'text-emerald-400' : todayNetPnl < 0 ? 'text-rose-400' : 'text-white'
          }`}>
            {todayNetPnl > 0 ? '+' : todayNetPnl < 0 ? '-' : ''}${Math.abs(todayNetPnl).toFixed(2)}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">
            {todayTradeCount} {tr('ta sdelka bugun', 'сделок сегодня', 'trades today')}
          </span>
        </div>

        <div className="bg-[#0b101d]/90 border border-white/[0.08] hover:border-amber-500/30 transition-colors rounded-2xl p-4 shadow-lg">
          <span className="text-[11px] font-medium text-slate-400 block">
            {tr('Intizom & Daraja', 'Дисциплина и ранг', 'Discipline & Rank')}
          </span>
          <div className="text-xl sm:text-2xl font-extrabold text-white tabular-nums mt-1 flex items-center gap-1.5">
            <span>{gamification.currentRank.badgeIcon}</span>
            <span>{gamification.disciplineScore}%</span>
          </div>
          <span className="text-[11px] text-amber-400 font-semibold mt-0.5 block">
            LVL {gamification.currentRank.level} • {gamification.totalXp > 0 ? `+${gamification.totalXp}` : gamification.totalXp} XP
          </span>
        </div>
      </div>

      {/* ⭐ ULTRA-MODERN 2-COLUMN BENTO HERO: EDGE RADAR (LEFT) & RISK SHIELD (RIGHT) ⭐ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Cyber Glass Edge Score & Execution Radar */}
        <div
          onClick={onNavigateToGamification}
          className="relative overflow-hidden bg-gradient-to-br from-[#0c1424] via-[#0e192d] to-[#080d18] border border-emerald-500/25 hover:border-emerald-400/50 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 cursor-pointer group transition-all"
        >
          <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -right-16 w-48 h-48 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col justify-between h-full w-full sm:w-auto space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Edge Score
                </span>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
                  {gamification.currentRank.titleUz}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1.5 max-w-[230px]">
                {tr('Consistency, SL intizomi, Win Rate va R:R ko‘rsatkichi', 'Рейтинг по дисциплине, SL, Win Rate и R:R', 'Execution rating across Consistency, SL, WR & R:R')}
              </p>
            </div>

            <div>
              <div className="edge-score-value text-4xl font-extrabold bg-gradient-to-r from-white via-emerald-200 to-cyan-300 bg-clip-text text-transparent tabular-nums tracking-tight">
                {radarScore}
              </div>
              <span className="text-xs text-cyan-400 font-semibold mt-1 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                {tr('Intizom & XP markaziga o‘tish →', 'Открыть Дисциплину и XP →', 'Open Discipline & XP Hub →')}
              </span>
            </div>
          </div>

          {/* Diamond Radar SVG */}
          <div className="relative z-10 shrink-0">
            <svg viewBox="0 0 150 140" className="w-44 h-40">
              {[1, 0.75, 0.5, 0.25].map((scale) => {
                const r = rScale * scale;
                return (
                  <polygon
                    key={scale}
                    points={`${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.2)"
                    strokeWidth="1"
                  />
                );
              })}
              <line x1={cx} y1={cy - rScale} x2={cx} y2={cy + rScale} stroke="rgba(148,163,184,0.18)" strokeWidth="1" />
              <line x1={cx - rScale} y1={cy} x2={cx + rScale} y2={cy} stroke="rgba(148,163,184,0.18)" strokeWidth="1" />

              <polygon
                points={radarPolyPoints}
                fill="rgba(16, 185, 129, 0.22)"
                stroke="#34d399"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {[
                [cx, cy - clampR(consistencyRatio)],
                [cx + clampR(slUsageRatio), cy],
                [cx, cy + clampR(wrRatio)],
                [cx - clampR(rrRatioNorm), cy],
              ].map(([px, py], i) => (
                <circle key={i} cx={px} cy={py} r="3.5" fill="#34d399" />
              ))}

              <text x={cx} y={11} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="600">Consistency</text>
              <text x={cx + rScale + 6} y={cy + 3} textAnchor="start" fill="#cbd5e1" fontSize="9.5" fontWeight="600">SL</text>
              <text x={cx} y={135} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="600">WR</text>
              <text x={cx - rScale - 6} y={cy + 3} textAnchor="end" fill="#cbd5e1" fontSize="9.5" fontWeight="600">RR</text>
            </svg>
          </div>
        </div>

        {/* Right: Balance, Drawdown Buffer & Quick Actions Card */}
        <div className="bg-[#0b101d]/90 border border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col justify-between space-y-4">
          {/* Balance Progress */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-slate-400 font-semibold">{tr('Balans Dinamikasi', 'Динамика баланса', 'Balance Trajectory')}</span>
              <span className="text-base sm:text-lg font-extrabold text-white tabular-nums">
                ${effectiveBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-900 border border-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${balanceGrowthPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5 tabular-nums">
              <span>{tr('Sliv chegarasi', 'Лимит просадки', 'Drawdown Limit')}: <strong className="text-rose-400">${ddLim.toLocaleString('en-US', { maximumFractionDigits: 0 })}</strong></span>
              <span>
                {tr('Pik:', 'Пик:', 'Peak:')} ${effectivePeak.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Safe Drawdown Buffer Progress */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-slate-400 font-semibold">
                {isStaticDD ? tr('Statik Bufer', 'Статик Буфер', 'Static Buffer') : tr('Trailing Bufer', 'Trailing Буфер', 'Trailing Buffer')}
              </span>
              <span className={`text-base sm:text-lg font-extrabold tabular-nums ${bufferPct <= 25 ? 'text-rose-400' : 'text-emerald-400'}`}>
                ${safeBuffer.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-900 border border-white/[0.08] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  bufferPct <= 25 ? 'bg-rose-500' : bufferPct <= 50 ? 'bg-amber-400' : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                }`}
                style={{ width: `${bufferPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
              <span>{tr('Seriya:', 'Серия:', 'Clean Streak:')} <strong className="text-white">{gamification.streakNoBreach}</strong></span>
              <div className="flex items-center gap-2.5">
                {onAddTrade && (
                  <button onClick={onAddTrade} className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold hover:bg-emerald-500/25 transition cursor-pointer">
                    + {tr('Sdelka', 'Сделка', 'Trade')}
                  </button>
                )}
                {onExportPDF && (
                  <button onClick={onExportPDF} className="px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 font-semibold transition cursor-pointer">
                    PDF
                  </button>
                )}
                {onExportExcel && (
                  <button onClick={onExportExcel} className="px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 font-semibold transition cursor-pointer">
                    CSV
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 🏆 COMPACT DISCIPLINE PROGRESS BANNER 🏆 */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0b1222] via-[#0e172a] to-[#080d1a] border border-white/[0.09] rounded-2xl p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-xl shrink-0">
              {gamification.currentRank.badgeIcon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                  Level {gamification.currentRank.level}
                </span>
                <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                  {gamification.currentRank.titleUz}
                </h3>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {tr(
                  'Miyani puldan ($ PnL) emas, 100% intizomli harakatdan dopamin olishga o‘rgatamiz! (One Good Trade)',
                  'Учимся получать мотивацию не от денег ($), а от 100% дисциплины! (One Good Trade)',
                  'Train your brain to reward 100% rule execution over P&L ($)!'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onNavigateToGamification && (
              <button
                onClick={onNavigateToGamification}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 font-bold text-xs transition cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span>{tr('Intizom & XP →', 'Дисциплина и XP →', 'Discipline & XP →')}</span>
              </button>
            )}
            {onAddTrade && (
              <button
                onClick={onAddTrade}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{tr('+ Sdelka', '+ Сделка', '+ Trade')}</span>
              </button>
            )}
          </div>
        </div>

        {/* 3 Discipline Cards Grid */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-3">
          
          {/* Card 1: DISCIPLINE SCORE */}
          <div className="p-4 rounded-xl bg-[#070b14]/85 border border-white/[0.07] hover:border-emerald-400/25 transition-colors flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span className="font-semibold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> {tr('DISCIPLINE SCORE', 'ИНДЕКС ДИСЦИПЛИНЫ', 'DISCIPLINE SCORE')}
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                {gamification.perfectTradesCount + gamification.goodLossCount} / {trades.length}
              </span>
            </div>
            <div className="my-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white font-mono tracking-tight">
                {gamification.disciplineScore}%
              </span>
              <span className="text-xs text-emerald-400 font-medium">{tr('intizom ko‘rsatkichi', 'уровень дисциплины', 'discipline rate')}</span>
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-2 border-t border-slate-800/80">
              <span>One Good Trade: <strong className="text-emerald-400">{gamification.perfectTradesCount}</strong></span>
              <span>Good Loss: <strong className="text-amber-400">{gamification.goodLossCount}</strong></span>
            </div>
          </div>

          {/* Card 2: CURRENT STREAK (No-Breach Streak) */}
          <div className="p-4 rounded-xl bg-[#070b14]/85 border border-white/[0.07] hover:border-amber-400/25 transition-colors flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span className="font-semibold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-500 fill-amber-500" /> CURRENT STREAK
              </span>
              <span className="text-[10px] font-mono text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                NO-BREACH
              </span>
            </div>
            <div className="my-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white font-mono tracking-tight flex items-center gap-1.5">
                {gamification.streakNoBreach} <span className="text-lg font-normal text-slate-300">{tr('sdelka', 'сделок', 'trades')}</span>
                {gamification.streakNoBreach > 0 && <Flame className="w-6 h-6 text-amber-500 fill-amber-500 animate-pulse" />}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-2 border-t border-slate-800/80">
              <span>{tr('Qoida buzilishi:', 'Нарушения:', 'Breaches:')} <strong className="text-rose-400">{gamification.breachCount}</strong></span>
              <span className="text-emerald-400 font-semibold">{gamification.streakNoBreach >= 5 ? tr('🔥 Super Intizom!', '🔥 Супер дисциплина!', '🔥 Super Streak!') : tr('Intizomni saqlang', 'Держите дисциплину', 'Stay disciplined')}</span>
            </div>
          </div>

          {/* Card 3: TRADER RANK & XP */}
          <div className="p-4 rounded-xl bg-[#070b14]/85 border border-white/[0.07] hover:border-cyan-400/25 transition-colors flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span className="font-semibold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Sparkles className={`w-4 h-4 ${gamification.totalXp < 0 ? 'text-rose-400' : 'text-cyan-400'}`} /> TRADER RANK & XP
              </span>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                gamification.totalXp < 0
                  ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                  : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
              }`}>
                {gamification.totalXp > 0 ? `+${gamification.totalXp}` : gamification.totalXp} XP
              </span>
            </div>
            <div className="my-2">
              <div className="flex items-center justify-between text-xs font-mono mb-1">
                <span className="text-white font-bold">
                  {gamification.totalXp < 0 ? tr('⚠️ Intizom Qarzi', '⚠️ Долг дисциплины', '⚠️ Discipline Debt') : gamification.currentRank.titleUz}
                </span>
                <span className={`text-[10px] ${gamification.totalXp < 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                  {gamification.totalXp < 0 ? `${Math.abs(gamification.totalXp)} XP ${tr('qarz', 'долг', 'debt')}` : `${gamification.levelProgressPct}%`}
                </span>
              </div>
              {/* Progress Bar */}
              <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                {gamification.totalXp < 0 ? (
                  <div
                    className="h-full bg-gradient-to-r from-rose-600 to-amber-500 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(10, Math.round((Math.abs(gamification.totalXp) / 1000) * 100)))}%` }}
                  />
                ) : (
                  <div 
                    className="h-full bg-gradient-to-r from-cyan-500 via-emerald-400 to-emerald-500 rounded-full transition-all duration-500" 
                    style={{ width: `${gamification.levelProgressPct}%` }}
                  />
                )}
              </div>
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-2 border-t border-slate-800/80">
              <span>{gamification.nextRank ? `${tr('Keyingi:', 'Далее:', 'Next:')} ${gamification.nextRank.badgeIcon} ${gamification.nextRank.titleUz}` : tr('Maksimal daraja!', 'Макс. уровень!', 'Max rank!')}</span>
              <span className={`font-semibold ${gamification.totalXp < 0 ? 'text-amber-400' : 'text-cyan-400'}`}>
                {gamification.nextRank ? `${gamification.nextRank.minXp - gamification.totalXp} XP ${tr('qoldi', 'осталось', 'left')}` : '💎 Master'}
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* ⭐ 1. TRADIFY HERO KPI METRICS ⭐ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Trade Win Rate Semicircular Gauge */}
        <div className="bg-[#0a0f1d]/95 border border-white/[0.08] hover:border-white/[0.15] transition-colors rounded-2xl p-5 shadow-[0_12px_36px_-15px_rgba(0,0,0,0.8)] relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold uppercase tracking-wider text-[11px] text-slate-400">Trade Win</span>
            <Info className="w-3.5 h-3.5 text-slate-500 hover:text-slate-300 cursor-pointer" />
          </div>

          {/* Semicircle Gauge visual */}
          <div className="relative flex flex-col items-center justify-center my-2">
            <svg viewBox="0 0 100 55" className="w-36 h-20">
              {/* Background Arc (also represents Breakeven/Empty) */}
              <path
                d="M 10 50 A 40 40 0 0 1 90 50"
                fill="none"
                stroke="#1e293b"
                strokeWidth="10"
                strokeLinecap="round"
              />
              {/* Red Loss Arc (from right to left) */}
              {totalTrades > 0 && losses.length > 0 && (
                <path
                  d="M 90 50 A 40 40 0 0 0 10 50"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${(losses.length / totalTrades) * 125.66} 125.66`}
                />
              )}
              {/* Green Win Arc (from left to right) */}
              {totalTrades > 0 && wins.length > 0 && (
                <path
                  d="M 10 50 A 40 40 0 0 1 90 50"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${(wins.length / totalTrades) * 125.66} 125.66`}
                />
              )}
            </svg>
            <div className="absolute bottom-1 text-center">
              <span className="text-xl sm:text-2xl font-bold tracking-tight text-white font-mono">{winRate.toFixed(2)}%</span>
            </div>
          </div>

          {/* Counters below */}
          <div className="flex items-center justify-center gap-2 pt-2 border-t border-slate-800/80 text-[11px] font-mono">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/60 text-emerald-400 font-semibold border border-emerald-500/20">
              {wins.length} W
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-800/60 text-slate-400 font-semibold border border-slate-700/40">
              {breakevens.length} BE
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-rose-950/60 text-rose-400 font-semibold border border-rose-500/20">
              {losses.length} L
            </span>
          </div>
        </div>

        {/* Card 2: Profit Factor with Circular Ring */}
        <div className="bg-[#0a0f1d]/95 border border-white/[0.08] hover:border-white/[0.15] transition-colors rounded-2xl p-5 shadow-[0_12px_36px_-15px_rgba(0,0,0,0.8)] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold uppercase tracking-wider text-[11px] text-slate-400">Profit Factor</span>
            <Info className="w-3.5 h-3.5 text-slate-500 hover:text-slate-300 cursor-pointer" />
          </div>

          <div className="flex items-center justify-between my-2">
            <div>
              <div className="text-3xl font-bold tracking-tight text-white font-mono">{profitFactor}</div>
              <span className="text-[11px] text-slate-400 font-medium mt-1 block">{tr('Yutuq/Zarar nisbati', 'Соотношение прибыль/убыток', 'Profit / Loss Ratio')}</span>
            </div>
            
            {/* Donut progress ring */}
            <div className="relative w-12 h-12 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="3.5"
                />
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="3.5"
                  strokeDasharray={`${totalTrades > 0 && sumGrossProfit + sumGrossLoss > 0 ? ((sumGrossProfit / (sumGrossProfit + sumGrossLoss)) * 100).toFixed(0) : '0'}, 100`}
                />
              </svg>
              <div className="w-2 h-2 rounded-full bg-white shadow" />
            </div>
          </div>

          <div className="text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800/80 flex items-center justify-between">
            <span>{tr('Foyda:', 'Прибыль:', 'Profit:')} <strong className="text-emerald-400 font-semibold">${sumGrossProfit.toFixed(0)}</strong></span>
            <span>{tr('Zarar:', 'Убыток:', 'Loss:')} <strong className="text-rose-400 font-semibold">${sumGrossLoss.toFixed(0)}</strong></span>
          </div>
        </div>

        {/* Card 3: Trade Expectancy */}
        <div className="bg-[#0a0f1d]/95 border border-white/[0.08] hover:border-white/[0.15] transition-colors rounded-2xl p-5 shadow-[0_12px_36px_-15px_rgba(0,0,0,0.8)] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold uppercase tracking-wider text-[11px] text-slate-400">Trade Expectancy</span>
            <Info className="w-3.5 h-3.5 text-slate-500 hover:text-slate-300 cursor-pointer" />
          </div>

          <div className="my-2">
            <div className="text-3xl font-bold tracking-tight text-white tabular-nums">
              {totalTrades > 0 ? `${tradeExpectancy > 0 ? '+' : tradeExpectancy < 0 ? '-' : ''}$${Math.abs(tradeExpectancy).toFixed(2)}` : '$0.00'}
            </div>
            <span className="text-[11px] text-slate-400 font-medium mt-1 block">{tr('Bitta sdelkadan o‘rtacha kutilma', 'Мат. ожидание на сделку', 'Expected value per trade')}</span>
          </div>

          <div className="text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800/80 flex items-center justify-between">
            <span>{tr('O‘rtacha foyda:', 'Средняя прибыль:', 'Avg net trade:')}</span>
            <span className="text-emerald-400 font-semibold">
              {totalTrades > 0 ? (avgNetTrade >= 0 ? '+' : '-') + '$' + Math.abs(avgNetTrade).toFixed(2) : '$0.00'}
            </span>
          </div>
        </div>

        {/* Card 4: Avg Win/Loss Trade Split Bar */}
        <div className="bg-[#0a0f1d]/95 border border-white/[0.08] hover:border-white/[0.15] transition-colors rounded-2xl p-5 shadow-[0_12px_36px_-15px_rgba(0,0,0,0.8)] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold uppercase tracking-wider text-[11px] text-slate-400">Avg Win / Loss Trade</span>
            <Info className="w-3.5 h-3.5 text-slate-500 hover:text-slate-300 cursor-pointer" />
          </div>

          <div className="my-2">
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-mono">
              {totalTrades > 0 ? (avgWin - avgLoss >= 0 ? '+' : '-') + '$' + Math.abs(avgWin - avgLoss).toFixed(2) : '$0.00'}
            </div>
            
            {/* Split Green / Red Bar */}
            <div className="w-full flex gap-1 h-2 rounded-full overflow-hidden mt-2 bg-slate-900">
              <div 
                className="bg-emerald-500 rounded-l-full" 
                style={{ width: `${totalTrades > 0 ? (avgWin / (avgWin + avgLoss || 1)) * 100 : 50}%` }}
              />
              <div 
                className="bg-rose-500 rounded-r-full flex-1" 
              />
            </div>
          </div>

          <div className="text-[11px] font-mono pt-2 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-emerald-400 font-semibold">+{totalTrades > 0 ? '$' + avgWin.toFixed(2) : '$0.00'}</span>
            <span className="text-rose-400 font-semibold">-{totalTrades > 0 ? '$' + avgLoss.toFixed(2) : '$0.00'}</span>
          </div>
        </div>

      </div>

      {/* ⭐ 2. NET P&L SPARKLINE & STREAK CARDS + LARGEST WIN/LOSS ⭐ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Net P&L with Sparkline */}
        <div className="bg-[#0a0f1d]/95 border border-white/[0.08] hover:border-white/[0.15] transition-colors rounded-2xl p-5 shadow-[0_12px_36px_-15px_rgba(0,0,0,0.8)] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Net P&L</span>
            <div className={`text-2xl sm:text-3xl font-bold tracking-tight tabular-nums mt-1 ${totalNetPnl >= 0 ? 'text-white' : 'text-rose-400'}`}>
              {totalNetPnl > 0 ? '+' : totalNetPnl < 0 ? '-' : ''}${Math.abs(totalNetPnl).toFixed(2)}
            </div>
            <span className="text-[11px] text-slate-400 font-mono mt-0.5 block">{totalTrades} {tr('sdelka jami', 'сделок всего', 'total trades')}</span>
          </div>
          {/* Mini Sparkline SVG */}
          <div className="w-24 h-12">
            <svg viewBox="0 0 100 40" className="w-full h-full">
              <path
                d={totalTrades > 0 ? "M 0 35 L 20 20 L 40 25 L 60 10 L 80 30 L 100 15" : "M 0 20 L 100 20"}
                fill="none"
                stroke={totalTrades > 0 ? (totalNetPnl >= 0 ? "#10b981" : "#ef4444") : "#475569"}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={totalTrades === 0 ? "4 4" : "none"}
              />
            </svg>
          </div>
        </div>

        {/* Day Streak */}
        <div className="bg-[#0a0f1d]/95 border border-white/[0.08] hover:border-white/[0.15] transition-colors rounded-2xl p-5 shadow-[0_12px_36px_-15px_rgba(0,0,0,0.8)] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Day Streak</span>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-mono mt-1 flex items-center gap-1.5">
              <span>{currentDayStreak} {tr('kun', 'дн.', 'd')}</span>
              {currentDayStreak > 0 && (
                <Flame className={`w-5 h-5 ${isWinStreak ? 'text-amber-500 fill-amber-500 animate-bounce' : 'text-rose-500 fill-rose-500'}`} />
              )}
            </div>
            <span className="text-[11px] text-slate-400 font-medium mt-0.5 block">{tr('Ketma-ket kunlik seriya', 'Дневная серия', 'Consecutive day streak')}</span>
          </div>
          <div className="flex gap-1 text-[10px] font-mono">
            <span className="px-2 py-0.5 rounded-md bg-emerald-950/60 text-emerald-400 font-semibold border border-emerald-500/20">{dayWinsCount} W</span>
            <span className="px-2 py-0.5 rounded-md bg-rose-950/60 text-rose-400 font-semibold border border-rose-500/20">{dayLossesCount} L</span>
          </div>
        </div>

        {/* Trade Streak */}
        <div className="bg-[#0a0f1d]/95 border border-white/[0.08] hover:border-white/[0.15] transition-colors rounded-2xl p-5 shadow-[0_12px_36px_-15px_rgba(0,0,0,0.8)] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Trade Streak</span>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-mono mt-1 flex items-center gap-1.5">
              <span>{tradeStreak} {tr('ta', 'сд.', '')}</span>
              {tradeStreak > 0 && (
                <Flame className={`w-5 h-5 ${isTradeWinStreak ? 'text-amber-500 fill-amber-500' : 'text-rose-500 fill-rose-500'}`} />
              )}
            </div>
            <span className="text-[11px] text-slate-400 font-medium mt-0.5 block">{tr('Oxirgi sdelkalar seriyasi', 'Серия последних сделок', 'Latest trade streak')}</span>
          </div>
          <div className="flex gap-1 text-[10px] font-mono">
            <span className="px-2 py-0.5 rounded-md bg-emerald-950/60 text-emerald-400 font-semibold border border-emerald-500/20">{wins.length} W</span>
            <span className="px-2 py-0.5 rounded-md bg-rose-950/60 text-rose-400 font-semibold border border-rose-500/20">{losses.length} L</span>
          </div>
        </div>

        {/* Eng Katta Yutuq / Zarar (User requested) */}
        <div className="bg-[#0a0f1d]/95 border border-white/[0.08] hover:border-white/[0.15] transition-colors rounded-2xl p-5 shadow-[0_12px_36px_-15px_rgba(0,0,0,0.8)] flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">{tr('Pik Natijalar', 'Пиковые результаты', 'Best & Worst Trades')}</span>
          <div className="flex items-center justify-between text-xs font-mono my-1">
            <div>
              <span className="text-[10px] text-slate-400 font-medium block">{tr('Eng Katta Yutuq:', 'Макс. прибыль:', 'Largest Win:')}</span>
              <span className="text-emerald-400 font-bold text-sm tracking-tight">
                {largestWinTrade ? `+$${largestWinTrade.net_pnl.toFixed(2)}` : '$0.00'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 font-medium block">{tr('Eng Katta Zarar:', 'Макс. убыток:', 'Largest Loss:')}</span>
              <span className="text-rose-400 font-bold text-sm tracking-tight">
                {largestLossTrade ? `-$${Math.abs(largestLossTrade.net_pnl).toFixed(2)}` : '$0.00'}
              </span>
            </div>
          </div>
          <span className="text-[10px] text-slate-400 font-medium truncate">
            {largestWinTrade ? `${largestWinTrade.instrument} • ${largestWinTrade.date}` : totalTrades > 0 ? tr('Sdelkalar mavjud', 'Сделки есть', 'Trades logged') : tr('Sdelkalar kiritilmagan', 'Сделок пока нет', 'No trades yet')}
          </span>
        </div>

      </div>

      {/* ⭐ 3. P&L CALENDAR (TORTBURCHAK KUNLIK, HAFTALIK VA OYLIK - SCREENSHOT 6) ⭐ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: P&L Calendar Month Grid */}
        <div className="lg:col-span-2 bg-[#0a0f1d]/95 border border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.75)] backdrop-blur-md">
          
          {/* Header of Calendar with Month Picker & Month Totals */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span>{tr('P&L Kalendar', 'P&L Календарь', 'P&L Calendar')}</span>
                  <span className={`text-xs font-semibold tabular-nums px-2.5 py-0.5 rounded-full border ${
                    monthlyMetrics.mPnl >= 0 
                      ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/30' 
                      : 'bg-rose-950/60 text-rose-400 border-rose-500/30'
                  }`}>
                    {monthlyMetrics.mPnl > 0 ? '+' : monthlyMetrics.mPnl < 0 ? '-' : ''}${Math.abs(monthlyMetrics.mPnl).toFixed(2)}
                  </span>
                </h3>
                <p className="text-xs text-slate-400">{tr('Kunlik, haftalik va oylik natijalar to‘rtburchak kataklarda', 'Дневные, недельные и месячные итоги в ячейках', 'Daily, weekly & monthly performance grid')}</p>
              </div>
            </div>

            {/* Month Switcher Controls + Calendar Share Button */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setIsCalendarShareOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                title={tr('Oylik kalendarni Post/Story uchun yuklab olish', 'Скачать календарь для Поста/Сторис', 'Share Monthly Calendar')}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{tr('Post / Story', 'Пост / Сторис', 'Post / Story')}</span>
              </button>
              {!isViewingCurrentMonth && (
                <button
                  onClick={handleGoToToday}
                  className="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-mono text-[11px] font-bold transition-colors cursor-pointer"
                  title={tr('Hozirgi oyga qaytish', 'Вернуться к текущему месяцу', 'Return to current month')}
                >
                  {tr('Bugun', 'Сегодня', 'Today')}
                </button>
              )}
              <button
                onClick={handlePrevMonth}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors"
                title={tr('Oldingi oy', 'Предыдущий месяц', 'Previous month')}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="px-4 py-1.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-xs font-bold text-white min-w-[130px] text-center">
                {monthNames[currentMonth]} {currentYear}
              </div>

              <button
                onClick={handleNextMonth}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors"
                title={tr('Keyingi oy', 'Следующий месяц', 'Next month')}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Monthly Profit Goal Tracker (shown when user sets a monthly goal in Profile) */}
          {monthlyGoal > 0 && (
            <div className="mt-3 p-3 rounded-2xl bg-slate-950/80 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-amber-300">🎯 {tr('Oylik Maqsad:', 'Цель месяца:', 'Monthly Goal:')}</span>
                <span className="font-mono text-slate-200">
                  {monthlyMetrics.mPnl >= 0 ? '+' : ''}${monthlyMetrics.mPnl.toFixed(2)} / ${monthlyGoal.toLocaleString()}
                </span>
                <span className="text-[11px] font-mono text-emerald-400 font-bold">
                  ({Math.max(0, Math.min(999, (monthlyMetrics.mPnl / monthlyGoal) * 100)).toFixed(1)}%)
                </span>
              </div>
              <div className="w-full sm:w-48 h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-500"
                  style={{ width: `${monthlyMetrics.mPnl > 0 ? Math.max(3, Math.min(100, (monthlyMetrics.mPnl / monthlyGoal) * 100)) : 0}%` }}
                />
              </div>
            </div>
          )}

          {/* Days of Week Header + Weekly Column */}
          <div className="grid grid-cols-8 gap-2 text-center text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-4 mb-2">
            {weekdayLabels.map((wd) => (
              <div key={wd}>{wd}</div>
            ))}
            <div className="text-emerald-400/90 font-mono">{tr('Haftalik', 'Неделя', 'Weekly')}</div>
          </div>

          {/* Calendar Weeks Grid */}
          <div className="space-y-2">
            {calendarWeeks.map((week, wIdx) => {
              const isWeekGreen = week.weeklyPnl >= 0;

              return (
                <div key={wIdx} className="grid grid-cols-8 gap-2">
                  
                  {/* 7 Days of the Week */}
                  {week.days.map((day, dIdx) => {
                    if (!day) {
                      return (
                        <div 
                          key={dIdx} 
                          className="min-h-[64px] sm:min-h-[72px] rounded-2xl bg-slate-950/40 border border-slate-900/60 opacity-20"
                        />
                      );
                    }

                    const hasTrades = day.count > 0;
                    const isGreen = day.pnl >= 0;
                    const isToday = day.dateStr === todayDateStr;

                    return (
                      <div
                        key={day.dateStr}
                        onClick={() => {
                          if (hasTrades) {
                            const tradeOnDay = trades.find((t) => t.date === day.dateStr);
                            if (tradeOnDay) onSelectTrade(tradeOnDay);
                          }
                        }}
                        className={`min-h-[68px] sm:min-h-[76px] rounded-xl p-2.5 flex flex-col justify-between border transition-all select-none ${
                          hasTrades
                            ? isGreen
                              ? 'bg-emerald-950/35 hover:bg-emerald-900/45 border-emerald-500/35 shadow-sm cursor-pointer'
                              : 'bg-rose-950/35 hover:bg-rose-900/45 border-rose-500/35 shadow-sm cursor-pointer'
                            : isToday
                            ? 'bg-cyan-950/25 border-cyan-400/60 text-cyan-200'
                            : 'bg-[#080d18] border-slate-800/60 text-slate-600'
                        } ${isToday ? 'ring-1 ring-cyan-400/60' : ''}`}
                      >
                        {/* Day number */}
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-[11px] font-semibold tabular-nums ${isToday ? 'text-cyan-300' : hasTrades ? 'text-slate-200' : 'text-slate-600'}`}>
                            {day.dayNumber}
                          </span>
                          {isToday && (
                            <span className="text-[8px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 font-bold uppercase">
                              {tr('Bugun', 'Сег.', 'Today')}
                            </span>
                          )}
                        </div>

                        {/* Day P&L content (FundingPips bottom-right clean alignment) */}
                        {hasTrades ? (
                          <div className="mt-1 text-right leading-tight">
                            <span className="text-[10px] text-slate-400 font-medium block">
                              {day.count} ⇄
                            </span>
                            <div className={`text-xs sm:text-[13px] font-bold tabular-nums tracking-tight ${
                              day.pnl > 0 ? 'text-emerald-400' : day.pnl < 0 ? 'text-rose-400' : 'text-slate-300'
                            }`}>
                              {day.pnl > 0 ? '+' : day.pnl < 0 ? '-' : ''}${Math.abs(day.pnl).toFixed(2)}
                            </div>
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-800 font-medium">—</div>
                        )}
                      </div>
                    );
                  })}

                  {/* 8th Column: WEEKLY SUMMARY BOX (SCREENSHOT 6 USLUBIDA) */}
                  <div className={`min-h-[64px] sm:min-h-[72px] rounded-2xl p-2.5 flex flex-col justify-between border font-mono transition-all ${
                    week.weeklyCount > 0
                      ? isWeekGreen
                        ? 'bg-emerald-950/70 border-emerald-500/60 shadow-lg shadow-emerald-950/40'
                        : 'bg-rose-950/70 border-rose-500/60 shadow-lg shadow-rose-950/40'
                      : 'bg-slate-950/50 border-slate-900 text-slate-600'
                  }`}>
                    <span className="text-[9px] text-slate-400 uppercase tracking-wider block">
                      {tr('Haftalik', 'Неделя', 'Weekly')}
                    </span>
                    {week.weeklyCount > 0 ? (
                      <div>
                        <div className={`text-xs sm:text-sm font-bold tracking-tight ${
                          week.weeklyPnl > 0 ? 'text-emerald-300' : week.weeklyPnl < 0 ? 'text-rose-300' : 'text-slate-300'
                        }`}>
                          {week.weeklyPnl > 0 ? '+' : week.weeklyPnl < 0 ? '-' : ''}${Math.abs(week.weeklyPnl).toFixed(2)}
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {week.weeklyCount} {tr('sdelka', 'сделок', 'trades')}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-600">-</span>
                    )}
                  </div>

                </div>
              );
            })}
          </div>

          {/* Monthly Summary Footer */}
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between text-xs font-mono text-slate-400 gap-2">
            <div>
              <span>{tr('Oylik Jami Sdelkalar:', 'Сделок за месяц:', 'Monthly Trades:')} <strong className="text-white">{monthlyMetrics.mTrades}</strong></span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-emerald-400 font-semibold">{monthlyMetrics.greenDays} {tr('Yashil kun', 'Плюс дн.', 'Green days')}</span>
              <span className="text-rose-400 font-semibold">{monthlyMetrics.redDays} {tr('Qizil kun', 'Минус дн.', 'Red days')}</span>
              <span className={`font-bold ${monthlyMetrics.mPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {tr('Oylik Sof:', 'За месяц:', 'Monthly Net:')} {monthlyMetrics.mPnl >= 0 ? '+' : ''}${monthlyMetrics.mPnl.toFixed(2)}
              </span>
            </div>
          </div>

        </div>

        {/* Right Col: TRADES LIST (RECENT TRADES WIDGET) */}
        <div className="bg-[#0a0f1d]/95 border border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.75)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">{tr('Oxirgi Sdelkalar', 'Последние сделки', 'Recent Trades')}</span>
                <Info className="w-3.5 h-3.5 text-slate-500 cursor-pointer" />
              </div>
              <span className="text-xs font-mono text-slate-300 px-2.5 py-0.5 rounded-lg bg-slate-900 border border-slate-800">
                {accountName || 'Tradovate'}
              </span>
            </div>

            {/* List */}
            <div className="divide-y divide-slate-800/60 mt-3 max-h-[360px] overflow-y-auto pr-1">
              {trades.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <div className="w-10 h-10 rounded-2xl bg-purple-950/50 border border-purple-500/30 text-purple-400 flex items-center justify-center mx-auto mb-2">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-white mb-1">{tr('Hozircha sdelkalar yo‘q', 'Сделок пока нет', 'No trades logged yet')}</p>
                  <p className="text-[11px] text-slate-400">
                    {tr(
                      'Ushbu hisob uchun yuqoridagi "+ Sdelka" tugmasi orqali yangi sdelka kiriting.',
                      'Добавьте первую сделку для этого счёта через кнопку «+ Сделка» выше.',
                      'Add your first trade for this account using the "+ Trade" button above.'
                    )}
                  </p>
                </div>
              ) : (
                trades.slice(0, 10).map((t) => {
                  const isGreen = t.net_pnl >= 0;

                  return (
                    <div
                      key={t.id}
                      onClick={() => onSelectTrade(t)}
                      className="py-2.5 flex items-center justify-between hover:bg-slate-900/60 px-2 rounded-xl cursor-pointer transition-colors group"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-white text-xs px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                            {t.instrument}
                          </span>
                          <span className={`text-[11px] font-bold ${t.direction === 'Long' ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {t.direction}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">
                          {t.date}{t.time ? ` • ${t.time}` : ''}
                        </span>
                      </div>

                      <div className="text-right">
                        <div className={`text-xs font-bold tabular-nums tracking-tight ${
                          t.net_pnl > 0 ? 'text-emerald-400' : t.net_pnl < 0 ? 'text-rose-400' : 'text-slate-300'
                        }`}>
                          {t.net_pnl > 0 ? '+' : t.net_pnl < 0 ? '-' : ''}${Math.abs(t.net_pnl).toFixed(2)}
                        </div>
                        <span className="text-[10px] text-slate-500 tabular-nums">
                          {t.duration || '0m'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 text-center">
            <span className="text-[11px] text-slate-400">
              {tr('Sdelka ustiga bosib grafik va to‘liq tahlilni ko‘ring', 'Нажмите на сделку для графика и подробного анализа', 'Click any trade to view chart links & full details')}
            </span>
          </div>
        </div>

      </div>

      <CalendarShareCardModal
        isOpen={isCalendarShareOpen}
        onClose={() => setIsCalendarShareOpen(false)}
        accountName={accountName || 'Tradify'}
        monthLabel={`${monthNames[currentMonth]} ${currentYear}`}
        weekdayLabels={weekdayLabels}
        calendarWeeks={calendarWeeks}
        monthlyPnl={monthlyMetrics.mPnl}
        monthlyTradesCount={monthlyMetrics.mTrades}
        monthlyWinsCount={monthlyMetrics.mWins}
        monthlyLossesCount={monthlyMetrics.mLosses}
        monthlyProfitFactor={monthlyMetrics.mProfitFactor}
        greenDaysCount={monthlyMetrics.greenDays}
        redDaysCount={monthlyMetrics.redDays}
        monthlyGoal={monthlyGoal}
        userName={userName}
        userAvatar={userAvatar}
      />
    </div>
  );
};
