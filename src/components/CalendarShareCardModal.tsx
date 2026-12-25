import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  Calendar,
  Smartphone,
  Monitor,
  Image as ImageIcon,
  Upload,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export interface CalendarShareWeek {
  days: Array<{ dayNumber: number; dateStr: string; pnl: number; count: number; inMonth: boolean } | null>;
  weeklyPnl: number;
  weeklyCount: number;
}

interface BackgroundPreset {
  id: string;
  label: string;
  type: 'image' | 'gradient';
  src?: string;
  gradient?: string;
}

const CUSTOM_BG_STORAGE_KEY = 'traderank_share_custom_bgs_v1';

const getBuiltInPresets = (tr: (uz: string, ru: string, en: string) => string): BackgroundPreset[] => [
  {
    id: 'default-dark',
    label: tr('Toza Qora', 'Тёмный', 'Dark'),
    type: 'gradient',
    gradient: 'linear-gradient(135deg, #050811 0%, #0b1222 50%, #04070e 100%)',
  },
  {
    id: 'trading-floor',
    label: tr('Birja Zali', 'Биржевой зал', 'Trading Floor'),
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-trading-floor.jpg`,
  },
  {
    id: 'bruce-wayne',
    label: 'Bruce Wayne',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-bruce-wayne.jpg`,
  },
  {
    id: 'dark-knight',
    label: 'Dark Knight',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-dark-knight.jpg`,
  },
  {
    id: 'absolute-cinema',
    label: 'Cinema',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-cinema.jpg`,
  },
  {
    id: 'john-wick-red',
    label: 'Wick Red',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-john-wick-red.jpg`,
  },
  {
    id: 'scarface',
    label: 'Scarface',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-scarface.jpg`,
  },
  {
    id: 'godfather-1',
    label: 'Godfather',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-godfather-1.jpg`,
  },
  {
    id: 'don-corleone',
    label: 'Don Corleone',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-godfather-dark.jpg`,
  },
];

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
  monthlyProfitFactor?: string;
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
  monthlyProfitFactor = '0.00',
  greenDaysCount,
  redDaysCount,
  monthlyGoal = 0,
  userName = 'Trader',
  userAvatar = '',
}) => {
  const { tr } = useLanguage();
  const [aspect, setAspect] = useState<'post' | 'story'>('post');
  const [selectedBgId, setSelectedBgId] = useState<string>('default-dark');
  const [customBgs, setCustomBgs] = useState<BackgroundPreset[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_BG_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (copied) {
      const t = setTimeout(() => setCopied(false), 2200);
      return () => clearTimeout(t);
    }
  }, [copied]);

  if (!isOpen) return null;

  const builtInPresets = getBuiltInPresets(tr);
  const allPresets = [...builtInPresets, ...customBgs];
  const activeBg = allPresets.find((p) => p.id === selectedBgId) || builtInPresets[0];
  const hasPhotoBg = activeBg.type === 'image' && Boolean(activeBg.src);

  const isProfit = monthlyPnl >= 0;
  const displayUser = (userName || 'Trader').toUpperCase();
  const winRate = monthlyTradesCount > 0 ? ((monthlyWinsCount / monthlyTradesCount) * 100).toFixed(1) : '0.0';
  const weeklyHeader = tr('Haftalik', 'Неделя', 'Weekly');

  const handleUploadBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const newPreset: BackgroundPreset = {
        id: `custom-${Date.now()}`,
        label: file.name.slice(0, 14) || 'Custom',
        type: 'image',
        src: dataUrl,
      };
      const next = [newPreset, ...customBgs].slice(0, 6);
      setCustomBgs(next);
      setSelectedBgId(newPreset.id);
      try {
        localStorage.setItem(CUSTOM_BG_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDeleteCustomBg = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = customBgs.filter((b) => b.id !== id);
    setCustomBgs(next);
    if (selectedBgId === id) setSelectedBgId('default-dark');
    try {
      localStorage.setItem(CUSTOM_BG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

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

    if (hasPhotoBg && activeBg.src) {
      try {
        const bgImg = await loadImageElement(activeBg.src);
        const imgRatio = bgImg.width / bgImg.height;
        const boxRatio = W / H;
        let dw = W;
        let dh = H;
        let dx = 0;
        let dy = 0;
        if (imgRatio > boxRatio) {
          dh = H;
          dw = H * imgRatio;
          dx = (W - dw) / 2;
        } else {
          dw = W;
          dh = W / imgRatio;
          dy = (H - dh) / 2;
        }
        ctx.drawImage(bgImg, dx, dy, dw, dh);

        // Balanced dark cinema scrim so photo shows through while keeping calendar readable
        ctx.fillStyle = 'rgba(5, 8, 17, 0.68)';
        ctx.fillRect(0, 0, W, H);
      } catch {
        // fallback gradient already painted
      }
    }

    const padX = isStory ? 52 : 70;
    const topY = isStory ? 76 : 56;

    // Header Title + Month + Net P&L Pill
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cbd5e1';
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
    ctx.fillStyle = isProfit ? 'rgba(6, 78, 59, 0.72)' : 'rgba(136, 19, 55, 0.72)';
    ctx.beginPath();
    ctx.roundRect(pnlX, topY + 4, pnlW, pnlH, 16);
    ctx.fill();
    ctx.strokeStyle = isProfit ? 'rgba(52, 211, 153, 0.65)' : 'rgba(251, 113, 133, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = isProfit ? '#6ee7b7' : '#fda4af';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pnlStr, pnlX + pnlW / 2, topY + 4 + pnlH / 2 + 1);

    // Optional Monthly Goal Strip
    let gridTop = topY + (isStory ? 92 : 78);
    if (monthlyGoal > 0) {
      const goalPct = Math.max(0, Math.min(999, (monthlyPnl / monthlyGoal) * 100)).toFixed(1);
      const goalText = `🎯 ${tr('Oylik Maqsad:', 'Цель месяца:', 'Monthly Goal:')} ${pnlStr} / $${monthlyGoal.toLocaleString()} (${goalPct}%)`;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
      ctx.beginPath();
      ctx.roundRect(padX, gridTop, W - padX * 2, 42, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
      ctx.lineWidth = 1.4;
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
      ctx.fillStyle = i === 7 ? '#6ee7b7' : '#cbd5e1';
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
          ? hasPhotoBg ? 'rgba(8, 13, 25, 0.72)' : 'rgba(15, 23, 42, 0.55)'
          : isDayGreen
          ? hasPhotoBg ? 'rgba(6, 78, 59, 0.72)' : 'rgba(6, 78, 59, 0.45)'
          : hasPhotoBg ? 'rgba(136, 19, 55, 0.72)' : 'rgba(136, 19, 55, 0.45)';
        ctx.beginPath();
        ctx.roundRect(cx, cy, cellW, cellH, 12);
        ctx.fill();

        ctx.strokeStyle = !hasTrades
          ? hasPhotoBg ? 'rgba(255, 255, 255, 0.14)' : 'rgba(30, 41, 59, 0.9)'
          : isDayGreen
          ? 'rgba(52, 211, 153, 0.6)'
          : 'rgba(251, 113, 133, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Day number
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = hasTrades ? '#f8fafc' : '#64748b';
        ctx.font = `700 ${isStory ? 17 : 15}px ui-monospace, monospace`;
        ctx.fillText(String(day.dayNumber).padStart(2, '0'), cx + 10, cy + 9);

        if (hasTrades) {
          ctx.textAlign = 'right';
          ctx.fillStyle = '#cbd5e1';
          ctx.font = `600 ${isStory ? 14 : 13}px -apple-system, sans-serif`;
          ctx.fillText(`${day.count} ${tr('sd', 'сд', 'tr')}`, cx + cellW - 10, cy + 10);

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isDayGreen ? '#6ee7b7' : '#fda4af';
          ctx.font = `800 ${isStory ? 22 : 20}px ui-monospace, monospace`;
          const dPnl = `${day.pnl >= 0 ? '+' : '-'}$${Math.round(Math.abs(day.pnl)).toLocaleString()}`;
          ctx.fillText(dPnl, cx + cellW / 2, cy + cellH * 0.62);
        }
      });

      // Weekly Column
      const wx = padX + 7 * (cellW + gap);
      const hasWeekTrades = week.weeklyCount > 0;
      const isWeekGreen = week.weeklyPnl >= 0;

      ctx.fillStyle = !hasWeekTrades
        ? hasPhotoBg ? 'rgba(8, 13, 25, 0.66)' : 'rgba(15, 23, 42, 0.4)'
        : isWeekGreen
        ? hasPhotoBg ? 'rgba(6, 78, 59, 0.68)' : 'rgba(16, 185, 129, 0.16)'
        : hasPhotoBg ? 'rgba(136, 19, 55, 0.68)' : 'rgba(244, 63, 94, 0.16)';
      ctx.beginPath();
      ctx.roundRect(wx, cy, cellW, cellH, 12);
      ctx.fill();
      ctx.strokeStyle = !hasWeekTrades
        ? hasPhotoBg ? 'rgba(255, 255, 255, 0.12)' : 'rgba(30, 41, 59, 0.7)'
        : isWeekGreen
        ? 'rgba(52, 211, 153, 0.6)'
        : 'rgba(251, 113, 133, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#cbd5e1';
      ctx.font = `700 ${isStory ? 13 : 12}px -apple-system, sans-serif`;
      ctx.fillText(weeklyHeader.toUpperCase(), wx + cellW / 2, cy + 10);

      if (hasWeekTrades) {
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isWeekGreen ? '#6ee7b7' : '#fda4af';
        ctx.font = `800 ${isStory ? 21 : 19}px ui-monospace, monospace`;
        const wPnl = `${week.weeklyPnl >= 0 ? '+' : '-'}$${Math.abs(week.weeklyPnl).toFixed(0)}`;
        ctx.fillText(wPnl, wx + cellW / 2, cy + cellH * 0.54);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = `600 ${isStory ? 14 : 13}px -apple-system, sans-serif`;
        ctx.fillText(`${week.weeklyCount} ${tr('sdelka', 'сд.', 'tr.')}`, wx + cellW / 2, cy + cellH * 0.8);
      }
    });

    // Monthly Detailed Summary Strip (5 columns including Profit Factor)
    const sumY = H - (isStory ? 195 : 136);
    const sumH = isStory ? 90 : 68;
    ctx.fillStyle = hasPhotoBg ? 'rgba(8, 13, 25, 0.86)' : 'rgba(15, 23, 42, 0.82)';
    ctx.beginPath();
    ctx.roundRect(padX, sumY, gridW, sumH, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const stats = [
      { label: tr('OYLIK SDELKALAR', 'СДЕЛОК ЗА МЕСЯЦ', 'MONTHLY TRADES'), val: `${monthlyTradesCount} ta (${monthlyWinsCount}W/${monthlyLossesCount}L)`, color: '#ffffff' },
      { label: 'WIN RATE', val: `${winRate}%`, color: '#38bdf8' },
      { label: 'PROFIT FACTOR', val: monthlyProfitFactor, color: '#fcd34d' },
      { label: tr('KUNLAR (+/-)', 'ДНИ (+/-)', 'DAYS (+/-)'), val: `${greenDaysCount} / ${redDaysCount}`, color: '#e2e8f0' },
      { label: tr('OYLIK NATIJA', 'ИТОГ МЕСЯЦА', 'MONTH P&L'), val: pnlStr, color: isProfit ? '#34d399' : '#fb7185' },
    ];

    const statW = gridW / stats.length;
    stats.forEach((st, idx) => {
      const sx = padX + idx * statW + 20;
      if (idx > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.moveTo(padX + idx * statW, sumY + 12);
        ctx.lineTo(padX + idx * statW, sumY + sumH - 12);
        ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#94a3b8';
      ctx.font = `700 ${isStory ? 14 : 12}px -apple-system, sans-serif`;
      ctx.fillText(st.label, sx, sumY + (isStory ? 16 : 12));

      ctx.fillStyle = st.color;
      ctx.font = `800 ${isStory ? 22 : 19}px ui-monospace, monospace`;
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
    ctx.fillStyle = 'rgba(203,213,225,0.6)';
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
    ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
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
                {tr('Kunlik, haftalik, Profit Factor va 1 oylik jami sdelkalar hisobotini rasm qilib yuklab oling', 'Скачайте дневные, недельные итоги и Profit Factor одной картинкой для Google Диска', 'Export daily, weekly stats & Profit Factor as PNG for Google Drive')}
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
            <div
              className="relative rounded-2xl border border-white/10 overflow-hidden p-4 space-y-3"
              style={{
                backgroundColor: '#050811',
                backgroundImage:
                  activeBg.type === 'image' && activeBg.src
                    ? `url(${activeBg.src})`
                    : activeBg.gradient,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              {hasPhotoBg && (
                <div className="absolute inset-0 bg-[#050811]/70 pointer-events-none" />
              )}

              <div className="relative z-10 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">P&L KALENDAR • {accountName}</div>
                    <div className="text-base sm:text-lg font-extrabold text-white">{monthLabel}</div>
                  </div>
                  <span className={`px-3 py-1 rounded-xl font-mono font-extrabold text-xs sm:text-sm border backdrop-blur-md ${
                    isProfit ? 'bg-emerald-950/75 border-emerald-400/50 text-emerald-300' : 'bg-rose-950/75 border-rose-400/50 text-rose-300'
                  }`}>
                    {monthlyPnl >= 0 ? '+' : '-'}${Math.abs(monthlyPnl).toFixed(2)}
                  </span>
                </div>

                <div className="grid grid-cols-8 gap-1 text-center text-[9px] font-bold text-slate-300 uppercase">
                  {weekdayLabels.map((w) => <div key={w}>{w}</div>)}
                  <div className="text-emerald-300">{weeklyHeader}</div>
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
                            className={`h-11 sm:h-12 rounded-lg border p-1 flex flex-col justify-between backdrop-blur-md ${
                              d.count === 0
                                ? hasPhotoBg ? 'bg-slate-950/75 border-white/15' : 'bg-slate-950/60 border-slate-800/70'
                                : d.pnl >= 0
                                ? hasPhotoBg ? 'bg-emerald-950/75 border-emerald-400/55' : 'bg-emerald-950/45 border-emerald-500/40'
                                : hasPhotoBg ? 'bg-rose-950/75 border-rose-400/55' : 'bg-rose-950/45 border-rose-500/40'
                            }`}
                          >
                            <div className="flex justify-between text-[8px] font-mono text-slate-300">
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
                      <div className={`h-11 sm:h-12 rounded-lg border p-1 flex flex-col justify-center items-center backdrop-blur-md ${
                        week.weeklyCount === 0
                          ? hasPhotoBg ? 'bg-slate-950/70 border-white/12' : 'bg-slate-950/40 border-slate-800/50'
                          : week.weeklyPnl >= 0
                          ? hasPhotoBg ? 'bg-emerald-950/75 border-emerald-400/55' : 'bg-emerald-500/10 border-emerald-500/40'
                          : hasPhotoBg ? 'bg-rose-950/75 border-rose-400/55' : 'bg-rose-500/10 border-rose-500/40'
                      }`}>
                        {week.weeklyCount > 0 ? (
                          <>
                            <span className={`text-[9px] sm:text-[10px] font-mono font-bold ${week.weeklyPnl >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                              {week.weeklyPnl >= 0 ? '+' : '-'}${Math.abs(week.weeklyPnl).toFixed(0)}
                            </span>
                            <span className="text-[8px] text-slate-300">{week.weeklyCount} sd</span>
                          </>
                        ) : (
                          <span className="text-[9px] text-slate-500">—</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-white/15 text-[11px]">
                  <div className="bg-slate-950/85 backdrop-blur-md rounded-xl px-2.5 py-1.5 border border-white/12">
                    <span className="text-[9px] text-slate-400 block">{tr('Oylik sdelkalar', 'Сделок за месяц', 'Monthly Trades')}</span>
                    <span className="font-mono font-bold text-white">{monthlyTradesCount} ta ({monthlyWinsCount}W/{monthlyLossesCount}L)</span>
                  </div>
                  <div className="bg-slate-950/85 backdrop-blur-md rounded-xl px-2.5 py-1.5 border border-white/12">
                    <span className="text-[9px] text-slate-400 block">Win Rate</span>
                    <span className="font-mono font-bold text-sky-400">{winRate}%</span>
                  </div>
                  <div className="bg-slate-950/85 backdrop-blur-md rounded-xl px-2.5 py-1.5 border border-white/12">
                    <span className="text-[9px] text-slate-400 block">Profit Factor</span>
                    <span className="font-mono font-bold text-amber-300">{monthlyProfitFactor}</span>
                  </div>
                  <div className="bg-slate-950/85 backdrop-blur-md rounded-xl px-2.5 py-1.5 border border-white/12">
                    <span className="text-[9px] text-slate-400 block">{tr('Kunlar (+/-)', 'Дни (+/-)', 'Days (+/-)')}</span>
                    <span className="font-mono font-bold text-slate-200">{greenDaysCount} / {redDaysCount}</span>
                  </div>
                  <div className="bg-slate-950/85 backdrop-blur-md rounded-xl px-2.5 py-1.5 border border-white/12">
                    <span className="text-[9px] text-slate-400 block">{tr('Oylik Natija', 'Итог месяца', 'Month P&L')}</span>
                    <span className={`font-mono font-bold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {monthlyPnl >= 0 ? '+' : '-'}${Math.abs(monthlyPnl).toFixed(2)}
                    </span>
                  </div>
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
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-bold ${
                    aspect === 'post' ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" /> Post (Landscape)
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

            {/* Background Picker */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                  {tr('Fon rasmi', 'Фон', 'Background')}
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                >
                  <Upload className="w-3 h-3" />
                  {tr('+ Yuklash', '+ Фото', '+ Upload')}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadBg}
                  className="hidden"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5 max-h-36 overflow-y-auto pr-1 custom-scrollbar">
                {allPresets.map((bg) => {
                  const isCustom = bg.id.startsWith('custom-');
                  const isSelected = selectedBgId === bg.id;
                  return (
                    <div
                      key={bg.id}
                      onClick={() => setSelectedBgId(bg.id)}
                      className={`relative group cursor-pointer rounded-lg overflow-hidden border h-11 transition ${
                        isSelected
                          ? 'border-emerald-400 ring-2 ring-emerald-500/30'
                          : 'border-slate-800 hover:border-slate-600'
                      }`}
                      style={{
                        backgroundImage: bg.type === 'image' && bg.src ? `url(${bg.src})` : bg.gradient,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    >
                      <div className="absolute inset-0 bg-black/40 flex items-end p-1">
                        <span className="text-[8px] font-bold text-white truncate w-full drop-shadow">
                          {bg.label}
                        </span>
                      </div>
                      {isCustom && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteCustomBg(bg.id, e)}
                          className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/70 text-rose-400 opacity-0 group-hover:opacity-100 transition"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-1">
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
