import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Trade, UserSettings, PropAccount } from '../types/journal';
import { calculateDisciplineGamification, evaluateTradeReward } from './disciplineGamification';
import { buildExportFileName } from './excelExport';
import { getEffectiveTradeTimes } from './macroTime';

interface ChartLinkItem {
  label: string;
  url: string;
}

const normalizeUrl = (raw: string): string => {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const extractFieldUrls = (raw?: string): string[] => {
  if (!raw || !raw.trim()) return [];
  const matches = raw.match(/(?:https?:\/\/|www\.)[^\s,;]+/gi);
  if (matches && matches.length > 0) {
    return matches.map(normalizeUrl);
  }
  const trimmed = raw.trim();
  return trimmed.includes('.') ? [normalizeUrl(trimmed)] : [];
};

const CHART_COLUMN_DEFS: Array<{
  key: 'before_photo' | 'in_trade_photo' | 'after_photo' | 'chart_url' | 'smt_nq' | 'smt_es';
  label: string;
}> = [
  { key: 'before_photo', label: 'Before' },
  { key: 'in_trade_photo', label: 'In Trade' },
  { key: 'after_photo', label: 'After' },
  { key: 'chart_url', label: 'Asosiy' },
  { key: 'smt_nq', label: 'SMT NQ' },
  { key: 'smt_es', label: 'SMT ES' },
];

const getFieldUniqueUrls = (raw?: string): string[] => {
  const seen = new Set<string>();
  return extractFieldUrls(raw).filter((u) => {
    if (seen.has(u)) return false;
    seen.add(u);
    return true;
  });
};

export const exportTradesToPDF = (
  trades: Trade[], 
  settings: UserSettings, 
  activeAccount?: PropAccount
): void => {
  const gamification = calculateDisciplineGamification(trades);
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.width; // 841.89 pt
  const pageHeight = doc.internal.pageSize.height; // 595.28 pt

  const initialBalance = activeAccount?.initial_balance || settings.initial_balance || 50000;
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
  const trailingDrawdownAmount = activeAccount?.trailing_drawdown_amount || (isStaticDD ? 1000 : 2000);
  const formattedDDAmount = trailingDrawdownAmount >= 1000
    ? `${(trailingDrawdownAmount / 1000).toFixed(trailingDrawdownAmount % 1000 === 0 ? 0 : 1)}K`
    : `$${trailingDrawdownAmount}`;
  const accountName = activeAccount?.name || 'Tradify 50K';

  const totalTrades = trades.length;
  const wins = trades.filter((t) => t.net_pnl > 0);
  const losses = trades.filter((t) => t.net_pnl < 0);
  const totalNetPnl = trades.reduce((acc, t) => acc + t.net_pnl, 0);
  const currentBalance = initialBalance + totalNetPnl;
  const winRate = totalTrades > 0 ? ((wins.length / totalTrades) * 100).toFixed(1) : '0';
  const profitPercentage = ((totalNetPnl / initialBalance) * 100).toFixed(2);

  // Profit Factor & Expectancy
  const grossProfit = wins.reduce((acc, t) => acc + t.net_pnl, 0);
  const grossLoss = Math.abs(losses.reduce((acc, t) => acc + t.net_pnl, 0));
  const profitFactor = grossLoss > 0 ? (grossProfit / grossLoss).toFixed(2) : grossProfit > 0 ? 'MAX' : '0.00';
  const expectancy = totalTrades > 0 ? (totalNetPnl / totalTrades).toFixed(2) : '0.00';
  const avgWin = wins.length > 0 ? (grossProfit / wins.length).toFixed(2) : '0.00';
  const avgLoss = losses.length > 0 ? (grossLoss / losses.length).toFixed(2) : '0.00';
  const totalCommission = trades.reduce((acc, t) => acc + (t.commission || 0), 0);

  // Largest win & loss
  const largestWin = wins.length > 0 ? Math.max(...wins.map((t) => t.net_pnl)) : 0;
  const largestLoss = losses.length > 0 ? Math.min(...losses.map((t) => t.net_pnl)) : 0;

  // Peak balance & Post-Peak Minimum Drawdown calculation
  let running = initialBalance;
  let peakBalance = initialBalance;
  let maxIdx = 0;
  const chronologicalTrades = [...trades].sort(
    (a, b) => new Date(`${a.date}T${a.time || '12:00'}`).getTime() - new Date(`${b.date}T${b.time || '12:00'}`).getTime()
  );

  const balancePoints: { xIdx: number; balance: number; trailingDd: number; pnl: number }[] = [
    { xIdx: 0, balance: initialBalance, trailingDd: initialBalance - trailingDrawdownAmount, pnl: 0 }
  ];

  chronologicalTrades.forEach((t, i) => {
    running += t.net_pnl;
    if (running > peakBalance) {
      peakBalance = running;
      maxIdx = i + 1;
    }
    const currentTrailingDd = isStaticDD
      ? initialBalance - trailingDrawdownAmount
      : peakBalance - trailingDrawdownAmount;
    balancePoints.push({
      xIdx: i + 1,
      balance: running,
      trailingDd: currentTrailingDd,
      pnl: t.net_pnl
    });
  });

  // Calculate post-peak trough (Eng chuqur tushish / Maksimal Drawdown nuqtasi)
  let lowestBalanceAfterPeak = peakBalance;
  let lowestAfterPeakIdx = maxIdx;

  for (let i = maxIdx; i < balancePoints.length; i++) {
    if (balancePoints[i].balance < lowestBalanceAfterPeak) {
      lowestBalanceAfterPeak = balancePoints[i].balance;
      lowestAfterPeakIdx = i;
    }
  }

  // Fallback to lowest overall if peak was reached on the very last trade
  if (lowestAfterPeakIdx === maxIdx) {
    let overallMin = initialBalance;
    let overallMinIdx = 0;
    balancePoints.forEach((p, idx) => {
      if (p.balance < overallMin) {
        overallMin = p.balance;
        overallMinIdx = idx;
      }
    });
    if (overallMinIdx > 0) {
      lowestBalanceAfterPeak = overallMin;
      lowestAfterPeakIdx = overallMinIdx;
    }
  }

  const maxDrawdownFromPeak = peakBalance - lowestBalanceAfterPeak;
  const trailingLimit = isStaticDD
    ? initialBalance - trailingDrawdownAmount
    : peakBalance - trailingDrawdownAmount;
  const bufferRemaining = Math.max(0, currentBalance - trailingLimit);

  // ==========================================
  // PAGE 1: EXECUTIVE DASHBOARD & EQUITY CHART
  // ==========================================

  // 1. Top Header Banner
  doc.setFillColor(11, 15, 25); // Slate 950
  doc.rect(0, 0, pageWidth, 68, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('TRADERANK — SAVDO JURNALI VA INTIZOM HISOBOTI', 36, 28);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184); // Slate 400
  const marketLabel =
    activeAccount?.market_type === 'perps' || accountName.toLowerCase().includes('perp')
      ? 'Crypto Perps'
      : isStaticDD
      ? 'FX Prop / Lot'
      : activeAccount?.market_type === 'backtest'
      ? 'Backtest Jurnali'
      : 'Futures (MNQ/NQ/MES/MGC)';
  doc.text(
    `Prop Hisob: ${accountName}   |   Sana: ${new Date().toLocaleString('uz-UZ')}   |   Jami sdelkalar: ${totalTrades} ta   |   ${marketLabel}`, 
    36, 48
  );

  // Status Pill
  doc.setFillColor(16, 185, 129); // Emerald
  doc.roundedRect(pageWidth - 140, 20, 104, 26, 4, 4, 'F');
  doc.setTextColor(11, 15, 25);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('JONLI HISOBOT', pageWidth - 128, 36);

  // 2. Summary KPI Cards Grid (2 rows x 5 columns = 10 cards)
  const kpiTop = 78;
  const colCount = 5;
  const gap = 8;
  const cardWidth = (pageWidth - 72 - (colCount - 1) * gap) / colCount; // ~147.5 pt
  const cardHeight = 44;

  const drawKpiCard = (x: number, y: number, label: string, val: string, sub: string, valColor: number[]) => {
    doc.setFillColor(248, 250, 252); // light slate
    doc.roundedRect(x, y, cardWidth, cardHeight, 4, 4, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, y, cardWidth, cardHeight, 4, 4, 'D');

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(label, x + 7, y + 13);

    doc.setFontSize(10.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(valColor[0], valColor[1], valColor[2]);
    doc.text(val, x + 7, y + 27);

    doc.setFontSize(6.8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(sub, x + 7, y + 37);
  };

  // Row 1 (5 Cards: Boshlang'ich, Joriy, Maksimal Pik, Minimal Past, Sof P&L)
  drawKpiCard(36, kpiTop, 'Boshlang‘ich Balans', `$${initialBalance.toLocaleString()}`, `${accountName}`, [15, 23, 42]);
  drawKpiCard(36 + (cardWidth + gap) * 1, kpiTop, 'Joriy Balans', `$${currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, `${totalTrades} ta sdelka`, [15, 23, 42]);
  drawKpiCard(
    36 + (cardWidth + gap) * 2, 
    kpiTop, 
    'Maksimal Balans (Peak)', 
    `$${peakBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 
    `Cho‘qqi: +$${(peakBalance - initialBalance).toFixed(2)}`, 
    [16, 185, 129]
  );
  drawKpiCard(
    36 + (cardWidth + gap) * 3, 
    kpiTop, 
    'Minimal Balans (Pikdan)', 
    `$${lowestBalanceAfterPeak.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 
    `Pikdan DD: -$${maxDrawdownFromPeak.toFixed(2)}`, 
    [244, 63, 94]
  );
  drawKpiCard(
    36 + (cardWidth + gap) * 4, 
    kpiTop, 
    'Sof Foyda / Zarar', 
    `${totalNetPnl >= 0 ? '+' : ''}$${totalNetPnl.toFixed(2)}`, 
    `Daromad: ${Number(profitPercentage) >= 0 ? '+' : ''}${profitPercentage}%`, 
    totalNetPnl >= 0 ? [16, 185, 129] : [244, 63, 94]
  );

  // Row 2 (5 Cards: Win Rate, Profit Factor, Eng Katta Win, Eng Katta Loss, DD Buffer)
  const kpiRow2 = kpiTop + cardHeight + 7;
  drawKpiCard(36, kpiRow2, 'Yutuq Foizi (Win Rate)', `${winRate}%`, `${wins.length}W / ${losses.length}L`, [15, 23, 42]);
  const expNum = Number(expectancy);
  drawKpiCard(36 + (cardWidth + gap) * 1, kpiRow2, 'Profit Factor', `${profitFactor}`, `Kutilma: ${expNum >= 0 ? '+' : '-'}$${Math.abs(expNum).toFixed(2)}`, [16, 185, 129]);
  drawKpiCard(36 + (cardWidth + gap) * 2, kpiRow2, 'Eng Katta Yutuq', `+$${largestWin.toFixed(2)}`, `O‘rtacha: +$${avgWin}`, [16, 185, 129]);
  drawKpiCard(36 + (cardWidth + gap) * 3, kpiRow2, 'Eng Katta Zarar', `-$${Math.abs(largestLoss).toFixed(2)}`, `O‘rtacha: -$${avgLoss}`, [244, 63, 94]);
  drawKpiCard(
    36 + (cardWidth + gap) * 4, 
    kpiRow2, 
    isStaticDD ? 'Statik DD Buferi' : 'Trailing DD Buferi', 
    `$${bufferRemaining.toFixed(2)}`, 
    `Sliv: $${trailingLimit.toFixed(2)}`, 
    bufferRemaining > trailingDrawdownAmount * 0.25 ? [16, 185, 129] : [244, 63, 94]
  );

  // 3. ⭐ VECTOR-DRAWN EQUITY GROWTH & DRAWDOWN CHART ⭐
  const chartX = 36;
  const chartY = kpiRow2 + cardHeight + 14;
  const chartW = pageWidth - 72; // ~770 pt
  const chartH = 210;

  // Chart Frame Background
  doc.setFillColor(15, 23, 42); // slate-900 dark background
  doc.roundedRect(chartX, chartY, chartW, chartH, 6, 6, 'F');
  doc.setDrawColor(30, 41, 59);
  doc.roundedRect(chartX, chartY, chartW, chartH, 6, 6, 'D');

  // Chart Header & Legend
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(`BALANS O‘SISHI VA TUSHISHI GRAFIGI (EQUITY CURVE & ${isStaticDD ? 'STATIC' : 'TRAILING'} DRAWDOWN)`, chartX + 16, chartY + 20);

  // Legend
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');

  // Green line legend
  doc.setDrawColor(16, 185, 129);
  doc.setLineWidth(2.5);
  doc.setLineDashPattern([], 0);
  doc.line(chartX + chartW - 270, chartY + 16, chartX + chartW - 250, chartY + 16);
  doc.setTextColor(203, 213, 225);
  doc.text('Balans (Equity)', chartX + chartW - 245, chartY + 19);

  // Red dashed line legend
  doc.setDrawColor(244, 63, 94);
  doc.setLineWidth(1.5);
  doc.setLineDashPattern([3, 2], 0);
  doc.line(chartX + chartW - 165, chartY + 16, chartX + chartW - 145, chartY + 16);
  doc.setTextColor(203, 213, 225);
  doc.text(`${isStaticDD ? 'Statik' : 'Trailing'} Drawdown (-${formattedDDAmount})`, chartX + chartW - 140, chartY + 19);

  // Chart Plot Area
  const plotLeft = chartX + 54;
  const plotRight = chartX + chartW - 20;
  const plotTop = chartY + 36;
  const plotBottom = chartY + chartH - 24;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  // Determine Min and Max for Y axis
  const allBalances = balancePoints.map((p) => p.balance);
  const allTrailing = balancePoints.map((p) => p.trailingDd);
  const minVal = Math.floor(Math.min(...allBalances, ...allTrailing, initialBalance - trailingDrawdownAmount) / 200) * 200;
  const maxVal = Math.ceil(Math.max(...allBalances, peakBalance + 100) / 200) * 200;
  const valRange = Math.max(maxVal - minVal, 1000);

  const getYCoord = (val: number) => {
    const norm = (val - minVal) / valRange;
    return plotBottom - norm * plotH;
  };

  const getXCoord = (idx: number) => {
    if (balancePoints.length <= 1) return plotLeft;
    return plotLeft + (idx / (balancePoints.length - 1)) * plotW;
  };

  // Draw Horizontal Grid Lines and Y-Axis Labels
  const gridSteps = 4;
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(0.6);
  doc.setLineDashPattern([], 0);
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);

  for (let g = 0; g <= gridSteps; g++) {
    const val = minVal + (valRange / gridSteps) * g;
    const y = getYCoord(val);
    doc.line(plotLeft, y, plotRight, y);
    doc.text(`$${Math.round(val).toLocaleString()}`, chartX + 12, y + 2.5);
  }

  // Draw Initial Balance Reference Line ($50,000)
  const initialY = getYCoord(initialBalance);
  doc.setDrawColor(71, 85, 105);
  doc.setLineWidth(0.8);
  doc.setLineDashPattern([2, 2], 0);
  doc.line(plotLeft, initialY, plotRight, initialY);

  // Draw Trailing Drawdown Dashed Line (Red)
  doc.setDrawColor(244, 63, 94); // rose-500
  doc.setLineWidth(1.4);
  doc.setLineDashPattern([3, 2], 0);

  for (let i = 0; i < balancePoints.length - 1; i++) {
    const x1 = getXCoord(i);
    const y1 = getYCoord(balancePoints[i].trailingDd);
    const x2 = getXCoord(i + 1);
    const y2 = getYCoord(balancePoints[i + 1].trailingDd);
    doc.line(x1, y1, x2, y2);
  }

  // Draw Equity Curve Polyline (Emerald Green)
  doc.setDrawColor(16, 185, 129); // emerald-500
  doc.setLineWidth(2.0);
  doc.setLineDashPattern([], 0);

  for (let i = 0; i < balancePoints.length - 1; i++) {
    const x1 = getXCoord(i);
    const y1 = getYCoord(balancePoints[i].balance);
    const x2 = getXCoord(i + 1);
    const y2 = getYCoord(balancePoints[i + 1].balance);
    doc.line(x1, y1, x2, y2);
  }

  // Start & End Milestone Dots
  const startX = getXCoord(0);
  const startY = getYCoord(initialBalance);
  doc.setFillColor(59, 130, 246); // blue
  doc.circle(startX, startY, 3, 'F');

  const endX = getXCoord(balancePoints.length - 1);
  const endY = getYCoord(currentBalance);
  doc.setFillColor(16, 185, 129); // green
  doc.circle(endX, endY, 3.5, 'F');

  // Peak Milestone Dot & Label (Maksimal Balans)
  if (maxIdx > 0 && maxIdx < balancePoints.length) {
    const peakX = getXCoord(maxIdx);
    const peakY = getYCoord(peakBalance);
    doc.setFillColor(251, 191, 36); // amber
    doc.circle(peakX, peakY, 3.5, 'F');
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(251, 191, 36);
    doc.text(`Pik: $${Math.round(peakBalance).toLocaleString()}`, Math.max(peakX - 16, plotLeft + 4), Math.max(peakY - 5, plotTop + 10));
  }

  // Minimum Drawdown Milestone Dot & Label (Pikdan keyingi eng chuqur drawdown nuqtasi)
  if (lowestAfterPeakIdx > 0 && lowestAfterPeakIdx < balancePoints.length && lowestAfterPeakIdx !== maxIdx) {
    const minX = getXCoord(lowestAfterPeakIdx);
    const minY = getYCoord(lowestBalanceAfterPeak);
    
    // Rose-500 outer dot with white core
    doc.setFillColor(244, 63, 94);
    doc.circle(minX, minY, 3.8, 'F');
    doc.setFillColor(255, 255, 255);
    doc.circle(minX, minY, 1.4, 'F');

    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(244, 63, 94);
    
    const ddText = `Min: $${Math.round(lowestBalanceAfterPeak).toLocaleString()} (-$${Math.round(maxDrawdownFromPeak).toLocaleString()})`;
    const labelY = minY + 10 > plotBottom - 2 ? minY - 6 : minY + 9;
    const labelX = Math.max(minX - 32, plotLeft + 4);
    doc.text(ddText, labelX, labelY);
  }

  // Bottom Timeline Labels
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  if (chronologicalTrades.length > 0) {
    doc.text(`Boshlanish: ${chronologicalTrades[0].date}`, plotLeft, plotBottom + 14);
    const midTrade = chronologicalTrades[Math.floor(chronologicalTrades.length / 2)];
    if (midTrade) {
      doc.text(`O‘rta muddat: ${midTrade.date}`, plotLeft + plotW / 2 - 30, plotBottom + 14);
    }
    doc.text(`Oxirgi sana: ${chronologicalTrades[chronologicalTrades.length - 1].date}`, plotRight - 90, plotBottom + 14);
  }

  // 4. Discipline & Summary Footer Notes on Page 1
  const noteY = chartY + chartH + 10;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(36, noteY, chartW, 52, 4, 4, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(36, noteY, chartW, 52, 4, 4, 'D');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(
    `INTIZOM REYTINGI: Level ${gamification.currentRank.level} (${gamification.currentRank.titleUz})   |   Jami XP: ${gamification.totalXp} XP   |   Intizom: ${gamification.disciplineScore}%   |   Ketma-ket Seriya: ${gamification.streakNoBreach} ta sdelka`, 
    48, noteY + 16
  );

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(
    `• Mukammal sdelkalar (One Good Trade, +100 XP): ${gamification.perfectTradesCount} ta   |   Intizomli zararlar (Good Loss, +50 XP): ${gamification.goodLossCount} ta   |   Qoida buzilishlari (-200 XP): ${gamification.breachCount} ta`,
    48, noteY + 30
  );
  doc.text(
    `• Pikdan keyingi eng chuqur drawdown: -$${maxDrawdownFromPeak.toFixed(2)} (eng past balans: $${lowestBalanceAfterPeak.toFixed(2)}). Xavfsiz bufer: $${bufferRemaining.toFixed(2)}. Qoida: "Diqqatni pulga emas, har bir sdelkani 100% intizom bilan ijro etishga qarating!"`,
    48, noteY + 43
  );

  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('1-sahifa / 2+ (Barcha sdelkalar ro‘yxati keyingi sahifalarda)', pageWidth - 260, pageHeight - 16);

  // ==========================================
  // PAGE 2+: DETAILED NOTION TRADE LOG TABLE
  // ==========================================
  doc.addPage('a4', 'landscape');

  // Page 2 Header Banner
  doc.setFillColor(11, 15, 25);
  doc.rect(0, 0, pageWidth, 42, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(`TRADERANK — SDELKALAR RO‘YXATI (${accountName})`, 24, 26);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(`Jami: ${totalTrades} ta sdelka  |  Yutuq: ${wins.length}  |  Zarar: ${losses.length}  |  Intizom: ${gamification.disciplineScore}% (${gamification.totalXp} XP)`, pageWidth - 330, 26);

  // Determine active separate chart columns present across exported trades
  const usedChartCols = CHART_COLUMN_DEFS.filter((col) =>
    trades.some((t) => getFieldUniqueUrls(t[col.key]).length > 0)
  );
  const activeChartCols = usedChartCols.length > 0 ? usedChartCols : CHART_COLUMN_DEFS.slice(0, 4);
  const baseColCount = 14; // indices 0..13 (Davomiylik olib tashlandi)
  const chartColWidth = Math.min(80, Math.floor((pageWidth - 48 - 498) / activeChartCols.length));

  // Table Data Mapping
  const tableData = trades.map((t, idx) => {
    const isWin = t.net_pnl > 0;
    const isLoss = t.net_pnl < 0;
    const resultText = isWin ? 'Yutuq' : isLoss ? 'Zarar' : 'B/E';
    const rulesText = (t.followed_rules !== undefined ? t.followed_rules : t.session_sweep) ? 'DA' : 'NET';
    const reward = evaluateTradeReward(t);

    const chartCells = activeChartCols.map((col) => {
      const urls = getFieldUniqueUrls(t[col.key]);
      if (urls.length === 0) return '-';
      return urls.length === 1 ? 'Grafik' : urls.map((_, i) => `Grafik ${i + 1}`).join('\n');
    });

    return [
      idx + 1,
      t.date,
      getEffectiveTradeTimes(t.date, t.time, t.trading_session).uzbTimeStr || t.time,
      t.instrument,
      t.direction,
      t.quantity,
      t.entry_price || '-',
      t.stop_loss || '-',
      t.exit_price || '-',
      `${t.net_pnl >= 0 ? '+' : ''}$${t.net_pnl.toFixed(2)}`,
      rulesText,
      reward.shortTag,
      resultText,
      t.rr_ratio !== undefined ? `${t.rr_ratio}` : '-',
      ...chartCells,
    ];
  });

  const dynamicColumnStyles: Record<number, any> = {
    0: { halign: 'center', cellWidth: 18 },
    1: { halign: 'center', cellWidth: 46 },
    2: { halign: 'center', cellWidth: 28 },
    3: { halign: 'center', fontStyle: 'bold', cellWidth: 38 },
    4: { halign: 'center', cellWidth: 36 },
    5: { halign: 'center', cellWidth: 22 },
    6: { halign: 'right', cellWidth: 42 },
    7: { halign: 'right', cellWidth: 42 },
    8: { halign: 'right', cellWidth: 42 },
    9: { halign: 'right', fontStyle: 'bold', cellWidth: 48 },
    10: { halign: 'center', fontStyle: 'bold', cellWidth: 28 },
    11: { halign: 'center', cellWidth: 54 },
    12: { halign: 'center', cellWidth: 30 },
    13: { halign: 'center', cellWidth: 24 },
  };
  activeChartCols.forEach((_, idx) => {
    dynamicColumnStyles[baseColCount + idx] = {
      halign: 'center',
      fontStyle: 'bold',
      cellWidth: chartColWidth,
    };
  });

  autoTable(doc, {
    startY: 50,
    head: [[
      '#',
      'Sana',
      'Vaqt',
      'Para',
      'Pozitsiya',
      'Qty',
      'Kirish',
      'SL',
      'TP',
      'Sof P&L',
      'Qoida',
      'Mukofot & XP',
      'Natija',
      'R:R',
      ...activeChartCols.map((c) => c.label),
    ]],
    body: tableData,
    theme: 'grid',
    rowPageBreak: 'avoid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 7.2,
      fontStyle: 'bold',
      halign: 'center',
      cellPadding: 3,
    },
    bodyStyles: {
      fontSize: 6.8,
      textColor: [30, 41, 59],
      cellPadding: 3,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: dynamicColumnStyles,
    didParseCell: (data) => {
      // Color Sof P&L column
      if (data.section === 'body' && data.column.index === 9) {
        const raw = String(data.cell.raw);
        if (raw.startsWith('+')) {
          data.cell.styles.textColor = [16, 185, 129]; // green
        } else if (raw.startsWith('-')) {
          data.cell.styles.textColor = [244, 63, 94]; // red
        }
      }
      // Color Qoida column (DA / NET)
      if (data.section === 'body' && data.column.index === 10) {
        const raw = String(data.cell.raw);
        if (raw === 'DA') {
          data.cell.styles.textColor = [16, 185, 129];
        } else {
          data.cell.styles.textColor = [244, 63, 94];
        }
      }
      // Separate clickable chart columns
      if (data.section === 'body' && data.column.index >= baseColCount) {
        const chartCol = activeChartCols[data.column.index - baseColCount];
        const tr = trades[data.row.index];
        const urls = tr && chartCol ? getFieldUniqueUrls(tr[chartCol.key]) : [];
        if (urls.length > 0) {
          data.cell.styles.textColor = [37, 99, 235]; // Royal blue link
          if (urls.length > 1) {
            data.cell.styles.minCellHeight = urls.length * 9.5 + 6;
          }
        } else {
          data.cell.styles.textColor = [148, 163, 184];
          data.cell.styles.fontStyle = 'normal';
        }
      }
    },
    willDrawCell: (data) => {
      // Clear default text on chart cells with URLs so each link draws cleanly with exact hit box
      if (data.section === 'body' && data.column.index >= baseColCount) {
        const chartCol = activeChartCols[data.column.index - baseColCount];
        const tr = trades[data.row.index];
        const urls = tr && chartCol ? getFieldUniqueUrls(tr[chartCol.key]) : [];
        if (urls.length > 0) {
          data.cell.text = [];
        }
      }
    },
    didDrawCell: (data) => {
      if (data.section === 'body' && data.column.index >= baseColCount) {
        const chartCol = activeChartCols[data.column.index - baseColCount];
        const tr = trades[data.row.index];
        const urls = tr && chartCol ? getFieldUniqueUrls(tr[chartCol.key]) : [];
        if (urls.length > 0) {
          const fontSize = 6.8;
          const lineStep = 9.5;
          const startY = data.cell.y + Math.max(3, (data.cell.height - urls.length * lineStep) / 2);
          const centerX = data.cell.x + data.cell.width / 2;

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(fontSize);
          doc.setTextColor(37, 99, 235);

          urls.forEach((url, i) => {
            const label = urls.length === 1 ? 'Grafik' : `Grafik ${i + 1}`;
            const boxTopY = startY + i * lineStep;
            const baselineY = boxTopY + fontSize * 0.85;
            doc.text(label, centerX, baselineY, { align: 'center' });
            doc.link(data.cell.x + 2, boxTopY, data.cell.width - 4, lineStep, { url });
          });
        }
      }
    },
    margin: { left: 24, right: 24, bottom: 20 },
  });

  // Save the PDF file
  const fileName = buildExportFileName(activeAccount, 'pdf');
  doc.save(fileName);
};
