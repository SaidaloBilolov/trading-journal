import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  ShieldCheck, 
  CheckCircle, 
  XCircle, 
  BarChart3, 
  Percent, 
  Zap,
  Info,
  Flame,
  ArrowDownCircle,
  Award,
  Calendar,
  Layers,
  Share2
} from 'lucide-react';
import { Trade, UserSettings } from '../types/journal';
import { useLanguage } from '../contexts/LanguageContext';
import { EquityShareCardModal } from './EquityShareCardModal';

interface AnalyticsChartsProps {
  trades: Trade[];
  settings: UserSettings;
  initialBalance?: number;
  trailingDrawdown?: number;
  accountName?: string;
  drawdownType?: 'trailing' | 'static';
  marketType?: 'futures' | 'forex' | 'perps' | 'backtest';
  firm?: string;
  userName?: string;
  userAvatar?: string;
}

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({ 
  trades, 
  settings,
  initialBalance,
  trailingDrawdown = 2000,
  accountName = 'Tradify 50K',
  drawdownType,
  marketType = 'futures',
  firm,
  userName,
  userAvatar,
}) => {
  const { tr } = useLanguage();
  // View mode for Equity Curve: 'daily' (Default - user requested) vs 'trades' (Micro)
  const [viewMode, setViewMode] = useState<'daily' | 'trades'>('daily');
  const [hoveredEquityPoint, setHoveredEquityPoint] = useState<any | null>(null);
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);
  const [isEquityShareOpen, setIsEquityShareOpen] = useState(false);

  const initBal = initialBalance || settings.initial_balance || 50000;
  const trailingAmount = trailingDrawdown || 2000;
  const isStaticDD = drawdownType === 'static' || 
                     (drawdownType !== 'trailing' && (
                       marketType === 'forex' || 
                       marketType === 'perps' ||
                       firm?.toLowerCase().includes('fx') ||
                       firm?.toLowerCase().includes('forex') ||
                       accountName?.toLowerCase().includes('fx') || 
                       accountName?.toLowerCase().includes('forex') ||
                       accountName?.toLowerCase().includes('ftmo') ||
                       accountName?.toLowerCase().includes('funded')));

  const formattedDDAmount = trailingAmount >= 1000 
    ? `${(trailingAmount / 1000).toFixed(trailingAmount % 1000 === 0 ? 0 : 1)}K` 
    : `$${trailingAmount}`;

  // Chronologically sorted trades for proper timeline
  const sortedTrades = useMemo(() => {
    return [...trades].sort((a, b) => {
      return new Date(`${a.date}T${a.time || '12:00'}`).getTime() - new Date(`${b.date}T${b.time || '12:00'}`).getTime();
    });
  }, [trades]);

  // Aggregate Daily P&L for Bar Chart and Daily Equity Curve
  const dailyPnL = useMemo(() => {
    const map = new Map<string, { date: string; pnl: number; trades: number; wins: number; losses: number }>();
    
    sortedTrades.forEach((t) => {
      const existing = map.get(t.date) || { date: t.date, pnl: 0, trades: 0, wins: 0, losses: 0 };
      existing.pnl += t.net_pnl;
      existing.trades += 1;
      if (t.net_pnl > 0) existing.wins += 1;
      else if (t.net_pnl < 0) existing.losses += 1;
      map.set(t.date, existing);
    });

    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [sortedTrades]);

  // 1. Daily End-of-Day (EOD) Equity Points (Clean, Non-crowded)
  const dailyEquityPoints = useMemo(() => {
    let runningBalance = initBal;
    let peakBalance = initBal;

    const points = [
      {
        index: 0,
        tradeId: 'start',
        date: 'Boshlanish',
        time: '',
        label: 'Boshlang‘ich Depozit',
        netPnl: 0,
        tradesCount: 0,
        balance: runningBalance,
        peakBalance: peakBalance,
        drawdownLimit: isStaticDD ? (initBal - trailingAmount) : (peakBalance - trailingAmount),
        buffer: trailingAmount,
      },
    ];

    dailyPnL.forEach((d, i) => {
      runningBalance += d.pnl;
      if (runningBalance > peakBalance) {
        peakBalance = runningBalance;
      }
      const ddLimit = isStaticDD ? (initBal - trailingAmount) : (peakBalance - trailingAmount);
      points.push({
        index: i + 1,
        tradeId: `day-${d.date}`,
        date: d.date,
        time: 'Kun oxiridagi yakun (EOD)',
        label: `${d.date} (${d.pnl >= 0 ? '+' : ''}$${d.pnl.toFixed(2)})`,
        netPnl: d.pnl,
        tradesCount: d.trades,
        balance: runningBalance,
        peakBalance: peakBalance,
        drawdownLimit: ddLimit,
        buffer: Math.max(0, runningBalance - ddLimit),
      });
    });

    return points;
  }, [dailyPnL, initBal, trailingAmount, isStaticDD]);

  // 2. Micro Trade-by-trade Equity Points
  const tradeEquityPoints = useMemo(() => {
    let runningBalance = initBal;
    let peakBalance = initBal;

    const points = [
      {
        index: 0,
        tradeId: 'start',
        date: 'Boshlanish',
        time: '',
        label: 'Boshlang‘ich Depozit',
        netPnl: 0,
        tradesCount: 0,
        balance: runningBalance,
        peakBalance: peakBalance,
        drawdownLimit: isStaticDD ? (initBal - trailingAmount) : (peakBalance - trailingAmount),
        buffer: trailingAmount,
      },
    ];

    sortedTrades.forEach((t, i) => {
      runningBalance += t.net_pnl;
      if (runningBalance > peakBalance) {
        peakBalance = runningBalance;
      }
      const ddLimit = isStaticDD ? (initBal - trailingAmount) : (peakBalance - trailingAmount);
      points.push({
        index: i + 1,
        tradeId: t.id,
        date: t.date,
        time: t.time,
        label: `${t.instrument} (${t.net_pnl >= 0 ? '+' : ''}$${t.net_pnl.toFixed(2)})`,
        netPnl: t.net_pnl,
        tradesCount: 1,
        balance: runningBalance,
        peakBalance: peakBalance,
        drawdownLimit: ddLimit,
        buffer: Math.max(0, runningBalance - ddLimit),
      });
    });

    return points;
  }, [sortedTrades, initBal, trailingAmount, isStaticDD]);

  // Select active points based on mode
  const activeEquityPoints = viewMode === 'daily' ? dailyEquityPoints : tradeEquityPoints;

  // Key KPI Metrics
  const totalTrades = trades.length;
  const wins = trades.filter((t) => t.net_pnl > 0);
  const losses = trades.filter((t) => t.net_pnl < 0);
  const totalNetPnl = trades.reduce((acc, t) => acc + t.net_pnl, 0);
  const totalCommission = trades.reduce((acc, t) => acc + t.commission, 0);
  const currentBalance = initBal + totalNetPnl;

  // Trailing vs Static Drawdown Current Peak & Limit
  const currentPeakBalance = Math.max(initBal, ...activeEquityPoints.map((p) => p.balance));
  const currentTrailingDrawdownLimit = isStaticDD 
    ? (initBal - trailingAmount) 
    : (currentPeakBalance - trailingAmount);
  const currentTrailingBuffer = Math.max(0, currentBalance - currentTrailingDrawdownLimit);
  const currentDrawdownFromPeak = currentBalance - currentPeakBalance;
  const trailingBufferPercent = Math.min(100, (currentTrailingBuffer / trailingAmount) * 100);

  const winRate = totalTrades > 0 ? ((wins.length / totalTrades) * 100).toFixed(1) : '0';
  const grossProfit = wins.reduce((acc, t) => acc + t.net_pnl, 0);
  const grossLoss = Math.abs(losses.reduce((acc, t) => acc + t.net_pnl, 0));
  const profitFactor = grossLoss > 0 ? (grossProfit / grossLoss).toFixed(2) : grossProfit > 0 ? 'MAX' : '0.00';
  const expectancy = totalTrades > 0 ? (totalNetPnl / totalTrades).toFixed(2) : '0.00';
  const avgWin = wins.length > 0 ? (grossProfit / wins.length).toFixed(2) : '0.00';
  const avgLoss = losses.length > 0 ? (grossLoss / losses.length).toFixed(2) : '0.00';

  // Discipline Breakdown (A+ vs Violations)
  const aPlusTrades = trades.filter((t) => t.discipline === 'A_PLUS');
  const aPlusWins = aPlusTrades.filter((t) => t.net_pnl > 0);
  const aPlusNetPnl = aPlusTrades.reduce((acc, t) => acc + t.net_pnl, 0);
  const aPlusWinRate = aPlusTrades.length > 0 ? ((aPlusWins.length / aPlusTrades.length) * 100).toFixed(1) : '0';

  const violationTrades = trades.filter((t) => t.discipline === 'RULE_VIOLATION');
  const violationWins = violationTrades.filter((t) => t.net_pnl > 0);
  const violationNetPnl = violationTrades.reduce((acc, t) => acc + t.net_pnl, 0);
  const violationWinRate = violationTrades.length > 0 ? ((violationWins.length / violationTrades.length) * 100).toFixed(1) : '0';

  // SVG dimensions for Equity Curve
  const minBal = Math.min(...activeEquityPoints.map((p) => p.drawdownLimit)) - 100;
  const maxBal = Math.max(...activeEquityPoints.map((p) => p.peakBalance)) + 150;
  const range = maxBal - minBal || 1;

  const svgWidth = 840;
  const svgHeight = 300;
  const padX = 60;
  const padY = 30;

  const getX = (idx: number) => {
    if (activeEquityPoints.length <= 1) return padX;
    return padX + (idx / (activeEquityPoints.length - 1)) * (svgWidth - padX * 2);
  };

  const getY = (val: number) => {
    return svgHeight - padY - ((val - minBal) / range) * (svgHeight - padY * 2);
  };

  const linePath = useMemo(() => {
    if (activeEquityPoints.length === 0) return '';
    if (activeEquityPoints.length === 1) return `M ${getX(0)} ${getY(activeEquityPoints[0].balance)}`;
    let d = `M ${getX(0)} ${getY(activeEquityPoints[0].balance)}`;
    for (let i = 0; i < activeEquityPoints.length - 1; i++) {
      const x1 = getX(i);
      const y1 = getY(activeEquityPoints[i].balance);
      const x2 = getX(i + 1);
      const y2 = getY(activeEquityPoints[i + 1].balance);
      const cx = (x1 + x2) / 2;
      d += ` C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;
    }
    return d;
  }, [activeEquityPoints, minBal, range]);

  const trailingLinePath = activeEquityPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx)} ${getY(p.drawdownLimit)}`)
    .join(' ');

  const areaPath = `${linePath} L ${getX(activeEquityPoints.length - 1)} ${svgHeight - padY} L ${getX(0)} ${svgHeight - padY} Z`;

  const fmtUsd = (val: number, decimals = 2) =>
    Math.abs(val).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  const roiPct = initBal > 0 ? (totalNetPnl / initBal) * 100 : 0;

  // Daily Bar Chart Dimensions
  const maxDailyPnl = Math.max(10, ...dailyPnL.map((d) => Math.abs(d.pnl)));

  // Hovered day for Bar Chart
  const hoveredDay = hoveredBarIndex !== null ? dailyPnL[hoveredBarIndex] : null;

  return (
    <div className="space-y-5">
      {/* 1. Summary KPI Metric Cards (Skymetrics Strip) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {/* Joriy Balans */}
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">{tr('Joriy Balans', 'Текущий баланс', 'Current Balance')}</span>
            <span className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md ${
              roiPct >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}>
              {roiPct >= 0 ? '+' : ''}{roiPct.toFixed(1)}%
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-bold tracking-tight text-white font-mono my-1.5">
            ${fmtUsd(currentBalance)}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            {tr('Boshlang‘ich:', 'Начальный:', 'Initial:')} ${fmtUsd(initBal, 0)}
          </div>
        </div>

        {/* Qolgan Bufer */}
        <div className={`border rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-sm transition-colors ${
          currentTrailingBuffer < (trailingAmount * 0.25)
            ? 'bg-rose-950/35 border-rose-500/40'
            : currentTrailingBuffer < (trailingAmount * 0.5)
            ? 'bg-amber-950/25 border-amber-500/35'
            : 'bg-[#0b101b] border-slate-800'
        }`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">
              {isStaticDD ? tr('Statik Bufer', 'Статик буфер', 'Static Buffer') : tr('Trailing Bufer', 'Trailing буфер', 'Trailing Buffer')}
            </span>
            <span className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md ${
              currentTrailingBuffer > trailingAmount * 0.25 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
            }`}>
              {isStaticDD ? tr('Statik', 'Статик', 'Static') : 'Trailing'}
            </span>
          </div>
          <div className={`text-xl sm:text-2xl font-bold tracking-tight font-mono my-1.5 ${
            currentTrailingBuffer < trailingAmount * 0.25 ? 'text-rose-400' : 'text-emerald-400'
          }`}>
            ${fmtUsd(currentTrailingBuffer)}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            {tr('Sliv:', 'Лимит:', 'Limit:')} ${fmtUsd(currentTrailingDrawdownLimit, 0)}
          </div>
        </div>

        {/* Sof P&L */}
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">{tr('Sof Foyda / Zarar', 'Чистый P&L', 'Net P&L')}</span>
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400">
              {winRate}% WR
            </span>
          </div>
          <div className={`text-xl sm:text-2xl font-bold tracking-tight font-mono tabular-nums my-1.5 ${
            totalNetPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
          }`}>
            {totalNetPnl > 0 ? '+' : totalNetPnl < 0 ? '-' : ''}${fmtUsd(totalNetPnl)}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            {totalTrades} {tr('ta sdelka jami', 'сделок всего', 'trades total')}
          </div>
        </div>

        {/* Boshlang'ich / Pik Balans */}
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">
              {isStaticDD ? tr('Boshlang‘ich', 'Стартовый', 'Starting') : tr('Pik Balans', 'Пик баланса', 'Peak Balance')}
            </span>
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
              {wins.length}W / {losses.length}L
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-bold tracking-tight text-white font-mono my-1.5">
            ${fmtUsd(isStaticDD ? initBal : currentPeakBalance)}
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            {isStaticDD ? (
              <span>{tr('O‘sish:', 'Рост:', 'Return:')} <strong className={roiPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{roiPct >= 0 ? '+' : ''}{roiPct.toFixed(2)}%</strong></span>
            ) : (
              <span>{tr('Pikdan:', 'От пика:', 'From peak:')} <span className={currentDrawdownFromPeak < 0 ? 'text-rose-400' : 'text-slate-400'}>-${fmtUsd(Math.abs(currentDrawdownFromPeak))}</span></span>
            )}
          </div>
        </div>
      </div>

      {/* Drawdown Visual Bar Alert (Clean Minimal Bar) */}
      <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-semibold text-white">
              {isStaticDD
                ? `${formattedDDAmount} Statik Drawdown Qalqoni (${accountName})`
                : `${formattedDDAmount} Trailing Drawdown Qalqoni (${accountName})`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
              {isStaticDD ? tr('Start:', 'Старт:', 'Start:') : tr('Pik:', 'Пик:', 'Peak:')}{' '}
              <strong className="text-white">${fmtUsd(isStaticDD ? initBal : currentPeakBalance, 0)}</strong>
            </span>
            <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-400 font-semibold">
              {tr('Limit:', 'Лимит:', 'Limit:')} ${fmtUsd(currentTrailingDrawdownLimit, 0)}
            </span>
            <span className={`px-2 py-0.5 rounded-md font-semibold ${
              currentTrailingBuffer < trailingAmount * 0.25 ? 'bg-rose-500/15 text-rose-400' : 'bg-emerald-500/15 text-emerald-400'
            }`}>
              {tr('Bufer:', 'Буфер:', 'Buffer:')} ${fmtUsd(currentTrailingBuffer)}
            </span>
          </div>
        </div>

        <div className="w-full bg-slate-800/80 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              currentTrailingBuffer < (trailingAmount * 0.2) ? 'bg-rose-500' : currentTrailingBuffer < (trailingAmount * 0.4) ? 'bg-amber-400' : 'bg-emerald-500'
            }`}
            style={{ width: `${Math.max(4, trailingBufferPercent)}%` }}
          />
        </div>
      </div>

      {/* 2. Balans O‘sishi va Tushishi Grafigi */}
      <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-800 gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>
                {isStaticDD
                  ? tr('Balans & Statik Drawdown (Equity Curve)', 'Баланс и статик просадка', 'Equity Curve & Static DD')
                  : tr('Balans & Trailing Drawdown (Equity Curve)', 'Баланс и плавающая просадка', 'Equity Curve & Trailing DD')}
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {viewMode === 'daily'
                ? tr('Kunlik yakuniy balans (EOD) dinamikasi', 'Дневной баланс (EOD) без лишнего шума', 'Daily end-of-day (EOD) balance progression')
                : tr('Har bir sdelka bo‘yicha batafsil balans', 'Подробная кривая по каждой сделке', 'Trade-by-trade balance curve')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-3 text-[11px] font-mono mr-1">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-0.5 bg-emerald-400 rounded-full" />
                {tr('Balans', 'Баланс', 'Balance')}
              </span>
              <span className="flex items-center gap-1.5 text-rose-400 font-semibold">
                <span className="w-2.5 h-0.5 bg-rose-500 rounded-full" />
                {isStaticDD ? `Limit (-${formattedDDAmount})` : `Trailing (-${formattedDDAmount})`}
              </span>
            </div>

            <div className="flex items-center p-0.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-medium">
              <button
                type="button"
                onClick={() => setViewMode('daily')}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === 'daily'
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>{tr('Kunlik', 'Дни', 'Daily')}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('trades')}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === 'trades'
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{tr('Sdelkalar', 'Сделки', 'Trades')} ({trades.length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsEquityShareOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 font-medium text-xs flex items-center gap-1.5 transition cursor-pointer"
              title={tr('Balans grafigini Post/Story uchun yuklab olish', 'Скачать график для Поста/Сторис', 'Share Equity Curve')}
            >
              <Share2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>{tr('Post / Story', 'Пост / Сторис', 'Post / Story')}</span>
            </button>
          </div>
        </div>

        {/* Interactive SVG Chart */}
        <div className="relative mt-4">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-auto min-h-[240px] overflow-visible"
          >
            <defs>
              <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22c55e" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#22c55e" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid lines */}
            {[0.15, 0.4, 0.65, 0.9].map((ratio) => {
              const yVal = padY + ratio * (svgHeight - padY * 2);
              const labelVal = maxBal - ratio * range;
              return (
                <g key={ratio}>
                  <line
                    x1={padX}
                    y1={yVal}
                    x2={svgWidth - padX}
                    y2={yVal}
                    stroke="rgba(161, 161, 170, 0.16)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padX - 8}
                    y={yVal + 3}
                    fill="#71717a"
                    fontSize="10"
                    textAnchor="end"
                    fontFamily="monospace"
                  >
                    ${labelVal >= 1000 ? `${(labelVal / 1000).toFixed(1)}k` : labelVal.toFixed(0)}
                  </text>
                </g>
              );
            })}

            {/* Area Fill */}
            <path d={areaPath} fill="url(#equityGrad)" />

            {/* Trailing / Static Drawdown Line */}
            <path
              d={trailingLinePath}
              fill="none"
              stroke="#ef4444"
              strokeWidth="1.75"
              strokeDasharray="5 4"
              strokeLinecap="round"
            />

            {/* Main Smooth Balance Curve */}
            <path
              d={linePath}
              fill="none"
              stroke="#22c55e"
              strokeWidth={viewMode === 'daily' ? '2.5' : '2'}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Interactive Points */}
            {activeEquityPoints.map((point, idx) => {
              const cx = getX(idx);
              const cy = getY(point.balance);
              const isHovered = hoveredEquityPoint?.index === idx;
              const radius = isHovered ? 6 : viewMode === 'daily' ? 4 : 2.5;

              return (
                <g
                  key={point.tradeId + idx}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredEquityPoint(point)}
                  onMouseLeave={() => setHoveredEquityPoint(null)}
                >
                  {isHovered && (
                    <circle cx={cx} cy={cy} r={10} fill="rgba(34, 197, 94, 0.18)" />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="#ffffff"
                    stroke={point.netPnl >= 0 ? '#22c55e' : '#ef4444'}
                    strokeWidth="2.2"
                    className="transition-all duration-150"
                  />
                  <circle cx={cx} cy={cy} r={14} fill="transparent" />
                </g>
              );
            })}
          </svg>

          {/* Clean Hover Tooltip Card */}
          {hoveredEquityPoint && (
            <div className="absolute top-2 right-4 p-3.5 rounded-xl bg-[#0b101b] border border-slate-800 shadow-lg text-xs space-y-1.5 font-mono pointer-events-none z-20 min-w-[210px]">
              <div className="font-sans font-semibold flex items-center justify-between gap-4 pb-1.5 border-b border-slate-800">
                <span className="text-white">{hoveredEquityPoint.date}</span>
                <span className="text-[11px] text-slate-400">{hoveredEquityPoint.time}</span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400">P&L:</span>
                <span className={`font-semibold ${hoveredEquityPoint.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {hoveredEquityPoint.netPnl >= 0 ? '+' : '-'}${fmtUsd(hoveredEquityPoint.netPnl)}
                  {hoveredEquityPoint.tradesCount > 0 && (
                    <span className="text-slate-400 font-normal ml-1">({hoveredEquityPoint.tradesCount})</span>
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400">{tr('Balans:', 'Баланс:', 'Balance:')}</span>
                <span className="text-white font-semibold">${fmtUsd(hoveredEquityPoint.balance)}</span>
              </div>

              <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-800">
                <span className="text-slate-400">{tr('Bufer:', 'Буфер:', 'Buffer:')}</span>
                <span className={`font-semibold ${hoveredEquityPoint.buffer < 500 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  ${fmtUsd(hoveredEquityPoint.buffer)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. Kunlik P&L Kapsula Ustunli Grafigi & Intizom Tahlili */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Kunlik P&L Capsule Bar Chart */}
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-400" />
                <span>{tr('Kunlik P&L Natijalari', 'Дневной P&L', 'Daily P&L Breakdown')}</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">{tr('Yashil va qizil savdo kunlari', 'Прибыльные и убыточные дни', 'Green vs red days')}</p>
            </div>

            {hoveredDay ? (
              <div className="px-2.5 py-1 rounded-lg bg-[#070b14] border border-slate-800 font-mono text-xs flex items-center gap-2">
                <span className="text-white font-semibold">{hoveredDay.date}:</span>
                <span className={`font-semibold ${hoveredDay.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {hoveredDay.pnl >= 0 ? '+' : '-'}${fmtUsd(hoveredDay.pnl)}
                </span>
                <span className="text-slate-400 text-[11px]">
                  ({hoveredDay.wins}W/{hoveredDay.losses}L)
                </span>
              </div>
            ) : (
              <span className="text-[11px] font-mono text-slate-400">
                {dailyPnL.length} {tr('ta kun', 'дн.', 'days')}
              </span>
            )}
          </div>

          <div className="relative mt-4">
            {dailyPnL.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                {tr('Hozircha kunlik ma’lumot yo‘q', 'Пока нет дневных данных', 'No daily data yet')}
              </div>
            ) : (
              <div className="overflow-x-auto pt-8 pb-1 no-scrollbar">
                <div className={`flex items-end justify-between gap-2.5 h-44 px-2 border-b border-slate-800 pb-2 ${dailyPnL.length > 14 ? 'min-w-[620px]' : 'w-full'}`}>
                  {dailyPnL.map((day, idx) => {
                    const isGreen = day.pnl >= 0;
                    const barHeightPct = Math.min(100, (Math.abs(day.pnl) / maxDailyPnl) * 100);
                    const isHovered = hoveredBarIndex === idx;

                    return (
                      <div
                        key={day.date}
                        className="flex-1 flex flex-col items-center justify-end h-full relative cursor-pointer"
                        onMouseEnter={() => setHoveredBarIndex(idx)}
                        onMouseLeave={() => setHoveredBarIndex(null)}
                      >
                        {isHovered && (
                          <div className="absolute -top-7 bg-[#070b14] border border-slate-800 px-2 py-0.5 rounded-md text-[10px] font-mono whitespace-nowrap z-20 shadow-sm pointer-events-none">
                            <span className={isGreen ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                              {isGreen ? '+' : '-'}${fmtUsd(day.pnl)}
                            </span>
                          </div>
                        )}

                        <div
                          className={`w-full max-w-[24px] rounded-full transition-all duration-200 ${
                            isGreen
                              ? isHovered ? 'bg-emerald-400' : 'bg-emerald-500'
                              : isHovered ? 'bg-rose-400' : 'bg-rose-500'
                          }`}
                          style={{ height: `${Math.max(12, barHeightPct)}%` }}
                        />

                        <span className={`text-[10px] font-mono mt-2 truncate max-w-full ${
                          isHovered ? 'text-white font-semibold' : 'text-slate-400'
                        }`}>
                          {day.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Intizom Tahlili */}
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div className="pb-3 border-b border-slate-800">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span>{tr('Qoida vs Qoidabuzarlik Tahlili', 'Дисциплина: По плану vs Ошибки', 'Rules vs Violations')}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {tr('Intizomli kirishlar va qoida buzilgan sdelkalar solishtiruvi', 'Сравнение системных и ошибочных сделок', 'Rule-compliant setups vs breaches')}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 my-4">
            <div className="p-4 rounded-xl bg-[#070b14] border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-emerald-400 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" />
                  A+ Setup
                </span>
                <span className="font-mono text-[11px] text-slate-400">{aPlusWinRate}% WR</span>
              </div>
              <div className="text-xl font-bold tracking-tight text-white font-mono">
                {aPlusNetPnl >= 0 ? '+' : '-'}${fmtUsd(aPlusNetPnl)}
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                {aPlusTrades.length} {tr('ta sdelka', 'сделок', 'trades')}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#070b14] border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-rose-400 flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" />
                  {tr('Qoidasiz', 'Нарушения', 'Breaches')}
                </span>
                <span className="font-mono text-[11px] text-slate-400">{violationWinRate}% WR</span>
              </div>
              <div className="text-xl font-bold tracking-tight text-white font-mono">
                {violationNetPnl >= 0 ? '+' : '-'}${fmtUsd(violationNetPnl)}
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                {violationTrades.length} {tr('ta sdelka', 'сделок', 'trades')}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#070b14] border border-slate-800 space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span>{tr('Profit Factor / Expectancy:', 'Profit Factor / Ожидание:', 'Profit Factor / Expectancy:')}</span>
              <strong className="text-white font-mono">{profitFactor} • {Number(expectancy) >= 0 ? '+' : '-'}${Math.abs(Number(expectancy)).toFixed(2)}</strong>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>{tr('O‘rtacha Yutuq / Zarar:', 'Сред. профит / убыток:', 'Avg Win / Loss:')}</span>
              <strong className="font-mono text-white">
                <span className="text-emerald-400">+${avgWin}</span> / <span className="text-rose-400">-${avgLoss}</span>
              </strong>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>{tr('Jami komissiya:', 'Общая комиссия:', 'Total commissions:')}</span>
              <strong className="text-rose-400 font-mono">-${totalCommission.toFixed(2)}</strong>
            </div>
          </div>
        </div>
      </div>

      <EquityShareCardModal
        isOpen={isEquityShareOpen}
        onClose={() => setIsEquityShareOpen(false)}
        accountName={accountName}
        initialBalance={initBal}
        currentBalance={currentBalance}
        totalNetPnl={totalNetPnl}
        winRate={Number(winRate)}
        totalTrades={totalTrades}
        isStaticDD={isStaticDD}
        trailingAmount={trailingAmount}
        chartPoints={activeEquityPoints.map((p) => ({
          dateLabel: p.date === 'Boshlanish' ? 'Start' : p.date.slice(5),
          fullDate: p.date,
          balance: p.balance,
          trailingLimit: p.drawdownLimit,
          pnl: p.netPnl,
        }))}
        userName={userName}
        userAvatar={userAvatar}
      />
    </div>
  );
};
