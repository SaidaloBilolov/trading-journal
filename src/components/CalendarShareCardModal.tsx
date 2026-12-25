import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  Calendar,
  Smartphone,
  Monitor,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export interface CalendarShareWeek {
  days: Array<{ dayNumber: number; dateStr: string; pnl: number; count: number; inMonth: boolean } | null>;
  weeklyPnl: number;
  weeklyCount: number;
}

interface CalendarShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  accountName: string;
  monthLabel: string;
  weekdayLabels: string[];
  calendarWeeks: CalendarShareWeek[];
  monthlyPnl: number;
  monthlyTradesCount: number;
  monthlyWinsCount: number;
  monthlyLossesCount: number;
  greenDaysCount: number;
  redDaysCount: number;
  monthlyGoal?: number;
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

export const CalendarShareCardModal: React.FC<CalendarShareCardModalProps> = ({
  isOpen,
  onClose,
  accountName,
  monthLabel,
  weekdayLabels,
  calendarWeeks,
  monthlyPnl,
  monthlyTradesCount,
  monthlyWinsCount,
  monthlyLossesCount,
  greenDaysCount,
  redDaysCount,
  monthlyGoal = 0,
  userName = 'Trader',
  userAvatar = '',
}) => {
  const { tr } = useLanguage();
  const [aspect, setAspect] = useState<'post' | 'story'>('post');
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (copied) {
      const t = setTimeout(() => setCopied(false), 2200);
      return () => clearTimeout(t);
    }
  }, [copied]);

  if (!isOpen) return null;

  const isProfit = monthlyPnl >= 0;
  const displayUser = (userName || 'Trader').toUpperCase();
  const winRate = monthlyTradesCount > 0 ? ((monthlyWinsCount / monthlyTradesCount) * 100).toFixed(1) : '0.0';
  const weeklyHeader = tr('Haftalik', 'Неделя', 'Weekly');

  const renderCardToCanvas = async (): Promise<HTMLCanvasElement> => {
    const isStory = aspect === 'story';
    const W = isStory ? 1080 : 1600;
    const H = isStory ? 1920 : 1060;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    // Background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#050811');
    bgGrad.addColorStop(0.5, '#0b1222');
    bgGrad.addColorStop(1, '#04070e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const padX = isStory ? 52 : 70;
    const topY = isStory ? 76 : 56;

    // Header Title + Month + Net P&L Pill
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94a3b8';
    ctx.font = `700 ${isStory ? 20 : 17}px -apple-system, sans-serif`;
    ctx.fillText(`P&L KALENDAR • ${accountName.toUpperCase()}`, padX, topY);

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${isStory ? 44 : 38}px -apple-system, sans-serif`;
    ctx.fillText(monthLabel, padX, topY + (isStory ? 52 : 44));

    // Monthly P&L Badge on right
    const pnlStr = `${monthlyPnl >= 0 ? '+' : '-'}$${Math.abs(monthlyPnl).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    ctx.font = `800 ${isStory ? 34 : 30}px ui-monospace, monospace`;
    const pnlW = ctx.measureText(pnlStr).width + 44;
    const pnlH = isStory ? 56 : 48;
    const pnlX = W - padX - pnlW;
    ctx.fillStyle = isProfit ? 'rgba(16, 185, 129, 0.16)' : 'rgba(244, 63, 94, 0.16)';
    ctx.beginPath();
    ctx.roundRect(pnlX, topY + 4, pnlW, pnlH, 16);
    ctx.fill();
    ctx.strokeStyle = isProfit ? 'rgba(52, 211, 153, 0.5)' : 'rgba(251, 113, 133, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = isProfit ? '#34d399' : '#fb7185';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pnlStr, pnlX + pnlW / 2, topY + 4 + pnlH / 2 + 1);

    // Optional Monthly Goal Strip
    let gridTop = topY + (isStory ? 92 : 78);
    if (monthlyGoal > 0) {
      const goalPct = Math.max(0, Math.min(999, (monthlyPnl / monthlyGoal) * 100)).toFixed(1);
      const goalText = `🎯 ${tr('Oylik Maqsad:', 'Цель месяца:', 'Monthly Goal:')} ${pnlStr} / $${monthlyGoal.toLocaleString()} (${goalPct}%)`;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.1)';
      ctx.beginPath();
      ctx.roundRect(padX, gridTop, W - padX * 2, 42, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fcd34d';
      ctx.font = `700 ${isStory ? 20 : 17}px -apple-system, sans-serif`;
      ctx.fillText(goalText, padX + 18, gridTop + 21);
      gridTop += 58;
    }

    // Weekday headers (7 days + Weekly)
    const cols = 8;
    const gap = isStory ? 8 : 10;
    const gridW = W - padX * 2;
    const cellW = (gridW - gap * (cols - 1)) / cols;
    const headers = [...weekdayLabels, weeklyHeader];

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${isStory ? 18 : 15}px -apple-system, sans-serif`;
    headers.forEach((h, i) => {
      const cx = padX + i * (cellW + gap) + cellW / 2;
      ctx.fillStyle = i === 7 ? '#34d399' : '#94a3b8';
      ctx.fillText(h.toUpperCase(), cx, gridTop + 14);
    });

    const cellsTop = gridTop + 36;
    const numWeeks = Math.max(1, calendarWeeks.length);
    const footerReserved = isStory ? 250 : 178;
    const availH = H - cellsTop - footerReserved;
    const cellH = Math.min(isStory ? 150 : 114, (availH - gap * (numWeeks - 1)) / numWeeks);

    calendarWeeks.forEach((week, wIdx) => {
      const cy = cellsTop + wIdx * (cellH + gap);

      // 7 Days
      week.days.forEach((day, dIdx) => {
        const cx = padX + dIdx * (cellW + gap);
        if (!day) return;

        const hasTrades = day.count > 0;
        const isDayGreen = day.pnl >= 0;

        ctx.fillStyle = !hasTrades
          ? 'rgba(15, 23, 42, 0.55)'
          : isDayGreen
          ? 'rgba(6, 78, 59, 0.42)'
          : 'rgba(136, 19, 55, 0.42)';
        ctx.beginPath();
        ctx.roundRect(cx, cy, cellW, cellH, 12);
        ctx.fill();

        ctx.strokeStyle = !hasTrades
          ? 'rgba(30, 41, 59, 0.9)'
          : isDayGreen
          ? 'rgba(16, 185, 129, 0.45)'
          : 'rgba(244, 63, 94, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Day number
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = hasTrades ? '#e2e8f0' : '#475569';
        ctx.font = `700 ${isStory ? 17 : 15}px ui-monospace, monospace`;
        ctx.fillText(String(day.dayNumber).padStart(2, '0'), cx + 10, cy + 9);

        if (hasTrades) {
          // Trade count
          ctx.textAlign = 'right';
          ctx.fillStyle = '#94a3b8';
          ctx.font = `600 ${isStory ? 14 : 13}px -apple-system, sans-serif`;
          ctx.fillText(`${day.count} ${tr('sd', 'сд', 'tr')}`, cx + cellW - 10, cy + 10);

          // Daily P&L
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isDayGreen ? '#6ee7b7' : '#fda4af';
          ctx.font = `800 ${isStory ? 22 : 20}px ui-monospace, monospace`;
          const dPnl = `${day.pnl >= 0 ? '+' : '-'}$${Math.round(Math.abs(day.pnl)).toLocaleString()}`;
          ctx.fillText(dPnl, cx + cellW / 2, cy + cellH * 0.62);
        }
      });

      // Weekly Column (index 7)
      const wx = padX + 7 * (cellW + gap);
      const hasWeekTrades = week.weeklyCount > 0;
      const isWeekGreen = week.weeklyPnl >= 0;

      ctx.fillStyle = !hasWeekTrades
        ? 'rgba(15, 23, 42, 0.4)'
        : isWeekGreen
        ? 'rgba(16, 185, 129, 0.14)'
        : 'rgba(244, 63, 94, 0.14)';
      ctx.beginPath();
      ctx.roundRect(wx, cy, cellW, cellH, 12);
      ctx.fill();
      ctx.strokeStyle = !hasWeekTrades
        ? 'rgba(30, 41, 59, 0.7)'
        : isWeekGreen
        ? 'rgba(16, 185, 129, 0.5)'
        : 'rgba(244, 63, 94, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#94a3b8';
      ctx.font = `700 ${isStory ? 13 : 12}px -apple-system, sans-serif`;
      ctx.fillText(weeklyHeader.toUpperCase(), wx + cellW / 2, cy + 10);

      if (hasWeekTrades) {
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isWeekGreen ? '#34d399' : '#fb7185';
        ctx.font = `800 ${isStory ? 21 : 19}px ui-monospace, monospace`;
        const wPnl = `${week.weeklyPnl >= 0 ? '+' : '-'}$${Math.abs(week.weeklyPnl).toFixed(0)}`;
        ctx.fillText(wPnl, wx + cellW / 2, cy + cellH * 0.54);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = `600 ${isStory ? 14 : 13}px -apple-system, sans-serif`;
        ctx.fillText(`${week.weeklyCount} ${tr('sdelka', 'сд.', 'tr.')}`, wx + cellW / 2, cy + cellH * 0.8);
      }
    });

    // Monthly Detailed Summary Strip (bottom)
    const sumY = H - (isStory ? 195 : 136);
    const sumH = isStory ? 90 : 68;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.beginPath();
    ctx.roundRect(padX, sumY, gridW, sumH, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const stats = [
      { label: tr('OYLIK SDELKALAR', 'СДЕЛОК ЗА МЕСЯЦ', 'MONTHLY TRADES'), val: `${monthlyTradesCount} ta (${monthlyWinsCount}W / ${monthlyLossesCount}L)`, color: '#ffffff' },
      { label: 'WIN RATE', val: `${winRate}%`, color: '#38bdf8' },
      { label: tr('YUTUQLI / ZARARLI KUN', 'ПЛЮС / МИНУС ДНИ', 'GREEN / RED DAYS'), val: `${greenDaysCount} / ${redDaysCount}`, color: '#e2e8f0' },
      { label: tr('OYLIK NATIJA', 'ИТОГ МЕСЯЦА', 'MONTH NET P&L'), val: pnlStr, color: isProfit ? '#34d399' : '#fb7185' },
    ];

    const statW = gridW / stats.length;
    stats.forEach((st, idx) => {
      const sx = padX + idx * statW + 24;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#94a3b8';
      ctx.font = `700 ${isStory ? 15 : 13}px -apple-system, sans-serif`;
      ctx.fillText(st.label, sx, sumY + (isStory ? 16 : 12));

      ctx.fillStyle = st.color;
      ctx.font = `800 ${isStory ? 24 : 21}px ui-monospace, monospace`;
      ctx.fillText(st.val, sx, sumY + (isStory ? 44 : 34));
    });

    // Footer
    const footerY = H - (isStory ? 56 : 36);
    ctx.textBaseline = 'middle';
    const brandR = 14;
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.roundRect(padX, footerY - brandR, brandR * 2, brandR * 2, 8);
    ctx.fill();
    ctx.fillStyle = '#052e16';
    ctx.font = '900 16px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('T', padX + brandR, footerY + 1);

    let fx = padX + brandR * 2 + 10;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px -apple-system, sans-serif';
    ctx.fillText('TradeRank', fx, footerY + 1);
    fx += ctx.measureText('TradeRank').width + 10;
    ctx.fillStyle = 'rgba(203,213,225,0.5)';
    ctx.fillText('×', fx, footerY + 1);
    fx += ctx.measureText('×').width + 10;

    if (userAvatar) {
      try {
        const av = await loadImageElement(userAvatar);
        ctx.save();
        ctx.beginPath();
        ctx.arc(fx + brandR, footerY, brandR, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(av, fx, footerY - brandR, brandR * 2, brandR * 2);
        ctx.restore();
        fx += brandR * 2 + 8;
      } catch {
        // skip
      }
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 19px -apple-system, sans-serif';
    ctx.fillText(`${displayUser} ✓`, fx, footerY + 1);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
    ctx.font = '500 17px -apple-system, sans-serif';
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
      a.download = `TradeRank_Calendar_${monthLabel.replace(/\s+/g, '_')}_${aspect}.png`;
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

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-5xl bg-[#0b101d] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-[#070b14]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                {tr('Oylik P&L Kalendar — Post & Story', 'Месячный P&L Календарь — Пост и Сторис', 'Monthly P&L Calendar — Post & Story')}
              </h3>
              <p className="text-[11px] text-slate-400">
                {tr('Kunlik, haftalik va 1 oylik jami sdelkalar hisobotini rasm qilib yuklab oling', 'Скачайте дневные, недельные и месячные итоги одной картинкой для Google Диска', 'Export daily, weekly & monthly stats as PNG for Google Drive & socials')}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Preview */}
          <div className="lg:col-span-9 bg-[#060911] rounded-2xl border border-slate-800/80 p-3 sm:p-4">
            <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#060a14] via-[#0b1324] to-[#050811] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">P&L KALENDAR • {accountName}</div>
                  <div className="text-base sm:text-lg font-extrabold text-white">{monthLabel}</div>
                </div>
                <span className={`px-3 py-1 rounded-xl font-mono font-extrabold text-xs sm:text-sm border ${
                  isProfit ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                }`}>
                  {monthlyPnl >= 0 ? '+' : '-'}${Math.abs(monthlyPnl).toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-8 gap-1 text-center text-[9px] font-bold text-slate-400 uppercase">
                {weekdayLabels.map((w) => <div key={w}>{w}</div>)}
                <div className="text-emerald-400">{weeklyHeader}</div>
              </div>

              <div className="space-y-1">
                {calendarWeeks.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-cols-8 gap-1">
                    {week.days.map((d, dIdx) =>
                      !d ? (
                        <div key={dIdx} className="h-11 sm:h-12" />
                      ) : (
                        <div
                          key={d.dateStr}
                          className={`h-11 sm:h-12 rounded-lg border p-1 flex flex-col justify-between ${
                            d.count === 0
                              ? 'bg-slate-950/60 border-slate-800/70'
                              : d.pnl >= 0
                              ? 'bg-emerald-950/40 border-emerald-500/40'
                              : 'bg-rose-950/40 border-rose-500/40'
                          }`}
                        >
                          <div className="flex justify-between text-[8px] font-mono text-slate-400">
                            <span>{String(d.dayNumber).padStart(2, '0')}</span>
                            {d.count > 0 && <span>{d.count}</span>}
                          </div>
                          {d.count > 0 && (
                            <div className={`text-[9px] sm:text-[10px] font-mono font-bold text-center ${d.pnl >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                              {d.pnl >= 0 ? '+' : '-'}${Math.round(Math.abs(d.pnl))}
                            </div>
                          )}
                        </div>
                      )
                    )}
                    <div className={`h-11 sm:h-12 rounded-lg border p-1 flex flex-col justify-center items-center ${
                      week.weeklyCount === 0
                        ? 'bg-slate-950/40 border-slate-800/50'
                        : week.weeklyPnl >= 0
                        ? 'bg-emerald-500/10 border-emerald-500/40'
                        : 'bg-rose-500/10 border-rose-500/40'
                    }`}>
                      {week.weeklyCount > 0 ? (
                        <>
                          <span className={`text-[9px] sm:text-[10px] font-mono font-bold ${week.weeklyPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {week.weeklyPnl >= 0 ? '+' : '-'}${Math.abs(week.weeklyPnl).toFixed(0)}
                          </span>
                          <span className="text-[8px] text-slate-400">{week.weeklyCount} sd</span>
                        </>
                      ) : (
                        <span className="text-[9px] text-slate-600">—</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10 text-[11px]">
                <div className="bg-slate-950/70 rounded-xl px-2.5 py-1.5 border border-slate-800">
                  <span className="text-[9px] text-slate-400 block">{tr('Oylik sdelkalar', 'Сделок за месяц', 'Monthly Trades')}</span>
                  <span className="font-mono font-bold text-white">{monthlyTradesCount} ta ({monthlyWinsCount}W/{monthlyLossesCount}L)</span>
                </div>
                <div className="bg-slate-950/70 rounded-xl px-2.5 py-1.5 border border-slate-800">
                  <span className="text-[9px] text-slate-400 block">Win Rate</span>
                  <span className="font-mono font-bold text-sky-400">{winRate}%</span>
                </div>
                <div className="bg-slate-950/70 rounded-xl px-2.5 py-1.5 border border-slate-800">
                  <span className="text-[9px] text-slate-400 block">{tr('Kunlar (+/-)', 'Дни (+/-)', 'Days (+/-)')}</span>
                  <span className="font-mono font-bold text-slate-200">{greenDaysCount} / {redDaysCount}</span>
                </div>
                <div className="bg-slate-950/70 rounded-xl px-2.5 py-1.5 border border-slate-800">
                  <span className="text-[9px] text-slate-400 block">{tr('Oylik Natija', 'Итог месяца', 'Month P&L')}</span>
                  <span className={`font-mono font-bold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {monthlyPnl >= 0 ? '+' : '-'}${Math.abs(monthlyPnl).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="lg:col-span-3 space-y-4">
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Format</span>
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setAspect('post')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold ${
                    aspect === 'post' ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" /> Post (Landscape)
                </button>
                <button
                  type="button"
                  onClick={() => setAspect('story')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold ${
                    aspect === 'story' ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" /> Story (9:16)
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                disabled={exporting}
                onClick={handleDownload}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition"
              >
                <Download className="w-4 h-4" />
                <span>{tr('Yuklab Olish (.png)', 'Скачать (.png)', 'Download PNG')}</span>
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={handleCopyImage}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-cyan-400" />}
                <span>{copied ? tr('Nusxalandi!', 'Скопировано!', 'Copied!') : tr('Nusxalash', 'Копировать', 'Copy Image')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
