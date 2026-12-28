import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  Image as ImageIcon,
  Upload,
  Smartphone,
  Monitor,
  Trash2,
  ShieldCheck,
  Link as LinkIcon,
  ExternalLink,
} from 'lucide-react';
import { Trade } from '../types/journal';
import { calculateDisciplineGamification } from '../utils/disciplineGamification';
import { buildDisciplineAuditSnapshot, encodeAuditUrl } from '../utils/disciplineAuditLink';
import { useLanguage } from '../contexts/LanguageContext';

interface DisciplineShareCardModalProps {
  trades: Trade[];
  accountName: string;
  isOpen: boolean;
  onClose: () => void;
  userName?: string;
  userAvatar?: string;
}

interface BackgroundPreset {
  id: string;
  label: string;
  type: 'image' | 'gradient';
  src?: string;
  gradient?: string;
  canvasColors?: [string, string, string];
}

const CUSTOM_BG_STORAGE_KEY = 'traderank_share_custom_bgs_v1';

const getBuiltInPresets = (tr: (uz: string, ru: string, en: string) => string): BackgroundPreset[] => [
  {
    id: 'trading-floor',
    label: tr('Birja Zali (Retro)', 'Биржевой зал', 'Trading Floor'),
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-trading-floor.jpg`,
  },
  {
    id: 'bruce-wayne',
    label: tr('Bruce Wayne', 'Брюс Уэйн', 'Bruce Wayne'),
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
    id: 'john-wick-paris',
    label: 'Wick Paris',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-john-wick-paris.jpg`,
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
  {
    id: 'emerald-noir',
    label: tr('Zumrad Noir', 'Изумрудный Noir', 'Emerald Noir'),
    type: 'gradient',
    gradient: 'radial-gradient(circle at 80% 25%, rgba(16,185,129,0.28) 0%, rgba(15,23,42,0.95) 55%, #050811 100%)',
    canvasColors: ['#10b981', '#0f172a', '#050811'],
  },
  {
    id: 'midnight-gold',
    label: tr('Oltin Tun', 'Полуночное золото', 'Midnight Gold'),
    type: 'gradient',
    gradient: 'radial-gradient(circle at 75% 20%, rgba(245,158,11,0.25) 0%, rgba(17,24,39,0.95) 55%, #07090e 100%)',
    canvasColors: ['#f59e0b', '#111827', '#07090e'],
  },
];

const loadImageElement = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

export const DisciplineShareCardModal: React.FC<DisciplineShareCardModalProps> = ({
  trades,
  accountName,
  isOpen,
  onClose,
  userName = 'Trader',
  userAvatar = '',
}) => {
  const { tr } = useLanguage();
  const [aspect, setAspect] = useState<'post' | 'story'>('post');
  const [selectedBgId, setSelectedBgId] = useState<string>('trading-floor');
  const [customBgs, setCustomBgs] = useState<BackgroundPreset[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_BG_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [copiedImg, setCopiedImg] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const gamification = useMemo(() => calculateDisciplineGamification(trades), [trades]);
  const auditUrl = useMemo(() => {
    if (!isOpen) return '';
    const snap = buildDisciplineAuditSnapshot(trades, accountName, userName, userAvatar);
    return encodeAuditUrl(snap);
  }, [isOpen, trades, accountName, userName, userAvatar]);

  useEffect(() => {
    if (copiedImg) {
      const t = setTimeout(() => setCopiedImg(false), 2200);
      return () => clearTimeout(t);
    }
  }, [copiedImg]);

  useEffect(() => {
    if (copiedLink) {
      const t = setTimeout(() => setCopiedLink(false), 2500);
      return () => clearTimeout(t);
    }
  }, [copiedLink]);

  if (!isOpen) return null;

  const builtInPresets = getBuiltInPresets(tr);
  const allPresets = [...builtInPresets, ...customBgs];
  const activeBg = allPresets.find((p) => p.id === selectedBgId) || builtInPresets[0];

  const isHealthy = gamification.disciplineScore >= 70 && gamification.totalXp >= 0;
  const displayUser = (userName || 'Trader').toUpperCase();
  const xpText = `${gamification.totalXp > 0 ? '+' : ''}${gamification.totalXp.toLocaleString()} XP`;
  const recentDots = [...gamification.evaluatedTrades].slice(0, 8).reverse();
  const compliantTotal = gamification.perfectTradesCount + gamification.goodLossCount;

  const labels = {
    title: tr('INTIZOM INDEKSI', 'ИНДЕКС ДИСЦИПЛИНЫ', 'DISCIPLINE INDEX'),
    streak: tr('SERIYA', 'СЕРИЯ', 'STREAK'),
    best: tr('REKORD', 'РЕКОРД', 'BEST'),
    breaches: tr('XATOLAR', 'ОШИБКИ', 'BREACHES'),
    compliantSub: `${xpText} • ${compliantTotal}/${trades.length} ${tr('qoida bo‘yicha', 'по плану', 'compliant')}`,
  };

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
        // ignore quota error
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDeleteCustomBg = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = customBgs.filter((b) => b.id !== id);
    setCustomBgs(next);
    if (selectedBgId === id) setSelectedBgId('trading-floor');
    try {
      localStorage.setItem(CUSTOM_BG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const renderCardToCanvas = async (): Promise<HTMLCanvasElement> => {
    const isStory = aspect === 'story';
    const W = isStory ? 1080 : 1600;
    const H = isStory ? 1920 : 900;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, W, H);

    if (activeBg.type === 'image' && activeBg.src) {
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
      } catch {
        // fallback
      }
    } else if (activeBg.canvasColors) {
      const [c1, c2, c3] = activeBg.canvasColors;
      const rad = ctx.createRadialGradient(W * 0.78, H * 0.25, 20, W * 0.7, H * 0.35, W * 0.85);
      rad.addColorStop(0, c1 + '55');
      rad.addColorStop(0.5, c2);
      rad.addColorStop(1, c3);
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, W, H);
    }

    const leftGrad = ctx.createLinearGradient(0, 0, W, 0);
    leftGrad.addColorStop(0, 'rgba(6, 10, 18, 0.88)');
    leftGrad.addColorStop(0.55, 'rgba(6, 10, 18, 0.56)');
    leftGrad.addColorStop(1, 'rgba(6, 10, 18, 0.36)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, W, H);

    const vertGrad = ctx.createLinearGradient(0, 0, 0, H);
    vertGrad.addColorStop(0, 'rgba(6, 10, 18, 0.55)');
    vertGrad.addColorStop(0.45, 'rgba(6, 10, 18, 0.15)');
    vertGrad.addColorStop(1, 'rgba(6, 10, 18, 0.88)');
    ctx.fillStyle = vertGrad;
    ctx.fillRect(0, 0, W, H);

    const padX = isStory ? 86 : 96;
    const topY = isStory ? 130 : 94;

    // Top row: Level Pill + Rank + Account
    const levelText = `LEVEL ${gamification.currentRank.level}`;
    ctx.font = `800 ${isStory ? 24 : 20}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    const lvlW = ctx.measureText(levelText).width + 32;
    const pillH = isStory ? 44 : 38;
    ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
    ctx.beginPath();
    ctx.roundRect(padX, topY, lvlW, pillH, 999);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fcd34d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(levelText, padX + lvlW / 2, topY + pillH / 2 + 1);

    let cx = padX + lvlW + 18;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${isStory ? 38 : 34}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    ctx.fillText(gamification.currentRank.titleUz, cx, topY + pillH / 2 + 1);
    cx += ctx.measureText(gamification.currentRank.titleUz).width + 18;

    // Account pill on right
    ctx.font = `700 ${isStory ? 22 : 18}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    const accW = ctx.measureText(accountName).width + 28;
    const accX = W - padX - accW;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.beginPath();
    ctx.roundRect(accX, topY + 2, accW, pillH - 4, 999);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.fillText(accountName, accX + accW / 2, topY + pillH / 2 + 1);

    // Hero Discipline Index
    const heroY = isStory ? H * 0.35 : 275;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.8)';
    ctx.font = `700 ${isStory ? 28 : 22}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    ctx.fillText(labels.title, padX, heroY);

    ctx.save();
    ctx.shadowColor = isHealthy ? 'rgba(16, 185, 129, 0.35)' : 'rgba(245, 158, 11, 0.3)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${isStory ? 132 : 124}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    ctx.fillText(`${gamification.disciplineScore.toFixed(1)}%`, padX, heroY + (isStory ? 132 : 122));
    ctx.restore();

    // Sub pill: XP & compliant count
    const subY = heroY + (isStory ? 162 : 148);
    ctx.font = `700 ${isStory ? 28 : 24}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    const subW = ctx.measureText(labels.compliantSub).width + 48;
    const subH = isStory ? 52 : 44;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
    ctx.beginPath();
    ctx.roundRect(padX, subY, subW, subH, 999);
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#6ee7b7';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels.compliantSub, padX + 24, subY + subH / 2 + 1);

    // Frosted glass 3-col bar
    const statsY = isStory ? H * 0.60 : 565;
    const cols = [
      { label: labels.streak, value: `${gamification.streakNoBreach}` },
      { label: labels.best, value: `${gamification.bestStreakNoBreach}` },
      { label: labels.breaches, value: `${gamification.breachCount}` },
    ];
    const colWidths = cols.map((col) => {
      ctx.font = `700 ${isStory ? 22 : 18}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
      const lw = ctx.measureText(col.label).width;
      ctx.font = `700 ${isStory ? 44 : 38}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      const vw = ctx.measureText(col.value).width;
      return Math.max(lw, vw);
    });
    const innerPadX = 36;
    const innerPadY = 24;
    const colGap = isStory ? 72 : 90;
    const boxW =
      colWidths.reduce((a, b) => a + b, 0) +
      colGap * (cols.length - 1) +
      innerPadX * 2;
    const boxH = isStory ? 136 : 118;

    ctx.fillStyle = 'rgba(10, 15, 28, 0.62)';
    ctx.beginPath();
    ctx.roundRect(padX, statsY, boxW, boxH, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.stroke();

    let colX = padX + innerPadX;
    ctx.textBaseline = 'alphabetic';
    cols.forEach((col, idx) => {
      if (idx > 0) {
        const divX = colX - colGap / 2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.beginPath();
        ctx.moveTo(divX, statsY + 22);
        ctx.lineTo(divX, statsY + boxH - 22);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(148, 163, 184, 0.88)';
      ctx.font = `700 ${isStory ? 22 : 18}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
      ctx.fillText(col.label, colX, statsY + innerPadY + (isStory ? 22 : 18));

      ctx.fillStyle = idx === 2 && gamification.breachCount > 0 ? '#fda4af' : '#ffffff';
      ctx.font = `700 ${isStory ? 44 : 38}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillText(col.value, colX, statsY + innerPadY + (isStory ? 76 : 64));

      colX += colWidths[idx] + colGap;
    });

    // Footer divider & bar
    const footerY = H - (isStory ? 105 : 72);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.moveTo(padX, footerY - (isStory ? 46 : 38));
    ctx.lineTo(W - padX, footerY - (isStory ? 46 : 38));
    ctx.stroke();

    const brandR = isStory ? 20 : 17;
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.roundRect(padX, footerY - brandR, brandR * 2, brandR * 2, 10);
    ctx.fill();
    ctx.fillStyle = '#052e16';
    ctx.font = `900 ${isStory ? 22 : 19}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('T', padX + brandR, footerY + 1);

    let fx = padX + brandR * 2 + 14;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${isStory ? 30 : 25}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    ctx.fillText('TradeRank', fx, footerY + 1);
    fx += ctx.measureText('TradeRank').width + 14;

    ctx.fillStyle = 'rgba(203, 213, 225, 0.5)';
    ctx.fillText('×', fx, footerY + 1);
    fx += ctx.measureText('×').width + 14;

    const avR = isStory ? 20 : 17;
    ctx.save();
    ctx.beginPath();
    ctx.arc(fx + avR, footerY, avR, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    if (userAvatar) {
      try {
        const avImg = await loadImageElement(userAvatar);
        ctx.drawImage(avImg, fx, footerY - avR, avR * 2, avR * 2);
      } catch {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(fx, footerY - avR, avR * 2, avR * 2);
      }
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(fx, footerY - avR, avR * 2, avR * 2);
      ctx.fillStyle = '#34d399';
      ctx.font = `800 ${isStory ? 20 : 16}px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(displayUser.slice(0, 1), fx + avR, footerY + 1);
    }
    ctx.restore();
    fx += avR * 2 + 12;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${isStory ? 26 : 22}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    const clippedUser = displayUser.length > 20 ? `${displayUser.slice(0, 19)}…` : displayUser;
    ctx.fillText(clippedUser, fx, footerY + 1);
    fx += ctx.measureText(clippedUser).width + 12;

    const chkR = isStory ? 13 : 11;
    ctx.beginPath();
    ctx.arc(fx + chkR, footerY, chkR, 0, Math.PI * 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(fx + chkR - 5, footerY);
    ctx.lineTo(fx + chkR - 1, footerY + 4);
    ctx.lineTo(fx + chkR + 6, footerY - 4);
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(110, 231, 183, 0.78)';
    ctx.font = `600 ${isStory ? 22 : 18}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    ctx.fillText('✓ Verified Audit', W - padX, footerY + 1);

    return canvas;
  };

  const handleDownload = async () => {
    setExporting(true);
    try {
      const canvas = await renderCardToCanvas();
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `TradeRank_Checklist_${accountName.replace(/\s+/g, '_')}_${aspect}.png`;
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
        setCopiedImg(true);
      } else {
        await handleDownload();
      }
    } catch {
      await handleDownload();
    } finally {
      setExporting(false);
    }
  };

  const handleCopyAuditLink = async () => {
    try {
      await navigator.clipboard.writeText(auditUrl);
      setCopiedLink(true);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-4xl bg-[#0b101d] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-auto">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-[#070b14]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                {tr('Checklist & Intizom Post / Story + Tekshirish Linki', 'Пост / Сторис Дисциплины + Ссылка для проверки', 'Discipline Post / Story + Verification Link')}
              </h3>
              <p className="text-[11px] text-slate-400">
                {tr('Rasmni Post/Story ga qo‘ying va Google Drive uchun tekshirish linkini oling', 'Скачайте для сторис/поста или скопируйте ссылку-аудит для Google Диска', 'Share as Post/Story or copy public Audit Link for Google Drive')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Live Preview */}
          <div className="lg:col-span-8 flex items-center justify-center bg-[#060911] rounded-2xl border border-slate-800/80 p-4 sm:p-6 min-h-[340px]">
            <div
              className={`keep-dark-card share-preview-surface relative overflow-hidden rounded-2xl shadow-2xl border border-white/10 transition-all duration-300 select-none ${
                aspect === 'post' ? 'w-full aspect-video' : 'w-[260px] sm:w-[290px] aspect-[9/16]'
              }`}
              style={{
                backgroundColor: '#070b14',
                backgroundImage:
                  activeBg.type === 'image' && activeBg.src
                    ? `url(${activeBg.src})`
                    : activeBg.gradient,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(6,10,18,0.88) 0%, rgba(6,10,18,0.52) 58%, rgba(6,10,18,0.34) 100%), linear-gradient(180deg, rgba(6,10,18,0.55) 0%, rgba(6,10,18,0.12) 45%, rgba(6,10,18,0.88) 100%)',
                }}
              />

              <div className={`relative z-10 h-full flex flex-col justify-between ${aspect === 'post' ? 'p-4 sm:p-5' : 'p-5'}`}>
                {/* Top Rank Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] sm:text-xs font-extrabold uppercase">
                      LEVEL {gamification.currentRank.level}
                    </span>
                    <span className="text-white font-extrabold text-sm sm:text-lg tracking-tight">
                      {gamification.currentRank.titleUz}
                    </span>
                  </div>
                  <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-slate-900/65 border border-white/15 text-[10px] font-bold text-slate-200 shrink-0">
                    {accountName}
                  </span>
                </div>

                {/* Middle Hero + Streak Dots + Stats */}
                <div className={aspect === 'post' ? 'space-y-2.5 my-auto' : 'space-y-4 my-auto'}>
                  <div>
                    <div className="text-[10px] sm:text-[11px] font-bold tracking-widest uppercase text-slate-300/80 mb-0.5">
                      {labels.title}
                    </div>
                    <div className={`font-extrabold tracking-tight leading-none text-white ${aspect === 'post' ? 'text-3xl sm:text-4xl' : 'text-4xl'}`}>
                      {gamification.disciplineScore.toFixed(1)}%
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
                        {labels.compliantSub}
                      </span>
                      {recentDots.length > 0 && (
                        <div className="flex items-center gap-1">
                          {recentDots.map((item, idx) => (
                            <span
                              key={`${item.trade.id}-${idx}`}
                              className={`w-4 h-4 rounded flex items-center justify-center text-[9px] font-bold border ${
                                item.reward.type === 'ONE_GOOD_TRADE'
                                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                                  : item.reward.type === 'GOOD_LOSS'
                                  ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                                  : 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                              }`}
                            >
                              {item.reward.type === 'RULE_BREACH' ? '✗' : '✓'}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="inline-flex items-center rounded-xl sm:rounded-2xl bg-slate-950/60 backdrop-blur-md border border-white/12 px-3.5 py-2 sm:px-4 sm:py-2.5 gap-5 sm:gap-7 shadow-lg">
                    <div>
                      <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{labels.streak}</div>
                      <div className="text-sm sm:text-base font-bold text-white font-mono mt-0.5">{gamification.streakNoBreach}</div>
                    </div>
                    <div className="w-px h-6 bg-white/10" />
                    <div>
                      <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{labels.best}</div>
                      <div className="text-sm sm:text-base font-bold text-cyan-300 font-mono mt-0.5">{gamification.bestStreakNoBreach}</div>
                    </div>
                    <div className="w-px h-6 bg-white/10" />
                    <div>
                      <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{labels.breaches}</div>
                      <div className={`text-sm sm:text-base font-bold font-mono mt-0.5 ${gamification.breachCount > 0 ? 'text-rose-300' : 'text-emerald-300'}`}>
                        {gamification.breachCount}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-5 h-5 rounded-md bg-emerald-500 flex items-center justify-center text-[11px] font-black text-emerald-950 shrink-0">
                      T
                    </div>
                    <span className="text-white font-bold text-xs sm:text-sm shrink-0">TradeRank</span>
                    <span className="text-slate-400 text-xs">×</span>
                    {userAvatar ? (
                      <img src={userAvatar} alt={displayUser} className="w-5 h-5 rounded-full object-cover shrink-0" />
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-[10px] font-bold text-emerald-400 shrink-0">
                        {displayUser.slice(0, 1)}
                      </div>
                    )}
                    <span className="text-slate-100 font-bold text-[11px] sm:text-xs truncate max-w-[120px]">
                      {displayUser}
                    </span>
                    <span className="w-3.5 h-3.5 rounded-full bg-sky-400 text-white flex items-center justify-center text-[9px] font-black shrink-0">
                      ✓
                    </span>
                  </div>
                  <span className="text-[10px] sm:text-xs text-emerald-300/80 font-semibold shrink-0">
                    ✓ Verified Audit
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Controls */}
          <div className="lg:col-span-4 space-y-4">
            {/* Format Switcher */}
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                {tr('Format', 'Формат', 'Format')}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAspect('post')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-bold transition ${
                    aspect === 'post'
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Post (16:9)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAspect('story')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-bold transition ${
                    aspect === 'story'
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Story (9:16)</span>
                </button>
              </div>
            </div>

            {/* Public Audit Link Box (for Google Drive / Other accounts) */}
            <div className="p-3 rounded-2xl bg-sky-950/25 border border-sky-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-sky-300 flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5" />
                  {tr('Tekshirish Linki (Google Drive)', 'Ссылка-аудит (Google Диск)', 'Verification Link (Google Drive)')}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                {tr(
                  'Bu linkni Google Disk yoki Telegram ga qo‘ying — boshqa akkaunt yoki odam kirib barcha sdelka va qoidalar bajarilganini tekshira oladi:',
                  'Сохраните ссылку на Google Диск — любой сможет открыть её без входа и проверить соблюдение всех правил:',
                  'Paste this link into Google Drive — anyone can open it without logging in to verify all trades & checklist rules:'
                )}
              </p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyAuditLink}
                  className="flex-1 py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-[11px] flex items-center justify-center gap-1.5 transition"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? tr('Link Nusxalandi!', 'Ссылка скопирована!', 'Link Copied!') : tr('Linkni Nusxalash', 'Копировать ссылку', 'Copy Audit Link')}</span>
                </button>
                <a
                  href={auditUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 flex items-center justify-center"
                  title={tr('Tekshirish sahifasini ochish', 'Открыть страницу проверки', 'Open Audit Page')}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Background Picker */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                  {tr('Fonni tanlang', 'Выберите фон', 'Background')}
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                >
                  <Upload className="w-3 h-3" />
                  {tr('+ O‘z rasmim', '+ Своё фото', '+ Upload')}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadBg}
                  className="hidden"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 max-h-36 overflow-y-auto pr-1 custom-scrollbar">
                {allPresets.map((bg) => {
                  const isCustom = bg.id.startsWith('custom-');
                  const isSelected = selectedBgId === bg.id;
                  return (
                    <div
                      key={bg.id}
                      onClick={() => setSelectedBgId(bg.id)}
                      className={`relative group cursor-pointer rounded-xl overflow-hidden border h-12 transition ${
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
                      <div className="absolute inset-0 bg-black/35 flex items-end p-1">
                        <span className="text-[9px] font-bold text-white truncate w-full drop-shadow">
                          {bg.label}
                        </span>
                      </div>
                      {isCustom && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteCustomBg(bg.id, e)}
                          className="absolute top-1 right-1 p-0.5 rounded bg-black/70 text-rose-400 opacity-0 group-hover:opacity-100 transition"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Export Image Buttons */}
            <div className="space-y-2">
              <button
                type="button"
                disabled={exporting}
                onClick={handleDownload}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition shadow-lg shadow-emerald-500/20 disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span>{tr('Rasmni Yuklab Olish (.png)', 'Скачать картинку (.png)', 'Download Image (.png)')}</span>
              </button>

              <button
                type="button"
                disabled={exporting}
                onClick={handleCopyImage}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition disabled:opacity-60"
              >
                {copiedImg ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-cyan-400" />}
                <span>
                  {copiedImg
                    ? tr('Buferga nusxalandi!', 'Скопировано!', 'Copied!')
                    : tr('Rasmni Nusxalash (Post/Story)', 'Копировать картинку', 'Copy Image')}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
