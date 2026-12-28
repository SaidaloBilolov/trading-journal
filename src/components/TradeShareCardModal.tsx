import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  Image as ImageIcon,
  Upload,
  Smartphone,
  Monitor,
  Eye,
  EyeOff,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { Trade, PropAccount } from '../types/journal';
import { useLanguage } from '../contexts/LanguageContext';

interface TradeShareCardModalProps {
  trade: Trade | null;
  isOpen: boolean;
  onClose: () => void;
  accounts?: PropAccount[];
  activeAccount?: PropAccount;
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
    id: 'godfather-respect',
    label: 'Respect',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-godfather-respect.jpg`,
  },
  {
    id: 'michael-corleone',
    label: 'Michael',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-michael-corleone.jpg`,
  },
  {
    id: 'goodfellas-trio',
    label: 'Goodfellas I',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-goodfellas-trio.jpg`,
  },
  {
    id: 'goodfellas-4',
    label: 'Goodfellas II',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-goodfellas-4.jpg`,
  },
  {
    id: 'goodfellas-smoke',
    label: 'Smoke',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-goodfellas-smoke.jpg`,
  },
  {
    id: 'irishman-bar',
    label: 'Mob Bar',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-irishman-bar.jpg`,
  },
  {
    id: 'deniro-noir',
    label: 'Irishman Noir',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-deniro-noir.jpg`,
  },
  {
    id: 'mob-legends',
    label: 'Mob Legends',
    type: 'image',
    src: `${import.meta.env.BASE_URL}share-bg-mob-legends.jpg`,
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
  {
    id: 'wallstreet-blue',
    label: tr('Wall Street Ko‘k', 'Уолл-стрит Синий', 'Wall Street Blue'),
    type: 'gradient',
    gradient: 'radial-gradient(circle at 82% 30%, rgba(14,165,233,0.28) 0%, rgba(15,23,42,0.96) 55%, #040711 100%)',
    canvasColors: ['#0ea5e9', '#0f172a', '#040711'],
  },
  {
    id: 'crimson-noir',
    label: tr('Qizil Noir', 'Алый Noir', 'Crimson Noir'),
    type: 'gradient',
    gradient: 'radial-gradient(circle at 78% 25%, rgba(244,63,94,0.26) 0%, rgba(17,24,39,0.96) 55%, #09050a 100%)',
    canvasColors: ['#f43f5e', '#111827', '#09050a'],
  },
];

const getInstrumentVisual = (symbol: string) => {
  const s = (symbol || 'NAS100').toUpperCase();
  if (s.includes('NAS') || s.includes('US100') || s.includes('MNQ') || s.includes('NQ')) {
    return { badgeText: '100', bg: '#0084b4', fg: '#ffffff' };
  }
  if (s.includes('XAU') || s.includes('MGC') || s === 'GC' || s.includes('GOLD')) {
    return { badgeText: 'Au', bg: '#eab308', fg: '#0f172a' };
  }
  if (s.includes('BTC')) {
    return { badgeText: '₿', bg: '#f97316', fg: '#ffffff' };
  }
  if (s.includes('ETH')) {
    return { badgeText: 'Ξ', bg: '#6366f1', fg: '#ffffff' };
  }
  if (s.includes('SOL')) {
    return { badgeText: 'S', bg: '#a855f7', fg: '#ffffff' };
  }
  if (s.includes('EUR')) {
    return { badgeText: '€', bg: '#2563eb', fg: '#ffffff' };
  }
  if (s.includes('GBP')) {
    return { badgeText: '£', bg: '#0284c7', fg: '#ffffff' };
  }
  if (s.includes('US30') || s.includes('SPX') || s.includes('MES') || s === 'ES') {
    return { badgeText: 'S', bg: '#10b981', fg: '#ffffff' };
  }
  return { badgeText: s.slice(0, 1) || 'T', bg: '#10b981', fg: '#ffffff' };
};

const formatShortDate = (dateStr: string, lang: 'uz' | 'ru' | 'en') => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const monthsUz = ['yan.', 'fev.', 'mar.', 'apr.', 'may', 'iyun', 'iyul', 'avg.', 'sen.', 'okt.', 'noy.', 'dek.'];
  const monthsRu = ['янв.', 'фев.', 'мар.', 'апр.', 'мая', 'июн.', 'июл.', 'авг.', 'сен.', 'окт.', 'ноя.', 'дек.'];
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const list = lang === 'ru' ? monthsRu : lang === 'en' ? monthsEn : monthsUz;
  return lang === 'en' ? `${list[m - 1]} ${d}` : `${d} ${list[m - 1]}`;
};

const formatPrice = (val: number) => {
  if (!val && val !== 0) return '—';
  if (val === 0) return '—';
  return val.toLocaleString('en-US', { maximumFractionDigits: 4 });
};

const loadImageElement = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

export const TradeShareCardModal: React.FC<TradeShareCardModalProps> = ({
  trade,
  isOpen,
  onClose,
  accounts = [],
  activeAccount,
  userName = 'Trader',
  userAvatar = '',
}) => {
  const { tr, lang } = useLanguage();
  const [aspect, setAspect] = useState<'post' | 'story'>('post');
  const [hideDollar, setHideDollar] = useState(false);
  const [showPrices, setShowPrices] = useState(true);
  const [selectedBgId, setSelectedBgId] = useState<string>('trading-floor');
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

  if (!isOpen || !trade) return null;

  const builtInPresets = getBuiltInPresets(tr);
  const allPresets = [...builtInPresets, ...customBgs];
  const activeBg = allPresets.find((p) => p.id === selectedBgId) || builtInPresets[0];

  // Market-aware size label
  const tradeAcc = accounts.find((a) => a.id === trade.account_id) || activeAccount;
  const firm = (tradeAcc?.firm || '').toLowerCase();
  const accName = (tradeAcc?.name || trade.account_name || '').toLowerCase();
  const instUpper = (trade.instrument || '').toUpperCase();
  const isPerps =
    tradeAcc?.market_type === 'perps' ||
    firm.includes('perp') ||
    accName.includes('perp') ||
    instUpper.endsWith('USDT') ||
    instUpper.endsWith('USDC');
  const isFx =
    !isPerps &&
    (tradeAcc?.market_type === 'forex' ||
      tradeAcc?.market_type === 'backtest' ||
      firm.includes('fx') ||
      firm.includes('forex') ||
      firm.includes('ftmo') ||
      firm.includes('fundednext') ||
      accName.includes('fx') ||
      accName.includes('forex') ||
      instUpper.includes('NAS') ||
      instUpper.includes('US100') ||
      instUpper.includes('US30') ||
      instUpper.includes('SPX') ||
      instUpper.includes('USD') ||
      instUpper.includes('EUR') ||
      instUpper.includes('GBP'));
  const isMicroFutures = instUpper.startsWith('MNQ') || instUpper.startsWith('MES') || instUpper.startsWith('MGC');

  const sizeText = isFx
    ? `${trade.quantity} ${tr('lot', 'лотов', 'lots')}`
    : isPerps
    ? `${trade.quantity} ${tr('ta', 'шт', 'units')}`
    : `${trade.quantity} ${isMicroFutures ? tr('mikro', 'микро', 'micro') : tr('kontrakt', 'контр.', 'contr.')}`;

  const isProfit = trade.net_pnl >= 0;
  const pnlSign = trade.net_pnl >= 0 ? '+' : '-';
  const formattedDollar = `${pnlSign}$${Math.abs(trade.net_pnl).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  const rrVal = Number(trade.rr_ratio) || 0;
  const pctVal = Number(trade.pnl_percent) || 0;
  const subMetricText =
    rrVal !== 0
      ? `${rrVal > 0 ? '+' : ''}${rrVal.toFixed(2)}R ${tr('daromad', 'доходность', 'return')}`
      : `${pctVal >= 0 ? '+' : ''}${pctVal.toFixed(2)}% ${tr('balansdan', 'от баланса', 'ROI')}`;

  const heroValue = hideDollar
    ? rrVal !== 0
      ? `${rrVal > 0 ? '+' : ''}${rrVal.toFixed(2)}R`
      : `${pctVal >= 0 ? '+' : ''}${pctVal.toFixed(2)}%`
    : formattedDollar;

  const instVisual = getInstrumentVisual(trade.instrument);
  const shortDate = formatShortDate(trade.date, lang);
  const displayUser = (userName || 'Trader').toUpperCase();

  const labels = {
    netPnl: hideDollar ? tr('NATIJA', 'РЕЗУЛЬТАТ', 'RESULT') : tr('SOF P&L', 'ЧИСТЫЙ P&L', 'NET P&L'),
    entry: tr('KIRISH', 'ВХОД', 'ENTRY'),
    exit: tr('CHIQISH', 'ВЫХОД', 'EXIT'),
    size: tr('HAJM', 'РАЗМЕР', 'SIZE'),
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
        // Ignore quota exceeded for very large images; active state still works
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

    // 1. Background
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
        // fallback dark background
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

    // 2. Cinematic dark scrim for crisp readability
    const leftGrad = ctx.createLinearGradient(0, 0, W, 0);
    leftGrad.addColorStop(0, 'rgba(6, 10, 18, 0.86)');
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

    // Subtle ambient accent glow behind P&L
    const glowGrad = ctx.createRadialGradient(W * 0.18, H * 0.42, 10, W * 0.18, H * 0.42, W * 0.45);
    glowGrad.addColorStop(0, isProfit ? 'rgba(16, 185, 129, 0.18)' : 'rgba(244, 63, 94, 0.18)');
    glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, W, H);

    const padX = isStory ? 86 : 96;
    const topY = isStory ? 130 : 94;

    // 3. Top Header Row: Icon + Instrument + Direction Pill + Date
    const badgeR = isStory ? 30 : 26;
    ctx.beginPath();
    ctx.arc(padX + badgeR, topY + badgeR, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = instVisual.bg;
    ctx.fill();

    ctx.fillStyle = instVisual.fg;
    const badgeFontSize =
      instVisual.badgeText.length >= 3
        ? isStory ? 22 : 19
        : isStory ? 30 : 26;
    ctx.font = `800 ${badgeFontSize}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(instVisual.badgeText, padX + badgeR, topY + badgeR + 1);

    let cursorX = padX + badgeR * 2 + 20;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    const instFontSize = isStory ? 44 : 38;
    ctx.font = `800 ${instFontSize}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    ctx.fillText(trade.instrument.toUpperCase(), cursorX, topY + badgeR + 2);
    cursorX += ctx.measureText(trade.instrument.toUpperCase()).width + 20;

    // Direction pill (Green for Long, Rose for Short)
    const isLongDir = trade.direction === 'Long';
    const dirText = `${isLongDir ? '↗' : '↘'} ${trade.direction.toUpperCase()}`;
    ctx.font = `800 ${isStory ? 24 : 20}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    const dirTextW = ctx.measureText(dirText).width;
    const pillW = dirTextW + 32;
    const pillH = isStory ? 44 : 38;
    const pillY = topY + badgeR - pillH / 2;
    ctx.fillStyle = isLongDir ? 'rgba(16, 185, 129, 0.22)' : 'rgba(244, 63, 94, 0.22)';
    ctx.beginPath();
    ctx.roundRect(cursorX, pillY, pillW, pillH, 12);
    ctx.fill();
    ctx.strokeStyle = isLongDir ? 'rgba(52, 211, 153, 0.65)' : 'rgba(251, 113, 133, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = isLongDir ? '#34d399' : '#fb7185';
    ctx.textAlign = 'center';
    ctx.fillText(dirText, cursorX + pillW / 2, topY + badgeR + 1);
    cursorX += pillW + 20;

    // Date
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.font = `600 ${isStory ? 30 : 25}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    ctx.fillText(shortDate, cursorX, topY + badgeR + 2);

    // Top-right A+ Setup / Strategy badge
    const topRightLabel =
      trade.discipline === 'A_PLUS'
        ? '★ A+ SETUP'
        : trade.strategy_name
        ? trade.strategy_name
        : `${trade.checklist_score}/${trade.checklist_total || 5}`;
    if (topRightLabel) {
      ctx.font = `700 ${isStory ? 22 : 18}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
      const trW = ctx.measureText(topRightLabel).width + 28;
      const trH = isStory ? 40 : 34;
      const trX = W - padX - trW;
      const trY = topY + badgeR - trH / 2;
      ctx.fillStyle = trade.discipline === 'A_PLUS' ? 'rgba(16, 185, 129, 0.16)' : 'rgba(15, 23, 42, 0.65)';
      ctx.beginPath();
      ctx.roundRect(trX, trY, trW, trH, 999);
      ctx.fill();
      ctx.strokeStyle = trade.discipline === 'A_PLUS' ? 'rgba(52, 211, 153, 0.45)' : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = trade.discipline === 'A_PLUS' ? '#6ee7b7' : 'rgba(226, 232, 240, 0.85)';
      ctx.textAlign = 'center';
      ctx.fillText(topRightLabel, trX + trW / 2, topY + badgeR + 1);
    }

    // 4. Hero P&L Section
    const heroY = isStory ? H * 0.36 : 275;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
    ctx.font = `700 ${isStory ? 28 : 22}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    ctx.fillText(labels.netPnl, padX, heroY);

    ctx.save();
    ctx.shadowColor = isProfit ? 'rgba(16, 185, 129, 0.35)' : 'rgba(244, 63, 94, 0.35)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = isProfit ? '#ffffff' : '#fda4af';
    const heroFontSize = isStory ? 132 : 124;
    ctx.font = `800 ${heroFontSize}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    ctx.fillText(heroValue, padX, heroY + (isStory ? 132 : 122));
    ctx.restore();

    // R-multiple / ROI glass pill below hero
    const subY = heroY + (isStory ? 162 : 148);
    ctx.font = `700 ${isStory ? 30 : 25}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
    const subTextW = ctx.measureText(subMetricText).width;
    const subPadX = 24;
    const subH = isStory ? 54 : 44;
    ctx.fillStyle = isProfit ? 'rgba(16, 185, 129, 0.16)' : 'rgba(244, 63, 94, 0.16)';
    ctx.beginPath();
    ctx.roundRect(padX, subY, subTextW + subPadX * 2, subH, 999);
    ctx.fill();
    ctx.strokeStyle = isProfit ? 'rgba(52, 211, 153, 0.4)' : 'rgba(251, 113, 133, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = isProfit ? '#6ee7b7' : '#fda4af';
    ctx.textBaseline = 'middle';
    ctx.fillText(subMetricText, padX + subPadX, subY + subH / 2 + 1);

    // 5. Execution 3-column Frosted Glass Card
    const statsY = isStory ? H * 0.60 : 565;
    const cols = showPrices
      ? [
          { label: labels.entry, value: formatPrice(trade.entry_price) },
          { label: labels.exit, value: formatPrice(trade.exit_price) },
          { label: labels.size, value: sizeText },
        ]
      : [{ label: labels.size, value: sizeText }];

    const colWidths = cols.map((col) => {
      ctx.font = `700 ${isStory ? 22 : 18}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
      const lw = ctx.measureText(col.label).width;
      ctx.font = `700 ${isStory ? 42 : 36}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      const vw = ctx.measureText(col.value).width;
      return Math.max(lw, vw);
    });
    const innerPadX = isStory ? 34 : 36;
    const innerPadY = isStory ? 28 : 24;
    const colGap = isStory ? 56 : 74;
    const boxW =
      colWidths.reduce((a, b) => a + b, 0) +
      colGap * Math.max(0, cols.length - 1) +
      innerPadX * 2;
    const boxH = isStory ? 136 : 118;

    ctx.fillStyle = 'rgba(10, 15, 28, 0.62)';
    ctx.beginPath();
    ctx.roundRect(padX, statsY, Math.min(boxW, W - padX * 2), boxH, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    let colX = padX + innerPadX;
    ctx.textBaseline = 'alphabetic';
    cols.forEach((col, idx) => {
      if (idx > 0) {
        const divX = colX - colGap / 2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(divX, statsY + 22);
        ctx.lineTo(divX, statsY + boxH - 22);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(148, 163, 184, 0.88)';
      ctx.font = `700 ${isStory ? 22 : 18}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
      ctx.fillText(col.label, colX, statsY + innerPadY + (isStory ? 22 : 18));

      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${isStory ? 42 : 36}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillText(col.value, colX, statsY + innerPadY + (isStory ? 76 : 64));

      colX += colWidths[idx] + colGap;
    });

    // 6. Footer Bar: hairline divider + TradeRank × User Name ✓   |   traderank.app
    const footerY = H - (isStory ? 105 : 72);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, footerY - (isStory ? 46 : 38));
    ctx.lineTo(W - padX, footerY - (isStory ? 46 : 38));
    ctx.stroke();

    // Brand icon mark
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

    // User avatar circle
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

    // Verified blue checkmark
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

    // Right watermark
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
    ctx.font = `500 ${isStory ? 24 : 20}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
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
      a.download = `TradeRank_${trade.instrument}_${trade.date}_${aspect}.png`;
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
        // Fallback: download if clipboard image write is unsupported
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
      <div className="w-full max-w-4xl bg-[#0b101d] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-auto">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-[#070b14]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">
                {tr('Post & Story Uchun Sdelka Kartasi', 'Карточка сделки для Поста и Истории', 'Trade Card for Post & Story')}
              </h3>
              <p className="text-[11px] text-slate-400">
                {tr('Twitter/X, Instagram Story va Telegram uchun tayyor rasm', 'Готовое изображение для Twitter/X, Instagram Story и Telegram', 'Ready-to-post visual for X, Instagram Stories & Telegram')}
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
          {/* Live Card Preview */}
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
              {/* Cinematic Dark Overlay */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(6,10,18,0.88) 0%, rgba(6,10,18,0.52) 58%, rgba(6,10,18,0.34) 100%), linear-gradient(180deg, rgba(6,10,18,0.55) 0%, rgba(6,10,18,0.12) 45%, rgba(6,10,18,0.88) 100%)',
                }}
              />

              {/* Subtle Ambient Glow */}
              <div
                className="absolute -left-10 top-1/4 w-64 h-64 rounded-full blur-3xl pointer-events-none"
                style={{
                  background: isProfit ? 'rgba(16,185,129,0.16)' : 'rgba(244,63,94,0.16)',
                }}
              />

              {/* Card Inner Content */}
              <div className={`relative z-10 h-full flex flex-col justify-between ${aspect === 'post' ? 'p-4 sm:p-5' : 'p-5'}`}>
                {/* Top Instrument Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
                    <div
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-extrabold shadow ${
                        instVisual.badgeText.length >= 3 ? 'text-[10px] sm:text-[11px] tracking-tighter' : 'text-xs sm:text-sm'
                      }`}
                      style={{ backgroundColor: instVisual.bg, color: instVisual.fg }}
                    >
                      {instVisual.badgeText}
                    </div>
                    <span className="text-white font-extrabold text-base sm:text-xl tracking-tight">
                      {trade.instrument.toUpperCase()}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-lg border text-[10px] sm:text-xs font-extrabold uppercase tracking-wider ${
                        trade.direction === 'Long'
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                          : 'bg-rose-500/20 border-rose-400/60 text-rose-300'
                      }`}
                    >
                      {trade.direction === 'Long' ? '↗ LONG' : '↘ SHORT'}
                    </span>
                    <span className="text-xs sm:text-sm text-slate-200/80 font-medium">
                      {shortDate}
                    </span>
                  </div>

                  <span
                    className={`hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border backdrop-blur-md shrink-0 ${
                      trade.discipline === 'A_PLUS'
                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                        : 'bg-slate-900/60 border-white/15 text-slate-200/85'
                    }`}
                  >
                    {trade.discipline === 'A_PLUS'
                      ? '★ A+ SETUP'
                      : trade.strategy_name || `${trade.checklist_score}/${trade.checklist_total || 5}`}
                  </span>
                </div>

                {/* Middle Hero + Frosted Glass Stats */}
                <div className={aspect === 'post' ? 'space-y-2.5 sm:space-y-3 my-auto' : 'space-y-4 my-auto'}>
                  <div>
                    <div className="text-[10px] sm:text-[11px] font-bold tracking-widest uppercase text-slate-300/80 mb-0.5">
                      {labels.netPnl}
                    </div>
                    <div
                      className={`font-extrabold tracking-tight leading-none drop-shadow-[0_4px_18px_rgba(16,185,129,0.22)] ${
                        aspect === 'post' ? 'text-3xl sm:text-4xl' : 'text-4xl'
                      } ${isProfit ? 'text-white' : 'text-rose-300'}`}
                    >
                      {heroValue}
                    </div>
                    <div className="mt-1.5 sm:mt-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-bold border backdrop-blur-md ${
                          isProfit
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                            : 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                        }`}
                      >
                        {subMetricText}
                      </span>
                    </div>
                  </div>

                  <div className="inline-flex flex-wrap items-center rounded-xl sm:rounded-2xl bg-slate-950/60 backdrop-blur-md border border-white/12 px-3.5 py-2 sm:px-4 sm:py-2.5 gap-4 sm:gap-6 shadow-lg">
                    {showPrices && (
                      <>
                        <div>
                          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                            {labels.entry}
                          </div>
                          <div className="text-xs sm:text-base font-bold text-white font-mono mt-0.5">
                            {formatPrice(trade.entry_price)}
                          </div>
                        </div>
                        <div className="w-px h-6 bg-white/10" />
                        <div>
                          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                            {labels.exit}
                          </div>
                          <div className="text-xs sm:text-base font-bold text-white font-mono mt-0.5">
                            {formatPrice(trade.exit_price)}
                          </div>
                        </div>
                        <div className="w-px h-6 bg-white/10" />
                      </>
                    )}
                    <div>
                      <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                        {labels.size}
                      </div>
                      <div className="text-xs sm:text-base font-bold text-white font-mono mt-0.5">
                        {sizeText}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Brand × User */}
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
                    <span className="text-slate-100 font-bold text-[11px] sm:text-xs truncate max-w-[130px]">
                      {displayUser}
                    </span>
                    <span className="w-3.5 h-3.5 rounded-full bg-sky-400 text-white flex items-center justify-center text-[9px] font-black shrink-0">
                      ✓
                    </span>
                  </div>
                  <span className="text-[10px] sm:text-xs text-slate-300/60 font-medium shrink-0">
                    traderank.app
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Controls Panel */}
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
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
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
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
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

            {/* Privacy & Display Toggles */}
            <div className="space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {tr('Ko‘rinish', 'Отображение', 'Display')}
              </span>
              <button
                type="button"
                onClick={() => setHideDollar(!hideDollar)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:border-slate-700 transition"
              >
                <span className="flex items-center gap-2">
                  {hideDollar ? <EyeOff className="w-3.5 h-3.5 text-amber-400" /> : <Eye className="w-3.5 h-3.5 text-emerald-400" />}
                  {tr('$ summani yashirish (faqat R)', 'Скрыть $ сумму (только R)', 'Hide $ amount (R only)')}
                </span>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${hideDollar ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-400'}`}>
                  {hideDollar ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowPrices(!showPrices)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:border-slate-700 transition"
              >
                <span>{tr('Kirish / Chiqish narxlari', 'Цены Входа / Выхода', 'Entry / Exit prices')}</span>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${showPrices ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                  {showPrices ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>

            {/* Background Picker */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                  {tr('Fonni tanlang', 'Выберите фон', 'Choose Background')}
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

              <div className="grid grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1 custom-scrollbar">
                {allPresets.map((bg) => {
                  const isCustom = bg.id.startsWith('custom-');
                  const isSelected = selectedBgId === bg.id;
                  return (
                    <div
                      key={bg.id}
                      onClick={() => setSelectedBgId(bg.id)}
                      className={`relative group cursor-pointer rounded-xl overflow-hidden border h-14 transition ${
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
                      <div className="absolute inset-0 bg-black/35 flex items-end p-1.5">
                        <span className="text-[9px] font-bold text-white truncate w-full drop-shadow">
                          {bg.label}
                        </span>
                      </div>
                      {isCustom && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteCustomBg(bg.id, e)}
                          className="absolute top-1 right-1 p-0.5 rounded bg-black/70 text-rose-400 opacity-0 group-hover:opacity-100 transition"
                          title="Delete"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Export Action Buttons */}
            <div className="pt-2 space-y-2">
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
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-cyan-400" />}
                <span>
                  {copied
                    ? tr('Buferga nusxalandi! Endi Ctrl+V qiling', 'Скопировано! Вставьте через Ctrl+V', 'Copied! Paste anywhere')
                    : tr('Rasmni Nusxalash (Twitter/TG)', 'Копировать картинку', 'Copy Image')}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
