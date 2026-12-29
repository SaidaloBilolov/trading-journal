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
import { getEffectiveTradeTimes } from '../utils/macroTime';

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
  const [hoveredEqIdx, setHoveredEqIdx] = useState<number | null>(null);
  const [hoveredFunnelIdx, setHoveredFunnelIdx] = useState<number | null>(null);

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

  // Gamification & Discipline metrics
  const gamification = useMemo(
    () => calculateDisciplineGamification(trades, settings.discipline_challenge),
    [trades, settings.discipline_challenge]
  );

  const effectiveBalance = currentBalance ?? initialBalance + totalNetPnl;
  const effectivePeak = peakBalance ?? Math.max(initialBalance, effectiveBalance);
  const ddAmt = drawdownAmount ?? (isStaticDD ? 1000 : 2000);
  const ddLim = drawdownLimit ?? (isStaticDD ? initialBalance - ddAmt : effectivePeak - ddAmt);
  const safeBuffer = remainingBuffer ?? Math.max(0, effectiveBalance - ddLim);
  const roiPct = initialBalance > 0 ? (totalNetPnl / initialBalance) * 100 : 0;

  // Real chronological Equity Curve for the Bento chart
  const equitySeries = useMemo(() => {
    const sorted = [...trades].sort(
      (a, b) => new Date(`${a.date}T${a.time || '12:00'}`).getTime() - new Date(`${b.date}T${b.time || '12:00'}`).getTime()
    );
    let running = initialBalance;
    const pts: Array<{ label: string; balance: number; pnl: number }> = [
      { label: tr('Boshlanish', 'Старт', 'Start'), balance: initialBalance, pnl: 0 },
    ];
    sorted.forEach((t) => {
      running += t.net_pnl;
      pts.push({ label: t.date.slice(5), balance: running, pnl: t.net_pnl });
    });
    return pts;
  }, [trades, initialBalance, tr]);

  const maxPeakDrawdown = useMemo(() => {
    let peak = initialBalance;
    let maxDd = 0;
    equitySeries.forEach((p) => {
      if (p.balance > peak) peak = p.balance;
      const dd = peak - p.balance;
      if (dd > maxDd) maxDd = dd;
    });
    return maxDd;
  }, [equitySeries, initialBalance]);

  // Funnel stages for Capsule Bar Chart (Skymetrics conversion visual adapted to Trading Execution)
  const funnelStats = useMemo(() => {
    const tot = Math.max(1, totalTrades);
    const rulesPassed = trades.filter((t) => (t.followed_rules !== undefined ? t.followed_rules : t.session_sweep)).length;
    const sweepPassed = trades.filter((t) => t.session_sweep || t.asia_sweep || t.london_sweep || t.ny_sweep).length;
    const aPlusCount = trades.filter((t) => t.discipline === 'A_PLUS').length;
    const winCount = wins.length;
    return [
      { label: tr('Jami', 'Всего', 'Logged'), pct: totalTrades > 0 ? 100 : 0, count: totalTrades },
      { label: tr('Qoidali', 'По плану', 'Rules'), pct: totalTrades > 0 ? Math.round((rulesPassed / tot) * 100) : 0, count: rulesPassed },
      { label: 'Sweep', pct: totalTrades > 0 ? Math.round((sweepPassed / tot) * 100) : 0, count: sweepPassed },
      { label: 'A+ Setup', pct: totalTrades > 0 ? Math.round((aPlusCount / tot) * 100) : 0, count: aPlusCount },
      { label: 'Win', pct: totalTrades > 0 ? Math.round((winCount / tot) * 100) : 0, count: winCount },
    ];
  }, [trades, totalTrades, wins.length, tr]);

  // Instrument distribution for bottom middle card
  const instrumentBreakdown = useMemo(() => {
    const map = new Map<string, { pnl: number; count: number }>();
    trades.forEach((t) => {
      const prev = map.get(t.instrument) || { pnl: 0, count: 0 };
      map.set(t.instrument, { pnl: prev.pnl + t.net_pnl, count: prev.count + 1 });
    });
    return Array.from(map.entries())
      .map(([name, val]) => ({ name, ...val }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
  }, [trades]);

  // SVG Smooth Equity Chart coordinates (Catmull-style smooth Bezier + Gradient Fill)
  const eqSvgW = 620;
  const eqSvgH = 198;
  const eqPadL = 56;
  const eqPadR = 18;
  const eqPadT = 22;
  const eqPadB = 28;
  const eqValues = equitySeries.map((p) => p.balance);
  const eqMin = Math.min(...eqValues, initialBalance) - Math.max(40, (Math.max(...eqValues) - Math.min(...eqValues)) * 0.18);
  const eqMax = Math.max(...eqValues, initialBalance) + Math.max(40, (Math.max(...eqValues) - Math.min(...eqValues)) * 0.18);
  const eqRange = Math.max(eqMax - eqMin, 50);
  const getEqX = (i: number) =>
    equitySeries.length <= 1 ? eqPadL + (eqSvgW - eqPadL - eqPadR) / 2 : eqPadL + (i / (equitySeries.length - 1)) * (eqSvgW - eqPadL - eqPadR);
  const getEqY = (val: number) =>
    eqPadT + (eqSvgH - eqPadT - eqPadB) - ((val - eqMin) / eqRange) * (eqSvgH - eqPadT - eqPadB);
  const eqCoords = equitySeries.map((p, i) => ({ x: getEqX(i), y: getEqY(p.balance), ...p }));
  const eqPathD = useMemo(() => {
    if (eqCoords.length === 0) return '';
    if (eqCoords.length === 1) return `M ${eqCoords[0].x} ${eqCoords[0].y}`;
    let d = `M ${eqCoords[0].x} ${eqCoords[0].y}`;
    for (let i = 0; i < eqCoords.length - 1; i++) {
      const curr = eqCoords[i];
      const next = eqCoords[i + 1];
      const cx = (curr.x + next.x) / 2;
      d += ` C ${cx} ${curr.y}, ${cx} ${next.y}, ${next.x} ${next.y}`;
    }
    return d;
  }, [eqCoords]);
  const eqAreaD = eqCoords.length > 1
    ? `${eqPathD} L ${eqCoords[eqCoords.length - 1].x} ${eqSvgH - eqPadB} L ${eqCoords[0].x} ${eqSvgH - eqPadB} Z`
    : '';
  const eqBaseY = getEqY(initialBalance);
  const lastPt = equitySeries[equitySeries.length - 1];
  const activeEqIdx = hoveredEqIdx !== null && hoveredEqIdx < eqCoords.length ? hoveredEqIdx : eqCoords.length - 1;
  const activeEqPt = eqCoords[activeEqIdx];

  // Discipline Gauge Tip Dot Coordinates (R = 55 around center 70,70)
  const clampedDisc = Math.max(0, Math.min(100, gamification.disciplineScore));
  const arcAngle = Math.PI * (1 - clampedDisc / 100);
  const arcTipX = 70 + 55 * Math.cos(arcAngle);
  const arcTipY = 70 - 55 * Math.sin(arcAngle);

  // 25-Bar Skymetrics Capsule Conversion Sub-Ticks (5 sub-bars per stage)
  const capsuleTicks = useMemo(() => {
    const ticks: Array<{ pct: number; isMilestone: boolean; stageIdx: number; label: string; count: number }> = [];
    for (let s = 0; s < funnelStats.length; s++) {
      const curr = funnelStats[s];
      const next = funnelStats[s + 1] || curr;
      const subCount = s < funnelStats.length - 1 ? 5 : 4;
      for (let sub = 0; sub < subCount; sub++) {
        const t = sub / subCount;
        const interp = s < funnelStats.length - 1 ? curr.pct * (1 - t * 0.6) + next.pct * (t * 0.6) : Math.max(6, curr.pct - sub * 1.5);
        ticks.push({
          pct: Math.round(interp),
          isMilestone: sub === 0,
          stageIdx: s,
          label: curr.label,
          count: curr.count,
        });
      }
    }
    return ticks;
  }, [funnelStats]);

  return (
    <div className="space-y-5">

      {/* =================================================================
          ROW 1: SKYMETRICS 5-COLUMN KPI METRIC CARDS
          ================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* KPI 1: Net P&L */}
        <div className="bg-[#0b101b] border border-slate-800 hover:border-slate-700/80 transition-colors rounded-2xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">{tr('Sof Foyda', 'Чистый P&L', 'Net P&L')}</span>
            <span className={`text-[11px] font-semibold font-mono px-2 py-0.5 rounded-md ${
              roiPct >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}>
              {roiPct >= 0 ? '+' : ''}{roiPct.toFixed(1)}%
            </span>
          </div>
          <div className="flex items-center gap-2 my-2">
            <span className="text-xl sm:text-[22px] font-bold text-white font-mono tracking-tight">
              {totalNetPnl > 0 ? '+' : totalNetPnl < 0 ? '-' : ''}${Math.abs(totalNetPnl).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
              totalNetPnl >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}>
              {totalNetPnl >= 0 ? '↑' : '↓'}
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            {totalTrades} {tr('ta sdelka jami', 'сделок всего', 'trades total')}
          </span>
        </div>

        {/* KPI 2: Account Balance */}
        <div className="bg-[#0b101b] border border-slate-800 hover:border-slate-700/80 transition-colors rounded-2xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">{tr('Hisob Balansi', 'Баланс счёта', 'Balance')}</span>
            <span className="text-[11px] font-semibold font-mono px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400">
              ${(effectivePeak / 1000).toFixed(1)}k
            </span>
          </div>
          <div className="flex items-center gap-2 my-2">
            <span className="text-xl sm:text-[22px] font-bold text-white font-mono tracking-tight">
              ${effectiveBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">
            {tr('Boshlang‘ich:', 'Старт:', 'Start:')} ${initialBalance.toLocaleString('en-US')}
          </span>
        </div>

        {/* KPI 3: Win Rate */}
        <div className="bg-[#0b101b] border border-slate-800 hover:border-slate-700/80 transition-colors rounded-2xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">Win Rate</span>
            <span className={`text-[11px] font-semibold font-mono px-2 py-0.5 rounded-md ${
              winRate >= 50 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}>
              {wins.length}W/{losses.length}L
            </span>
          </div>
          <div className="flex items-center gap-2 my-2">
            <span className="text-xl sm:text-[22px] font-bold text-white font-mono tracking-tight">
              {winRate.toFixed(1)}%
            </span>
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
              winRate >= 50 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}>
              {winRate >= 50 ? '↑' : '↓'}
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            {breakevens.length} BE • {tr('Aniqlik', 'Точность', 'Accuracy')}
          </span>
        </div>

        {/* KPI 4: Profit Factor & Expectancy */}
        <div className="bg-[#0b101b] border border-slate-800 hover:border-slate-700/80 transition-colors rounded-2xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">Profit Factor</span>
            <span className={`text-[11px] font-semibold font-mono px-2 py-0.5 rounded-md ${
              Number(profitFactor) >= 1 || profitFactor === 'MAX' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}>
              {tradeExpectancy >= 0 ? '+' : '-'}${Math.abs(tradeExpectancy).toFixed(0)}/tr
            </span>
          </div>
          <div className="flex items-center gap-2 my-2">
            <span className="text-xl sm:text-[22px] font-bold text-white font-mono tracking-tight">
              {profitFactor}
            </span>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">
            +${avgWin.toFixed(0)} avg / -${avgLoss.toFixed(0)}
          </span>
        </div>

        {/* KPI 5: Safe Drawdown Buffer */}
        <div className="bg-[#0b101b] border border-slate-800 hover:border-slate-700/80 transition-colors rounded-2xl p-4 flex flex-col justify-between shadow-sm col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">{tr('Xavfsiz Bufer', 'Буфер риска', 'Safe Buffer')}</span>
            <span className={`text-[11px] font-semibold font-mono px-2 py-0.5 rounded-md ${
              safeBuffer > ddAmt * 0.25 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}>
              {isStaticDD ? tr('Statik', 'Статик', 'Static') : 'Trailing'}
            </span>
          </div>
          <div className="flex items-center gap-2 my-2">
            <span className="text-xl sm:text-[22px] font-bold text-white font-mono tracking-tight">
              ${safeBuffer.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </span>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">
            {tr('Sliv:', 'Лимит:', 'Limit:')} ${ddLim.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </span>
        </div>
      </div>

      {/* =================================================================
          ROW 2: EQUITY LINE CHART (LEFT) & EXECUTION FUNNEL CAPSULE BARS (RIGHT)
          ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Equity & Drawdown Smooth Line Chart */}
        <div className="lg:col-span-7 bg-[#0b101b] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-white">
                {tr('Balans & Drawdown', 'Баланс и просадка', 'Equity & Drawdown')}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {accountName} • {tr('Savdo bo‘yicha balans o‘zgarishi', 'Динамика счёта по сделкам', 'Account progression across trades')}
              </p>
            </div>

            <div className="flex items-center gap-5">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>{tr('Balans', 'Баланс', 'Balance')}</span>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-lg font-bold text-white font-mono">
                    ${effectiveBalance.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </span>
                  <span className={`text-[10px] font-semibold font-mono px-1.5 py-0.5 rounded ${
                    roiPct >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                  }`}>
                    {roiPct >= 0 ? '+' : ''}{roiPct.toFixed(1)}%
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  <span>{tr('Maks DD', 'Макс DD', 'Max DD')}</span>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-lg font-bold text-white font-mono">
                    -${maxPeakDrawdown.toFixed(0)}
                  </span>
                  <span className="text-[10px] font-semibold font-mono px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-400">
                    -{initialBalance > 0 ? ((maxPeakDrawdown / initialBalance) * 100).toFixed(1) : '0.0'}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="relative" onMouseLeave={() => setHoveredEqIdx(null)}>
            {/* Floating Skymetrics Interactive Pill */}
            {activeEqPt && (
              <div className="flex items-center justify-between text-[11px] mb-1.5 px-1">
                <span className="text-slate-400 font-medium">
                  {activeEqPt.label}
                </span>
                <div className="flex items-center gap-2 font-mono">
                  <span className="font-semibold text-white">
                    ${activeEqPt.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  {activeEqPt.pnl !== 0 && (
                    <span className={`px-1.5 py-0.5 rounded font-semibold text-[10px] ${
                      activeEqPt.pnl > 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                    }`}>
                      {activeEqPt.pnl > 0 ? '+' : '-'}${Math.abs(activeEqPt.pnl).toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            )}

            <svg viewBox={`0 0 ${eqSvgW} ${eqSvgH}`} className="w-full h-auto overflow-visible">
              <defs>
                <linearGradient id="skymetricsEqFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22c55e" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
                </linearGradient>
              </defs>

              {[0, 0.33, 0.66, 1].map((t, idx) => {
                const v = eqMin + eqRange * t;
                const y = getEqY(v);
                return (
                  <g key={idx}>
                    <line x1={eqPadL} y1={y} x2={eqSvgW - eqPadR} y2={y} stroke="rgba(161, 161, 170, 0.14)" strokeDasharray="3 3" />
                    <text x={eqPadL - 8} y={y + 3} textAnchor="end" fill="#71717a" fontSize="10" fontFamily="monospace">
                      ${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : Math.round(v)}
                    </text>
                  </g>
                );
              })}

              {/* Baseline Initial Balance */}
              <line x1={eqPadL} y1={eqBaseY} x2={eqSvgW - eqPadR} y2={eqBaseY} stroke="rgba(161, 161, 170, 0.28)" strokeDasharray="4 4" />

              {/* Soft Gradient Area Fill Under Curve */}
              {eqAreaD && <path d={eqAreaD} fill="url(#skymetricsEqFill)" />}

              {/* Smooth Green Equity Curve */}
              {eqPathD && (
                <path d={eqPathD} fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              )}

              {/* Active / Hovered Crosshair & Node */}
              {activeEqPt && (
                <g>
                  <line
                    x1={activeEqPt.x}
                    y1={eqPadT}
                    x2={activeEqPt.x}
                    y2={eqSvgH - eqPadB}
                    stroke="rgba(34, 197, 94, 0.35)"
                    strokeDasharray="3 3"
                  />
                  <circle cx={activeEqPt.x} cy={activeEqPt.y} r="7.5" fill="rgba(34, 197, 94, 0.2)" />
                  <circle cx={activeEqPt.x} cy={activeEqPt.y} r="4.2" fill="#22c55e" stroke="#ffffff" strokeWidth="1.5" />
                </g>
              )}

              {/* Invisible Interactive Hover Hit Areas */}
              {eqCoords.map((pt, i) => {
                const sliceW = Math.max(18, (eqSvgW - eqPadL - eqPadR) / Math.max(1, eqCoords.length));
                return (
                  <rect
                    key={i}
                    x={pt.x - sliceW / 2}
                    y={eqPadT}
                    width={sliceW}
                    height={eqSvgH - eqPadT - eqPadB}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseEnter={() => setHoveredEqIdx(i)}
                  />
                );
              })}

              {/* X-axis Date Labels */}
              {equitySeries.map((p, i) => {
                const show = i === 0 || i === equitySeries.length - 1 || equitySeries.length <= 6 || i % Math.ceil(equitySeries.length / 5) === 0;
                if (!show) return null;
                return (
                  <text key={i} x={getEqX(i)} y={eqSvgH - 6} textAnchor="middle" fill="#71717a" fontSize="10">
                    {p.label}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right: Execution Funnel Capsule Bar Chart (Exact 24-Tick Skymetrics Rhythm) */}
        <div className="lg:col-span-5 bg-[#0b101b] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-white">
                {tr('Ijro Sifati (Setup Funnel)', 'Качество исполнения', 'Execution funnel')}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {hoveredFunnelIdx !== null
                  ? `${funnelStats[hoveredFunnelIdx].label}: ${funnelStats[hoveredFunnelIdx].count}/${totalTrades} ${tr('ta sdelka', 'сделок', 'trades')}`
                  : tr('Rejadan g‘alaba tomon bosqichlar', 'От входа до результата по плану', 'Discipline funnel from trade to win')}
              </p>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-slate-400 block">{tr('Intizom', 'Дисциплина', 'Compliance')}</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-xl font-bold text-white font-mono">{gamification.disciplineScore}%</span>
                <span className="text-[10px] font-semibold font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                  {gamification.totalXp > 0 ? `+${gamification.totalXp}` : gamification.totalXp} XP
                </span>
              </div>
            </div>
          </div>

          <div className="pt-5">
            <div
              className="flex items-end gap-1 h-36"
              onMouseLeave={() => setHoveredFunnelIdx(null)}
            >
              {capsuleTicks.map((tick, idx) => (
                <div
                  key={idx}
                  onMouseEnter={() => setHoveredFunnelIdx(tick.stageIdx)}
                  className="flex-1 flex flex-col items-center h-full justify-end relative group cursor-pointer"
                >
                  {tick.isMilestone && (
                    <span className="absolute -top-5 left-0 text-[10px] font-semibold font-mono text-white whitespace-nowrap">
                      {tick.pct}%
                    </span>
                  )}
                  <div
                    className={`w-full rounded-full transition-all duration-300 ${
                      tick.isMilestone
                        ? hoveredFunnelIdx === tick.stageIdx
                          ? 'bg-emerald-400 shadow-sm'
                          : 'bg-emerald-500'
                        : hoveredFunnelIdx === tick.stageIdx
                        ? 'bg-slate-600/70'
                        : 'bg-slate-800/80'
                    }`}
                    style={{ height: `${Math.max(10, tick.pct)}%` }}
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-5 gap-2 mt-2.5">
              {funnelStats.map((stage, idx) => (
                <div
                  key={stage.label}
                  onMouseEnter={() => setHoveredFunnelIdx(idx)}
                  onMouseLeave={() => setHoveredFunnelIdx(null)}
                  className={`text-[10px] font-medium truncate cursor-pointer transition-colors ${
                    hoveredFunnelIdx === idx ? 'text-white font-semibold' : 'text-slate-400'
                  }`}
                >
                  {stage.label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
          ROW 3: 3 BENTO WIDGETS — DISCIPLINE ARC GAUGE, INSTRUMENTS & DAILY RISK
          ================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Discipline Arc Gauge (Skymetrics Sessions Visual) */}
        <div
          onClick={onNavigateToGamification}
          className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm cursor-pointer hover:border-emerald-500/40 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white">{tr('Intizom Darajasi', 'Дисциплина', 'Discipline')}</span>
            <span className="text-[11px] font-mono text-emerald-400 font-semibold">
              LVL {gamification.currentRank.level} • {gamification.currentRank.badgeIcon}
            </span>
          </div>

          <div className="relative flex flex-col items-center justify-center my-2">
            <svg viewBox="0 0 140 82" className="w-44 h-24 overflow-visible">
              <defs>
                <linearGradient id="disciplineArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#22c55e" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>
              <path
                d="M 15 70 A 55 55 0 0 1 125 70"
                fill="none"
                stroke="rgba(161, 161, 170, 0.2)"
                strokeWidth="11"
                strokeLinecap="round"
              />
              <path
                d="M 15 70 A 55 55 0 0 1 125 70"
                fill="none"
                stroke="url(#disciplineArcGrad)"
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray={`${(clampedDisc / 100) * 172.8} 172.8`}
              />
              <circle cx={arcTipX} cy={arcTipY} r="4" fill="#ffffff" stroke="#22c55e" strokeWidth="2.5" />
            </svg>
            <div className="absolute bottom-1 text-center">
              <div className="text-2xl font-bold text-white font-mono leading-none">
                {gamification.disciplineScore}%
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">{gamification.currentRank.titleUz}</span>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">{tr('Toza seriya:', 'Серия:', 'Clean streak:')}</span>
              <span className="font-semibold font-mono text-white">{gamification.streakNoBreach} {tr('sdelka', 'сд.', 'trades')}</span>
            </div>
            {gamification.challengeProgress ? (
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-emerald-400 font-medium">
                  🎯 {tr('Maqsad:', 'Цель:', 'Goal:')} {gamification.challengeProgress.currentCleanCount}/{gamification.challengeProgress.targetTrades}
                </span>
                <span className="font-mono text-emerald-400 font-semibold">
                  +{gamification.challengeProgress.challengeXpEarned} XP
                </span>
              </div>
            ) : (
              <div className="text-[11px] text-slate-400 text-right">
                {tr('🎯 30 ta toza sdelka maqsadi qo‘yish →', '🎯 Поставить цель 30 сделок →', '🎯 Set 30-trade clean goal →')}
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Top Instruments Breakdown (Skymetrics Traffic Visual) */}
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-white">{tr('Juftliklar Bo‘yicha', 'По инструментам', 'Instruments')}</span>
            <span className="text-[11px] text-slate-400 font-mono">
              {totalTrades} {tr('ta', 'сд.', 'tr.')}
            </span>
          </div>

          <div className="space-y-2.5 flex-1 flex flex-col justify-center">
            {instrumentBreakdown.length === 0 ? (
              <div className="text-xs text-slate-400 text-center py-4">
                {tr('Hozircha sdelka yo‘q', 'Пока нет сделок', 'No instruments traded')}
              </div>
            ) : (
              instrumentBreakdown.map((inst, i) => {
                const dotColors = ['bg-emerald-500', 'bg-amber-400', 'bg-sky-400', 'bg-purple-400'];
                const sharePct = totalTrades > 0 ? Math.round((inst.count / totalTrades) * 100) : 0;
                return (
                  <div key={inst.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${dotColors[i % dotColors.length]}`} />
                        <span className="font-medium text-white">{inst.name}</span>
                        <span className="text-[11px] text-slate-400 font-mono">({inst.count} • {sharePct}%)</span>
                      </div>
                      <span className={`font-semibold font-mono ${inst.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {inst.pnl >= 0 ? '+' : '-'}${Math.abs(inst.pnl).toFixed(2)}
                      </span>
                    </div>
                    <div className="w-full h-1 rounded-full bg-slate-800/80 overflow-hidden">
                      <div className={`h-full rounded-full ${dotColors[i % dotColors.length]}`} style={{ width: `${Math.max(4, sharePct)}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between text-xs pt-3 mt-2 border-t border-slate-800">
            <span className="text-slate-400">{tr('Eng katta yutuq:', 'Макс. профит:', 'Best trade:')}</span>
            <span className="font-semibold font-mono text-emerald-400">
              {largestWinTrade ? `+$${largestWinTrade.net_pnl.toFixed(2)}` : '$0.00'}
            </span>
          </div>
        </div>

        {/* Card 3: Daily Status & Quick Streaks */}
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-white">{tr('Bugungi & Seriyalar', 'Сегодня и серии', 'Today & Streaks')}</span>
            <span className={`text-[11px] font-semibold font-mono px-2 py-0.5 rounded-md ${
              todayNetPnl >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}>
              {todayTradeCount} {tr('sdelka', 'сд.', 'tr.')}
            </span>
          </div>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">{tr('Bugungi P&L', 'Сегодня P&L', "Today's P&L")}</span>
              <span className={`text-lg font-bold font-mono ${todayNetPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {todayNetPnl > 0 ? '+' : todayNetPnl < 0 ? '-' : ''}${Math.abs(todayNetPnl).toFixed(2)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">{tr('Kunlik seriya', 'Дневная серия', 'Day streak')}</span>
              <span className="font-semibold font-mono text-white">
                {currentDayStreak} {tr('kun', 'дн.', 'd')} ({dayWinsCount}W / {dayLossesCount}L)
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">{tr('Eng katta zarar', 'Макс. убыток', 'Worst trade')}</span>
              <span className="font-semibold font-mono text-rose-400">
                {largestLossTrade ? `-$${Math.abs(largestLossTrade.net_pnl).toFixed(2)}` : '$0.00'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-3 mt-2 border-t border-slate-800">
            {onAddTrade && (
              <button
                onClick={onAddTrade}
                className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition cursor-pointer"
              >
                + {tr('Yangi Sdelka', 'Новая сделка', 'New Trade')}
              </button>
            )}
            {onExportPDF && (
              <button
                onClick={onExportPDF}
                className="py-1.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-medium text-xs transition cursor-pointer"
              >
                PDF
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ⭐ 3. P&L CALENDAR (KUNLIK, HAFTALIK VA OYLIK) ⭐ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: P&L Calendar Month Grid */}
        <div className="lg:col-span-2 bg-[#0b101b] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          
          {/* Header of Calendar with Month Picker & Month Totals */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <span>{tr('P&L Kalendar', 'P&L Календарь', 'P&L Calendar')}</span>
                  <span className={`text-xs font-semibold font-mono tabular-nums px-2 py-0.5 rounded-md ${
                    monthlyMetrics.mPnl >= 0 
                      ? 'bg-emerald-500/15 text-emerald-400' 
                      : 'bg-rose-500/15 text-rose-400'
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
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 font-medium text-xs flex items-center gap-1.5 transition cursor-pointer"
                title={tr('Oylik kalendarni Post/Story uchun yuklab olish', 'Скачать календарь для Поста/Сторис', 'Share Monthly Calendar')}
              >
                <Share2 className="w-3.5 h-3.5 text-emerald-400" />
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

          {/* Monthly Profit Goal Tracker */}
          {monthlyGoal > 0 && (
            <div className="mt-3 p-3 rounded-xl bg-[#070b14] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs">
                <Target className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="font-semibold text-white">{tr('Oylik Maqsad:', 'Цель месяца:', 'Monthly Goal:')}</span>
                <span className="font-mono text-slate-300">
                  {monthlyMetrics.mPnl >= 0 ? '+' : '-'}${Math.abs(monthlyMetrics.mPnl).toFixed(2)} / ${monthlyGoal.toLocaleString()}
                </span>
                <span className={`text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                  monthlyMetrics.mPnl >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                }`}>
                  {Math.max(0, Math.min(999, (monthlyMetrics.mPnl / monthlyGoal) * 100)).toFixed(1)}%
                </span>
              </div>
              <div className="w-full sm:w-52 h-2 rounded-full bg-slate-800/80 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${monthlyMetrics.mPnl > 0 ? Math.max(4, Math.min(100, (monthlyMetrics.mPnl / monthlyGoal) * 100)) : 0}%` }}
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

                  {/* 8th Column: WEEKLY SUMMARY BOX */}
                  <div className={`min-h-[64px] sm:min-h-[76px] rounded-xl p-2.5 flex flex-col justify-between border font-mono transition-all ${
                    week.weeklyCount > 0
                      ? isWeekGreen
                        ? 'bg-emerald-500/10 border-emerald-500/30'
                        : 'bg-rose-500/10 border-rose-500/30'
                      : 'bg-[#080d18] border-slate-800/60 text-slate-600'
                  }`}>
                    <span className="text-[9px] text-slate-400 uppercase tracking-wider block">
                      {tr('Haftalik', 'Неделя', 'Weekly')}
                    </span>
                    {week.weeklyCount > 0 ? (
                      <div>
                        <div className={`text-xs sm:text-sm font-bold tracking-tight ${
                          week.weeklyPnl > 0 ? 'text-emerald-400' : week.weeklyPnl < 0 ? 'text-rose-400' : 'text-slate-300'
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
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">{tr('Oxirgi Sdelkalar', 'Последние сделки', 'Recent Trades')}</span>
                <Info className="w-3.5 h-3.5 text-slate-400" />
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
                          {(() => {
                            const eff = getEffectiveTradeTimes(t.date, t.time, t.trading_session);
                            return eff.uzbTimeStr ? `${t.date} • ${eff.uzbTimeStr} (${eff.nyTimeStr} ${eff.tzLabel})` : t.date;
                          })()}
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
