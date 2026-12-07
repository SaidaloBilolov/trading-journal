import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  User,
  Camera,
  Save,
  RotateCcw,
  Target,
  Sparkles,
  Link as LinkIcon,
  Check,
} from 'lucide-react';
import { AppUser } from '../types/journal';
import { useLanguage } from '../contexts/LanguageContext';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AppUser;
  onSaveProfile: (updates: {
    name: string;
    avatar: string;
    avatar_url: string;
    bio: string;
    trading_style: string;
    monthly_goal: number;
  }) => Promise<void>;
}

const TRADER_BADGE_EMOJIS = ['🦁', '🦅', '🐂', '⚡', '💎', '🚀', '🎯', '📈'];

const TRADING_STYLES = [
  'ICT Smart Money',
  'Classic / Price Action',
  'Scalping',
  'Day Trading',
  'Swing Trading',
];

const resizeImageToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context error'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => reject(new Error('Rasmni o‘qib bo‘lmadi'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Faylni o‘qishda xatolik'));
    reader.readAsDataURL(file);
  });
};

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSaveProfile,
}) => {
  const { tr } = useLanguage();
  const [name, setName] = useState(currentUser.name || '');
  const [avatarUrl, setAvatarUrl] = useState(currentUser.avatar_url || '');
  const [avatarBadge, setAvatarBadge] = useState(currentUser.avatar || 'TR');
  const [bio, setBio] = useState(currentUser.bio || '');
  const [tradingStyle, setTradingStyle] = useState(currentUser.trading_style || 'ICT Smart Money');
  const [monthlyGoal, setMonthlyGoal] = useState<string>(
    currentUser.monthly_goal ? String(currentUser.monthly_goal) : ''
  );
  const [urlInput, setUrlInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setName(currentUser.name || '');
      setAvatarUrl(currentUser.avatar_url || '');
      setAvatarBadge(currentUser.avatar || 'TR');
      setBio(currentUser.bio || '');
      setTradingStyle(currentUser.trading_style || 'ICT Smart Money');
      setMonthlyGoal(currentUser.monthly_goal ? String(currentUser.monthly_goal) : '');
      setUrlInput(
        currentUser.avatar_url && !currentUser.avatar_url.startsWith('data:')
          ? currentUser.avatar_url
          : ''
      );
      setUploadError(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Iltimos, faqat rasm fayli (JPG, PNG, WebP) tanlang.');
      return;
    }
    try {
      const resized = await resizeImageToDataUrl(file);
      setAvatarUrl(resized);
      setUrlInput('');
    } catch {
      setUploadError('Rasmni yuklashda xatolik yuz berdi.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSaving(true);
    try {
      await onSaveProfile({
        name: name.trim(),
        avatar: avatarBadge,
        avatar_url: avatarUrl.trim(),
        bio: bio.trim(),
        trading_style: tradingStyle,
        monthly_goal: Number(monthlyGoal) || 0,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#0b101b] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">{tr('Treyder Profili', 'Профиль трейдера', 'Trader Profile')}</h3>
              <p className="text-xs text-slate-400">
                {tr('Ism, profil rasmi, uslub va oylik maqsadingizni sozlang', 'Настройте имя, фото, стиль и месячную цель', 'Customize your name, avatar, style & monthly goal')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {/* Avatar Preview & Upload */}
          <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border-2 border-emerald-500/40 flex items-center justify-center overflow-hidden text-2xl font-bold text-emerald-300 shadow-lg">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span>{avatarBadge}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-1.5 -right-1.5 p-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md transition cursor-pointer"
                  title="Qurilmadan rasm yuklash"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <span className="text-xs font-bold text-white block truncate">{name || 'Treyder'}</span>
                <span className="text-[11px] font-mono text-slate-400 block truncate">
                  {currentUser.email}
                </span>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-emerald-300 border border-slate-700 transition cursor-pointer"
                  >
                    {tr('Rasm Yuklash', 'Загрузить фото', 'Upload Photo')}
                  </button>
                  {currentUser.google_avatar_url && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarUrl(currentUser.google_avatar_url || '');
                        setUrlInput('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-300 border border-slate-800 flex items-center gap-1 transition cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{tr('Google rasmi', 'Фото Google', 'Google Photo')}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {uploadError && (
              <p className="text-xs text-rose-400">{uploadError}</p>
            )}

            {/* Emoji Avatar Picker */}
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block mb-1.5">
                Yoki Treyder Belgisini Tanlang:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {TRADER_BADGE_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      setAvatarUrl('');
                      setUrlInput('');
                      setAvatarBadge(emoji);
                    }}
                    className={`w-9 h-9 rounded-xl border text-base flex items-center justify-center transition cursor-pointer ${
                      !avatarUrl && avatarBadge === emoji
                        ? 'bg-emerald-500/20 border-emerald-500 scale-105'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Direct Image URL */}
            <div>
              <label className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1 mb-1">
                <LinkIcon className="w-3 h-3" />
                <span>Yoki rasm havolasi (URL):</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (e.target.value.trim()) {
                      setAvatarUrl(e.target.value.trim());
                    }
                  }}
                  placeholder="https://..."
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Name & Trading Style */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1.5">
                {tr('Ism / Nikneym', 'Имя / Никнейм', 'Name / Nickname')} <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tr('Ismingizni kiriting', 'Введите имя', 'Enter your name')}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1 mb-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>{tr('Savdo Uslubi', 'Стиль торговли', 'Trading Style')}</span>
              </label>
              <select
                value={tradingStyle}
                onChange={(e) => setTradingStyle(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                {TRADING_STYLES.map((style) => (
                  <option key={style} value={style}>
                    {style}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Monthly Goal & Bio */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1 mb-1.5">
                <Target className="w-3.5 h-3.5 text-amber-400" />
                <span>{tr('Oylik Foyda Maqsadi ($)', 'Цель прибыли в месяц ($)', 'Monthly Profit Goal ($)')}</span>
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={monthlyGoal}
                onChange={(e) => setMonthlyGoal(e.target.value)}
                placeholder={tr('Masalan: 1000', 'Напр.: 1000', 'e.g., 1000')}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
              />
              <span className="text-[10px] text-slate-500 mt-1 block">
                {tr('P&L Kalendarda oylik maqsad foizi ko‘rsatiladi', 'Прогресс цели показан на P&L календаре', 'Monthly goal progress is shown on P&L Calendar')}
              </span>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1.5">
                {tr('Treder Shiori / Bio', 'Девиз / Био', 'Trader Bio / Motto')}
              </label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={tr('Masalan: Sabr va intizom = foyda', 'Напр.: Терпение и дисциплина', 'e.g., Patience & Discipline = Edge')}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300"
            >
              {tr('Bekor qilish', 'Отмена', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              <span>{isSaving ? tr('Saqlanmoqda...', 'Сохранение...', 'Saving...') : tr('Profilni Saqlash', 'Сохранить профиль', 'Save Profile')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
