import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  Smartphone,
  Monitor,
  TrendingUp,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export interface EquityChartPoint {
  dateLabel: string;
  fullDate: string;
  balance: number;
  trailingLimit: number;
  pnl: number;
}

interface EquityShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  accountName: string;
  initialBalance: number;
  currentBalance: number;
  totalNetPnl: number;
  winRate: number;
  totalTrades: number;
  isStaticDD: boolean;
  trailingAmount: number;
  chartPoints: EquityChartPoint[];
  userName?: string;
  userAvatar?: string;
}

const loadImageElement = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

export const EquityShareCardModal: React.FC<EquityShareCardModalProps> = ({
  isOpen,
  onClose,
  accountName,
  initialBalance,
  currentBalance,
  totalNetPnl,
  winRate,
  totalTrades,
  isStaticDD,
  trailingAmount,
  chartPoints,
  userName = 'Trader',
  userAvatar = '',
}) => {
  const { tr } = useLanguage();
  const [aspect, setAspect] = useState<'post' | 'story'>('post');
  const [hideDollar, setHideDollar] = useState(false);
  const [theme, setTheme] = useState<'light' | 'emerald' | 'blue' | 'gold'>('emerald');
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (copied) {
      const t = setTimeout(() => setCopied(false), 2200);
      return () => clearTimeout(t);
    }
  }, [copied]);

  if (!isOpen) return null;

  const isProfit = totalNetPnl >= 0;
  const roiPct = initialBalance > 0 ? (totalNetPnl / initialBalance) * 100 : 0;
  const displayUser = (userName || 'Trader').toUpperCase();
  const formattedDD =
    trailingAmount >= 1000
      ? `${(trailingAmount / 1000).toFixed(trailingAmount % 1000 === 0 ? 0 : 1)}K`
      : `$${trailingAmount}`;
  const ddLabel = isStaticDD ? `Statik Sliv (-${formattedDD})` : `Trailing DD (-${formattedDD})`;

  const isLight = theme === 'light';
  const accentColor = isLight ? '#0a2240' : theme === 'emerald' ? '#10b981' : theme === 'blue' ? '#38bdf8' : '#f59e0b';

  const safePoints = chartPoints.length > 0 ? chartPoints : [{
    dateLabel: 'Start',
    fullDate: '',
    balance: initialBalance,
    trailingLimit: initialBalance - trailingAmount,
    pnl: 0,
  }];

  const allBals = safePoints.map((p) => p.balance);
  const allLimits = safePoints.map((p) => p.trailingLimit);
  const rawMin = Math.min(...allBals, ...allLimits);
  const rawMax = Math.max(...allBals, initialBalance);
  const pad = Math.max((rawMax - rawMin) * 0.14, 80);
  const minVal = rawMin - pad;
  const maxVal = rawMax + pad;
  const range = Math.max(maxVal - minVal, 100);

  const renderCardToCanvas = async (): Promise<HTMLCanvasElement> => {
    const isStory = aspect === 'story';
    const W = isStory ? 1080 : 1600;
    const H = isStory ? 1920 : 900;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    // Background
    if (isLight) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, W, H);
      const margin = isStory ? 28 : 34;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(margin, margin, W - margin * 2, H - margin * 2, 26);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#050811');
      bgGrad.addColorStop(0.5, '#0b1222');
      bgGrad.addColorStop(1, '#04070e');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle ambient glow
      const rad = ctx.createRadialGradient(W * 0.78, H * 0.22, 20, W * 0.75, H * 0.25, W * 0.55);
      rad.addColorStop(0, `${accentColor}28`);
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, W, H);
    }

    const padX = isStory ? 64 : 76;
    const topY = isStory ? 96 : 64;

    // Header
    ctx.textAlign = 'left';
    ctx.fillStyle = isLight ? '#64748b' : '#94a3b8';
    ctx.font = `700 ${isStory ? 22 : 18}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    ctx.fillText(tr('BALANS O‘SISHI GRAFIGI (ACCOUNT BALANCE)', 'ГРАФИК РОСТА БАЛАНСА (ACCOUNT BALANCE)', 'ACCOUNT BALANCE'), padX, topY);

    ctx.fillStyle = isLight ? '#0f172a' : '#ffffff';
    ctx.font = `800 ${isStory ? 44 : 36}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    ctx.fillText(accountName, padX, topY + (isStory ? 54 : 44));

    // KPI Summary Strip
    const kpiY = topY + (isStory ? 105 : 82);
    const kpis = [
      {
        label: tr('JORIY BALANS', 'ТЕКУЩИЙ БАЛАНС', 'BALANCE'),
        val: hideDollar ? '••••••' : `$${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        color: isLight ? '#0f172a' : '#ffffff',
      },
      {
        label: tr('SOF P&L', 'ЧИСТЫЙ P&L', 'NET P&L'),
        val: hideDollar
          ? `${roiPct >= 0 ? '+' : ''}${roiPct.toFixed(2)}%`
          : `${totalNetPnl >= 0 ? '+' : '-'}$${Math.abs(totalNetPnl).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${roiPct >= 0 ? '+' : ''}${roiPct.toFixed(2)}%)`,
        color: isLight ? (isProfit ? '#059669' : '#e11d48') : (isProfit ? '#34d399' : '#fb7185'),
      },
      {
        label: 'WIN RATE',
        val: `${winRate.toFixed(1)}% (${totalTrades} ${tr('sdelka', 'сд.', 'tr.')})`,
        color: isLight ? '#0284c7' : '#38bdf8',
      },
    ];

    let kx = padX;
    kpis.forEach((k) => {
      ctx.fillStyle = isLight ? '#64748b' : '#94a3b8';
      ctx.font = `700 ${isStory ? 20 : 16}px -apple-system, sans-serif`;
      ctx.fillText(k.label, kx, kpiY);
      ctx.fillStyle = k.color;
      ctx.font = `800 ${isStory ? 34 : 28}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillText(k.val, kx, kpiY + (isStory ? 42 : 34));
      const w = Math.max(ctx.measureText(k.label).width, ctx.measureText(k.val).width);
      kx += w + (isStory ? 56 : 78);
    });

    // Chart Card Box
    const chartBoxX = padX;
    const chartBoxY = kpiY + (isStory ? 88 : 68);
    const chartBoxW = W - padX * 2;
    const chartBoxH = isStory ? H - chartBoxY - 190 : H - chartBoxY - 125;

    ctx.fillStyle = isLight ? '#ffffff' : 'rgba(10, 15, 28, 0.72)';
    ctx.beginPath();
    ctx.roundRect(chartBoxX, chartBoxY, chartBoxW, chartBoxH, 24);
    ctx.fill();
    ctx.strokeStyle = isLight ? '#e2e8f0' : 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Legend inside chart box
    ctx.font = `600 ${isStory ? 20 : 16}px -apple-system, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillStyle = isLight ? '#e11d48' : '#fb7185';
    ctx.fillText(`--- ${ddLabel}`, chartBoxX + chartBoxW - 30, chartBoxY + 34);
    const ddTextW = ctx.measureText(`--- ${ddLabel}`).width;
    ctx.fillStyle = accentColor;
    ctx.fillText(`● ${tr('Balans', 'Баланс', 'Equity')}`, chartBoxX + chartBoxW - 55 - ddTextW, chartBoxY + 34);

    // Plot coordinates
    const plotL = chartBoxX + (hideDollar ? 36 : 112);
    const plotR = chartBoxX + chartBoxW - 44;
    const plotT = chartBoxY + 62;
    const plotB = chartBoxY + chartBoxH - 64;
    const plotW = plotR - plotL;
    const plotH = plotB - plotT;

    const getX = (i: number) =>
      safePoints.length <= 1 ? plotL + plotW / 2 : plotL + (i / (safePoints.length - 1)) * plotW;
    const getY = (val: number) => plotB - ((val - minVal) / range) * plotH;

    // Horizontal grid & Y-axis labels
    const steps = 4;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let s = 0; s <= steps; s++) {
      const val = minVal + (range / steps) * s;
      const y = getY(val);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(plotL, y);
      ctx.lineTo(plotR, y);
      ctx.stroke();
      ctx.setLineDash([]);

      if (!hideDollar) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = `600 ${isStory ? 20 : 16}px ui-monospace, monospace`;
        ctx.fillText(`$${Math.round(val).toLocaleString()}`, plotL - 14, y);
      }
    }

    // Drawdown dashed line
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    safePoints.forEach((p, idx) => {
      const x = getX(idx);
      const y = getY(p.trailingLimit);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Area fill under equity line
    const areaGrad = ctx.createLinearGradient(0, plotT, 0, plotB);
    areaGrad.addColorStop(0, `${accentColor}44`);
    areaGrad.addColorStop(1, `${accentColor}00`);
    ctx.fillStyle = areaGrad;
    ctx.beginPath();
    safePoints.forEach((p, idx) => {
      const x = getX(idx);
      const y = getY(p.balance);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(getX(safePoints.length - 1), plotB);
    ctx.lineTo(getX(0), plotB);
    ctx.closePath();
    ctx.fill();

    // Equity line
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    safePoints.forEach((p, idx) => {
      const x = getX(idx);
      const y = getY(p.balance);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Points + Date labels on X-axis + Balance callouts
    const maxLabels = isStory ? 6 : 10;
    const step = Math.max(1, Math.ceil(safePoints.length / maxLabels));
    safePoints.forEach((p, idx) => {
      const x = getX(idx);
      const y = getY(p.balance);

      ctx.beginPath();
      ctx.arc(x, y, safePoints.length > 25 ? 4.5 : 7, 0, Math.PI * 2);
      ctx.fillStyle = isLight ? '#ffffff' : '#070b14';
      ctx.fill();
      ctx.strokeStyle = p.pnl < 0 ? (isLight ? '#e11d48' : '#f43f5e') : accentColor;
      ctx.lineWidth = 3;
      ctx.stroke();

      const isEdge = idx === 0 || idx === safePoints.length - 1;
      if (idx % step === 0 || isEdge) {
        // Date on X-axis
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = isLight ? '#64748b' : '#94a3b8';
        ctx.font = `600 ${isStory ? 18 : 14}px ui-monospace, monospace`;
        ctx.fillText(p.dateLabel, x, plotB + 14);

        // Balance value above key points
        if (!hideDollar && (safePoints.length <= 12 || isEdge)) {
          ctx.textBaseline = 'bottom';
          ctx.fillStyle = isLight ? '#0f172a' : (isEdge ? '#ffffff' : '#cbd5e1');
          ctx.font = `700 ${isStory ? 18 : 14}px ui-monospace, monospace`;
          ctx.fillText(`$${Math.round(p.balance).toLocaleString()}`, x, y - 12);
        }
      }
    });

    // Footer
    const footerY = H - (isStory ? 80 : 54);
    ctx.textBaseline = 'middle';
    const brandR = isStory ? 18 : 16;
    ctx.fillStyle = isLight ? '#0f172a' : '#10b981';
    ctx.beginPath();
    ctx.roundRect(padX, footerY - brandR, brandR * 2, brandR * 2, 9);
    ctx.fill();
    ctx.fillStyle = isLight ? '#ffffff' : '#052e16';
    ctx.font = `900 ${isStory ? 20 : 18}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('T', padX + brandR, footerY + 1);

    let fx = padX + brandR * 2 + 12;
    ctx.textAlign = 'left';
    ctx.fillStyle = isLight ? '#0f172a' : '#ffffff';
    ctx.font = `700 ${isStory ? 26 : 22}px -apple-system, sans-serif`;
    ctx.fillText('TradeRank', fx, footerY + 1);
    fx += ctx.measureText('TradeRank').width + 12;
    ctx.fillStyle = isLight ? '#94a3b8' : 'rgba(203,213,225,0.5)';
    ctx.fillText('×', fx, footerY + 1);
    fx += ctx.measureText('×').width + 12;

    if (userAvatar) {
      try {
        const av = await loadImageElement(userAvatar);
        ctx.save();
        ctx.beginPath();
        ctx.arc(fx + brandR, footerY, brandR, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(av, fx, footerY - brandR, brandR * 2, brandR * 2);
        ctx.restore();
        fx += brandR * 2 + 10;
      } catch {
        // skip
      }
    }

    ctx.fillStyle = isLight ? '#0f172a' : '#f8fafc';
    ctx.font = `700 ${isStory ? 24 : 20}px -apple-system, sans-serif`;
    ctx.fillText(displayUser, fx, footerY + 1);

    ctx.textAlign = 'right';
    ctx.fillStyle = isLight ? '#64748b' : 'rgba(148, 163, 184, 0.7)';
    ctx.font = `500 ${isStory ? 22 : 18}px -apple-system, sans-serif`;
    ctx.fillText('traderank.app', W - padX, footerY + 1);

    return canvas;
  };

  const handleDownload = async () => {
    setExporting(true);
    try {
      const canvas = await renderCardToCanvas();
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `TradeRank_Equity_${accountName.replace(/\s+/g, '_')}_${aspect}.png`;
      a.click();
    } finally {
      setExporting(false);
    }
  };

  const handleCopyImage = async () => {
    setExporting(true);
    try {
      const canvas = await renderCardToCanvas();
      const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      if (blob && navigator.clipboard && 'write' in navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopied(true);
      } else {
        await handleDownload();
      }
    } catch {
      await handleDownload();
    } finally {
      setExporting(false);
    }
  };

  // SVG preview geometry
  const svgW = 640;
  const svgH = 240;
  const pL = 56;
  const pR = 24;
  const pT = 22;
  const pB = 34;
  const pW = svgW - pL - pR;
  const pH = svgH - pT - pB;
  const sx = (i: number) => (safePoints.length <= 1 ? pL + pW / 2 : pL + (i / (safePoints.length - 1)) * pW);
  const sy = (v: number) => pT + pH - ((v - minVal) / range) * pH;
  const eqPath = safePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(i)} ${sy(p.balance)}`).join(' ');
  const ddPath = safePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(i)} ${sy(p.trailingLimit)}`).join(' ');

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-4xl bg-[#0b101d] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-[#070b14]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                {tr('Balans O‘sishi (Equity Curve) — Post & Story', 'График роста баланса — Пост и Сторис', 'Equity Curve — Post & Story')}
              </h3>
              <p className="text-[11px] text-slate-400">
                {tr('Balans, sanalar va drawdown bilan Google Drive / ijtimoiy tarmoqlar uchun tayyor rasm', 'С датами, балансом и просадкой для Google Диска и соцсетей', 'Export crisp balance progression with dates for Google Drive & socials')}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Preview */}
          <div className={`lg:col-span-8 flex items-center justify-center rounded-2xl border p-4 ${isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#060911] border-slate-800/80'}`}>
            <div
              className={`relative rounded-2xl border overflow-hidden p-4 sm:p-5 flex flex-col justify-between ${
                isLight ? 'bg-white border-slate-200 shadow-sm' : 'keep-dark-card share-preview-surface border-white/10 bg-gradient-to-br from-[#060a14] via-[#0b1324] to-[#050811]'
              } ${aspect === 'post' ? 'w-full aspect-video' : 'w-[270px] aspect-[9/16]'}`}
            >
              <div>
                <div className={`text-[9px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  ACCOUNT BALANCE • {accountName}
                </div>
                <div className="flex items-baseline gap-3 mt-1 flex-wrap">
                  <span className={`text-lg sm:text-2xl font-extrabold font-mono ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {hideDollar ? '••••••' : `$${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                  </span>
                  <span className={`text-xs font-bold font-mono ${isLight ? (isProfit ? 'text-emerald-600' : 'text-rose-600') : (isProfit ? 'text-emerald-400' : 'text-rose-400')}`}>
                    {hideDollar ? '' : `${totalNetPnl >= 0 ? '+' : '-'}$${Math.abs(totalNetPnl).toFixed(2)} `}
                    ({roiPct >= 0 ? '+' : ''}{roiPct.toFixed(2)}%)
                  </span>
                  <span className={`text-[11px] font-mono font-bold ${isLight ? 'text-sky-600' : 'text-sky-400'}`}>
                    WR {winRate.toFixed(1)}% ({totalTrades})
                  </span>
                </div>
              </div>

              <div className={`my-2 rounded-xl border p-2 ${isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-slate-950/75 border-white/10'}`}>
                <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto">
                  {[0, 0.33, 0.66, 1].map((t, idx) => {
                    const v = minVal + range * t;
                    const y = sy(v);
                    return (
                      <g key={idx}>
                        <line x1={pL} y1={y} x2={svgW - pR} y2={y} stroke={isLight ? '#e2e8f0' : 'rgba(148,163,184,0.14)'} strokeDasharray="4 4" />
                        {!hideDollar && (
                          <text x={pL - 6} y={y + 3} textAnchor="end" fill={isLight ? '#64748b' : '#94a3b8'} fontSize="10" fontFamily="monospace">
                            ${Math.round(v).toLocaleString()}
                          </text>
                        )}
                      </g>
                    );
                  })}
                  <path d={ddPath} fill="none" stroke={isLight ? '#e11d48' : '#f43f5e'} strokeWidth="1.8" strokeDasharray="5 4" />
                  <path d={eqPath} fill="none" stroke={accentColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  {safePoints.map((p, i) => {
                    const showLbl = i === 0 || i === safePoints.length - 1 || safePoints.length <= 8 || i % Math.ceil(safePoints.length / 6) === 0;
                    return (
                      <g key={i}>
                        <circle cx={sx(i)} cy={sy(p.balance)} r="4" fill={isLight ? '#ffffff' : '#060a14'} stroke={p.pnl < 0 ? (isLight ? '#e11d48' : '#f43f5e') : accentColor} strokeWidth="2.5" />
                        {showLbl && (
                          <text x={sx(i)} y={svgH - 12} textAnchor="middle" fill={isLight ? '#64748b' : '#94a3b8'} fontSize="10" fontFamily="monospace">
                            {p.dateLabel}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className={`flex items-center justify-between text-[11px] pt-1.5 border-t ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
                <span className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>TradeRank × {displayUser} <span className="text-sky-500">✓</span></span>
                <span className={isLight ? 'text-slate-500' : 'text-slate-400'}>traderank.app</span>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="lg:col-span-4 space-y-4">
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Format</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAspect('post')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-bold ${
                    aspect === 'post' ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" /> Post (16:9)
                </button>
                <button
                  type="button"
                  onClick={() => setAspect('story')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-bold ${
                    aspect === 'story' ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" /> Story (9:16)
                </button>
              </div>
            </div>

            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                {tr('Grafik rangi', 'Цвет графика', 'Accent Color')}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'light', label: 'FundingPips White', cls: 'bg-white border border-slate-300' },
                    { id: 'emerald', label: 'Emerald Dark', cls: 'bg-emerald-500' },
                    { id: 'blue', label: 'Sky Blue', cls: 'bg-sky-400' },
                    { id: 'gold', label: 'Gold Dark', cls: 'bg-amber-400' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setTheme(c.id)}
                    className={`py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 ${
                      theme === c.id ? 'border-white bg-slate-800 text-white' : 'border-slate-800 bg-slate-900 text-slate-400'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${c.cls}`} />
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setHideDollar(!hideDollar)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300"
            >
              <span className="flex items-center gap-2">
                {hideDollar ? <EyeOff className="w-3.5 h-3.5 text-amber-400" /> : <Eye className="w-3.5 h-3.5 text-emerald-400" />}
                {tr('$ summani yashirish (faqat %)', 'Скрыть $ сумму (только %)', 'Hide $ (ROI % only)')}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800">{hideDollar ? 'ON' : 'OFF'}</span>
            </button>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                disabled={exporting}
                onClick={handleDownload}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition"
              >
                <Download className="w-4 h-4" />
                <span>{tr('Rasmni Yuklab Olish (.png)', 'Скачать картинку (.png)', 'Download PNG')}</span>
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={handleCopyImage}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-cyan-400" />}
                <span>{copied ? tr('Nusxalandi!', 'Скопировано!', 'Copied!') : tr('Rasmni Nusxalash', 'Копировать картинку', 'Copy Image')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
