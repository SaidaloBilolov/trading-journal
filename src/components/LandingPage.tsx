import React, { useState } from 'react';
import {
  ShieldCheck,
  ArrowRight,
  Calendar,
  Trophy,
  BarChart3,
  FileText,
  Download,
  CheckCircle2,
  Flame,
  Sparkles,
  Lock,
  Layers,
  Target,
  TrendingUp,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  AlertCircle,
  FlaskConical,
  Cloud,
  CheckSquare,
  Square,
  Zap,
  Compass,
  Shield,
} from 'lucide-react';
import { useLanguage, LanguageSwitcher } from '../contexts/LanguageContext';

interface LandingPageProps {
  onGoogleLogin: () => Promise<{ success: boolean; message?: string }>;
}

type PreviewToolId = 'calendar' | 'notion' | 'xp' | 'drawdown' | 'checklist' | 'export';

type TranslateFn = (uz: string, ru: string, en: string) => string;

const getHeroTools = (tr: TranslateFn): { id: PreviewToolId; label: string; title: string; desc: string }[] => [
  {
    id: 'calendar',
    label: tr('P&L Kalendar', 'P&L Календарь', 'P&L Calendar'),
    title: tr('Kunlik va Haftalik P&L Kalendari', 'Дневной и недельный P&L календарь', 'Daily & Weekly P&L Calendar'),
    desc: tr(
      'Har bir savdo kunidagi sof foyda, zarar va sdelkalar sonini vizual kataklarda ko‘ring.',
      'Смотрите чистую прибыль, убыток и количество сделок за каждый день в удобных ячейках.',
      'See net profit, loss, and trade count per trading day in clean visual cells.'
    ),
  },
  {
    id: 'checklist',
    label: tr('Pre-Trade Checklist', 'Чек-лист до сделки', 'Pre-Trade Checklist'),
    title: tr('ICT, Classic yoki Maxsus Strategiya', 'ICT, Classic или своя стратегия', 'ICT, Classic, or Custom Strategy'),
    desc: tr(
      'Sdelkadan avval o‘z shartlaringizni belgilang — FOMO va rejasiz kirishlarni to‘xtating.',
      'Отмечайте свои условия до входа в сделку — остановите FOMO и импульсивные входы.',
      'Verify your setup rules before entering — stop FOMO and unplanned trades.'
    ),
  },
  {
    id: 'xp',
    label: tr('Intizom & XP', 'Дисциплина и XP', 'Discipline & XP'),
    title: tr('One Good Trade Gamifikatsiya', 'Геймификация One Good Trade', 'One Good Trade Gamification'),
    desc: tr(
      '100% qoidali sdelka uchun +100 XP, intizomli zarar uchun +50 XP va Streak reytingi.',
      '+100 XP за сделку по всем правилам, +50 XP за дисциплинированный убыток и рейтинг Streak.',
      '+100 XP for rule-following trades, +50 XP for disciplined losses, and Streak ranks.'
    ),
  },
  {
    id: 'drawdown',
    label: tr('Prop & FX Nazorat', 'Prop и FX контроль', 'Prop & FX Control'),
    title: tr('Trailing, Statik va Perps Drawdown Qalqoni', 'Контроль Trailing, Static и Perps просадки', 'Trailing, Static & Perps Drawdown Shield'),
    desc: tr(
      'Futures prop, FX prop hamda Crypto Perps prop hisoblari uchun aniq sliv chegarasi nazorati.',
      'Точный контроль лимита просадки для Futures, FX и Crypto Perps проп-счетов.',
      'Accurate drawdown limit tracking for Futures Prop, FX Prop, and Crypto Perps accounts.'
    ),
  },
  {
    id: 'notion',
    label: tr('Notion Jadval', 'Таблица Notion', 'Notion Table'),
    title: tr('To‘liq Notion Uslubidagi Jurnal', 'Полный журнал в стиле Notion', 'Full Notion-Style Journal'),
    desc: tr(
      'Before, In-Trade va After grafik linklari, sessiya, HTF trend va SMT izohlari bir joyda.',
      'Ссылки на графики Before/In/After, сессии, HTF-тренд и заметки SMT в одном месте.',
      'Before, In-Trade, and After chart links, sessions, HTF bias, and SMT notes in one place.'
    ),
  },
  {
    id: 'export',
    label: tr('PDF & CSV Eksport', 'Экспорт PDF и CSV', 'PDF & CSV Export'),
    title: tr('Professional PDF Audit va CSV', 'Профессиональный PDF аудит и CSV', 'Professional PDF Audit & CSV'),
    desc: tr(
      'Hisobingiz nomi bilan bosiladigan grafik linkli PDF hisobot va Notion’ga mos CSV.',
      'PDF-отчёт с кликабельными ссылками на графики и CSV-файл, готовый для Notion и Excel.',
      'Account-branded PDF audit reports with clickable chart links and Notion-ready CSV.'
    ),
  },
];

const getCalendarDays = (tr: TranslateFn) => [
  { day: '02', pnl: '+$312', trades: tr('2 ta', '2 сд.', '2 tr.'), win: true },
  { day: '03', pnl: '+$185', trades: tr('1 ta', '1 сд.', '1 tr.'), win: true },
  { day: '04', pnl: '-$55', trades: tr('1 ta', '1 сд.', '1 tr.'), win: false },
  { day: '05', pnl: '+$420', trades: tr('3 ta', '3 сд.', '3 tr.'), win: true },
  { day: '06', pnl: '+$260', trades: tr('2 ta', '2 сд.', '2 tr.'), win: true },
  { day: '09', pnl: '+$195', trades: tr('1 ta', '1 сд.', '1 tr.'), win: true },
  { day: '10', pnl: '-$48', trades: tr('1 ta', '1 сд.', '1 tr.'), win: false },
  { day: '11', pnl: '+$510', trades: tr('2 ta', '2 сд.', '2 tr.'), win: true },
  { day: '12', pnl: '+$140', trades: tr('1 ta', '1 сд.', '1 tr.'), win: true },
  { day: '13', pnl: '+$340', trades: tr('2 ta', '2 сд.', '2 tr.'), win: true },
];

const getDemoChecklistSim = (tr: TranslateFn) => [
  { id: 's1', title: tr('Sessiya High / Low Sweep (Asosiy)', 'Снятие High / Low сессии (Основное)', 'Session High / Low Sweep (Core)'), mandatory: true },
  { id: 's2', title: tr('H4 / H1 FVG yoki Order Block Zonasi', 'Зона H4 / H1 FVG или Order Block', 'H4 / H1 FVG or Order Block Zone'), mandatory: false },
  { id: 's3', title: tr('M1 / M5 MSS yoki iFVG Tasdiq', 'Подтверждение M1 / M5 MSS или iFVG', 'M1 / M5 MSS or iFVG Confirmation'), mandatory: false },
  { id: 's4', title: tr('Aniq Target (Draw on Liquidity)', 'Чёткая цель (Draw on Liquidity)', 'Clear Target (Draw on Liquidity)'), mandatory: false },
  { id: 's5', title: tr('Qat’iy Risk & Kunlik Qalqon', 'Строгий риск и дневной лимит', 'Strict Risk & Daily Shield'), mandatory: false },
];

const getFaqItems = (tr: TranslateFn) => [
  {
    q: tr(
      'Mening ma’lumotlarim va hisoblarim boshqa foydalanuvchilarga ko‘rinadimi?',
      'Могут ли другие пользователи видеть мои счета и сделки?',
      'Can other users see my accounts or trades?'
    ),
    a: tr(
      'Yo‘q. Har bir Google akkaunt to‘liq izolyatsiyalangan — yangi kirgan foydalanuvchi faqat o‘z hisoblari, sdelkalari va strategiya qoidalarini ko‘radi.',
      'Нет. Каждый Google-аккаунт полностью изолирован — пользователь видит только свои счета, сделки и правила стратегии.',
      'No. Every Google account is strictly isolated — you only see your own accounts, trades, and strategy rules.'
    ),
  },
  {
    q: tr(
      'ICT emas, o‘zimning Classic yoki maxsus strategiyamni kirita olamanmi?',
      'Можно ли использовать не ICT, а Classic или свою личную стратегию?',
      'Can I use a Classic or custom strategy instead of ICT?'
    ),
    a: tr(
      'Albatta. Sozlamalar → Strategiya & Shartlar bo‘limida tayyor ICT yoki Classic shablonlarni yuklashingiz, yoki 100% o‘zingizning shaxsiy checklist shartlaringizni yozishingiz mumkin.',
      'Конечно. В разделе Настройки → Стратегия и условия можно выбрать готовые шаблоны ICT / Classic или создать свой собственный чек-лист.',
      'Yes! Under Settings → Strategy & Rules you can load ICT or Classic presets or build a 100% custom checklist.'
    ),
  },
  {
    q: tr(
      'Futures Prop, FX Prop, Crypto Perps, Real va Backtest hisoblarini alohida yuritsa bo‘ladimi?',
      'Можно ли вести отдельно Futures Prop, FX Prop, Crypto Perps, Real и Backtest счета?',
      'Can I separate Futures Prop, FX Prop, Crypto Perps, Real, and Backtest accounts?'
    ),
    a: tr(
      'Ha. Futures Prop (Trailing Drawdown), FX Prop (Statik Drawdown), Crypto Perps Prop, shaxsiy Real va Backtest hisoblarini bir akkaunt ichida alohida yaratib kuzatishingiz mumkin.',
      'Да. Вы можете создавать и отслеживать отдельно счета Futures Prop (Trailing), FX Prop (Static), Crypto Perps Prop, Real и Backtest в одном аккаунте.',
      'Yes. You can create and track Futures Prop (Trailing), FX Prop (Static), Crypto Perps Prop, personal Real, and Backtest accounts separately.'
    ),
  },
  {
    q: tr(
      'Internet o‘chib qolsa yoki kesh tozalansa ma’lumotlar o‘chib ketmaydimi?',
      'Сохранятся ли данные при отключении интернета или очистке кэша?',
      'Will my data stay safe if my internet drops or cache is cleared?'
    ),
    a: tr(
      'Yo‘q. TradeRank ikki tomonlama lokal zaxira, oflayn sinxronlash navbati va Supabase bulut saqlash tizimidan foydalanadi. Istalgan vaqtda to‘liq .json zaxira yuklab olish ham mumkin.',
      'Да. TradeRank использует локальное резервирование, очередь офлайн-синхронизации и облако Supabase. В любой момент также можно скачать полную резервную копию .json.',
      'Yes. TradeRank uses dual local backups, an offline sync queue, and Supabase cloud storage. You can also export a full .json backup anytime.'
    ),
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onGoogleLogin,
}) => {
  const { tr } = useLanguage();
  const [selectedTool, setSelectedTool] = useState<PreviewToolId>('calendar');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [simChecks, setSimChecks] = useState<Record<string, boolean>>({
    s1: true,
    s2: true,
    s3: true,
    s4: true,
    s5: true,
  });

  const HERO_TOOLS = getHeroTools(tr);
  const CALENDAR_DAYS = getCalendarDays(tr);
  const DEMO_CHECKLIST_SIM = getDemoChecklistSim(tr);
  const FAQ_ITEMS = getFaqItems(tr);

  const handleGoogleClick = async () => {
    setAuthError(null);
    setIsGoogleLoading(true);
    const resetTimer = window.setTimeout(() => {
      setIsGoogleLoading(false);
    }, 8000);
    const res = await onGoogleLogin();
    if (!res.success) {
      window.clearTimeout(resetTimer);
      setIsGoogleLoading(false);
      setAuthError(res.message || tr('Google bilan kirishda xatolik yuz berdi', 'Ошибка входа через Google', 'Google sign-in failed'));
    }
  };

  const activeToolInfo = HERO_TOOLS.find((t) => t.id === selectedTool) || HERO_TOOLS[0];
  const simCheckedCount = DEMO_CHECKLIST_SIM.filter((it) => simChecks[it.id]).length;
  const simMandatoryOk = Boolean(simChecks.s1);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 font-sans selection:bg-emerald-500/25 selection:text-emerald-300 overflow-x-hidden relative">
      {/* Subtle Grid + Ambient Aurora Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="absolute -top-48 -left-28 w-[560px] h-[560px] bg-emerald-500/12 rounded-full blur-[130px]" />
        <div className="absolute top-20 -right-36 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[140px]" />
        <div className="absolute bottom-0 left-1/3 w-[520px] h-[520px] bg-violet-600/10 rounded-full blur-[150px]" />
      </div>

      {/* ==========================================
          1. STICKY GLASS TOP NAVBAR
      ========================================== */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#030712]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-3 shrink-0 group"
          >
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-emerald-500/80 via-amber-400/60 to-teal-600/80 p-0.5 shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition">
              <div className="h-full w-full bg-[#161a1f] rounded-[14px] flex items-center justify-center overflow-hidden p-1">
                <img
                  src="./traderank-logo.png"
                  alt="TradeRank"
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                  TradeRank
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-mono font-bold">
                  PRO
                </span>
              </div>
              <p className="text-[10px] text-slate-400 hidden sm:block">
                {tr('Intizomli Trading Journal & Prop Tahlil', 'Дисциплинарный торговый журнал и проп-аналитика', 'Disciplined Trading Journal & Prop Analytics')}
              </p>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold text-slate-300">
            <button
              onClick={() => scrollToSection('features')}
              className="hover:text-emerald-400 transition cursor-pointer"
            >
              {tr('Imkoniyatlar', 'Возможности', 'Features')}
            </button>
            <button
              onClick={() => scrollToSection('prop-control')}
              className="hover:text-cyan-400 transition cursor-pointer"
            >
              {tr('Prop & FX Nazorat', 'Prop и FX контроль', 'Prop & FX Control')}
            </button>
            <button
              onClick={() => scrollToSection('gamification')}
              className="hover:text-amber-400 transition cursor-pointer"
            >
              {tr('Intizom & XP', 'Дисциплина и XP', 'Discipline & XP')}
            </button>
            <button
              onClick={() => scrollToSection('strategies')}
              className="hover:text-emerald-400 transition cursor-pointer"
            >
              {tr('Strategiyalar', 'Стратегии', 'Strategies')}
            </button>
            <button
              onClick={() => scrollToSection('faq')}
              className="hover:text-violet-400 transition cursor-pointer"
            >
              {tr('Savol-Javob', 'Вопросы и ответы', 'FAQ')}
            </button>
          </nav>

          {/* Desktop Right Language Switcher + Google Sign-In Button */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <LanguageSwitcher compact />
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={isGoogleLoading}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-extrabold text-xs shadow-lg shadow-emerald-500/15 transition cursor-pointer disabled:opacity-60 hover:scale-[1.02] active:scale-[0.98]"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
              <span>{isGoogleLoading ? tr('Kirilmoqda...', 'Вход...', 'Signing in...') : tr('Google bilan kirish', 'Войти через Google', 'Sign in with Google')}</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-700" />
            </button>
          </div>

          {/* Mobile Language Switcher & Menu Toggle */}
          <div className="lg:hidden flex items-center gap-2">
            <div className="md:hidden">
              <LanguageSwitcher compact />
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
              aria-label={tr('Menyuni ochish', 'Открыть меню', 'Open menu')}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-800 bg-[#0b101b] px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-300">
              <button onClick={() => scrollToSection('features')} className="text-left py-2 px-3 rounded-xl bg-slate-900/70">{tr('Imkoniyatlar', 'Возможности', 'Features')}</button>
              <button onClick={() => scrollToSection('prop-control')} className="text-left py-2 px-3 rounded-xl bg-slate-900/70">{tr('Prop & FX Nazorat', 'Prop и FX контроль', 'Prop & FX Control')}</button>
              <button onClick={() => scrollToSection('gamification')} className="text-left py-2 px-3 rounded-xl bg-slate-900/70">{tr('Intizom & XP', 'Дисциплина и XP', 'Discipline & XP')}</button>
              <button onClick={() => scrollToSection('strategies')} className="text-left py-2 px-3 rounded-xl bg-slate-900/70">{tr('Strategiyalar', 'Стратегии', 'Strategies')}</button>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={handleGoogleClick}
                disabled={isGoogleLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-white text-slate-900 font-bold text-xs flex items-center justify-center gap-2"
              >
                <span>{isGoogleLoading ? tr('Kirilmoqda...', 'Вход...', 'Signing in...') : tr('Google bilan kirish →', 'Войти через Google →', 'Sign in with Google →')}</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ==========================================
          2. MODERN HERO + INTERACTIVE LIVE PRODUCT PREVIEW
      ========================================== */}
      <section id="top" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-14 sm:pb-20">
        {authError && (
          <div className="mb-6 p-3.5 rounded-2xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{authError}</span>
            </div>
            <button onClick={() => setAuthError(null)} className="text-rose-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-emerald-500/35 shadow-inner">
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider">
                <Sparkles className="w-2.5 h-2.5" /> {tr('Yangi Avlod', 'Новое поколение', 'Next Gen')}
              </span>
              <span className="text-xs text-slate-200 font-medium">
                Futures Prop, FX Prop, Perps, Real & Backtest
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-white leading-[1.06]">
              {tr('Treydingda', 'Система', 'Build')}{' '}
              <span className="bg-gradient-to-r from-emerald-400 via-cyan-300 to-amber-300 bg-clip-text text-transparent">
                {tr('Temir Intizom', 'Железной Дисциплины', 'Iron Discipline')}
              </span>{' '}
              {tr('va Aniq Natijalar Tizimi', 'и точных результатов в трейдинге', '& Precise Results in Trading')}
            </h1>

            <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-xl">
              {tr(
                'Tartibsiz Excel jadvallarini unuting. TradeRank bilan har bir sdelkani Before/In/After grafik linklari bilan saqlang, Trailing & Statik Drawdown chegarasini kuzating va XP gamifikatsiya orqali intizomni odatga aylantiring.',
                'Забудьте о хаотичных таблицах Excel. Сохраняйте каждую сделку со ссылками на графики Before/In/After, контролируйте лимиты Trailing и Static Drawdown и превратите дисциплину в привычку через XP-геймификацию.',
                'Forget messy spreadsheets. Log every trade with Before/In/After chart links, track Trailing & Static Drawdown limits in real time, and turn discipline into a habit with XP gamification.'
              )}
            </p>

            {/* Primary & Secondary Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleGoogleClick}
                disabled={isGoogleLoading}
                className="px-6 py-3.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-extrabold text-sm shadow-2xl shadow-emerald-500/20 transition flex items-center gap-3 hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                <span>{isGoogleLoading ? tr('Google’ga yo‘naltirilmoqda...', 'Переход в Google...', 'Redirecting to Google...') : tr('Bepul Google bilan boshlash', 'Начать бесплатно с Google', 'Start Free with Google')}</span>
                <ArrowRight className="w-4 h-4 text-slate-700" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="px-5 py-3.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-bold text-sm transition flex items-center gap-2 cursor-pointer"
              >
                <span>{tr('Imkoniyatlarni ko‘rish', 'Смотреть возможности', 'Explore Features')}</span>
                <ChevronRight className="w-4 h-4 text-emerald-400" />
              </button>
            </div>

            {/* Trust Micro-Badges (Strictly accurate, zero fake stats) */}
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 pt-1">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-400" /> {tr('100% Shaxsiy Izolyatsiya', '100% Приватная изоляция', '100% Account Isolation')}
              </span>
              <span className="flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5 text-cyan-400" /> {tr('Supabase Bulut + JSON Zaxira', 'Облако Supabase + JSON бэкап', 'Supabase Cloud + JSON Backup')}
              </span>
              <span className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" /> {tr('10 soniyada ishga tushadi', 'Старт за 10 секунд', 'Ready in 10 seconds')}
              </span>
            </div>

            {/* Interactive Tool Switcher Pills */}
            <div className="pt-2 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                {tr('JONLI KO‘RINISHNI BOSIB SINAB KO‘RING • 6 TA VOSITA', 'ПРОТЕСТИРУЙТЕ ВЖИВУЮ • 6 ИНСТРУМЕНТОВ', 'TRY LIVE PREVIEW • 6 CORE TOOLS')}
              </p>
              <div className="flex flex-wrap gap-2">
                {HERO_TOOLS.map((tool) => {
                  const isActive = selectedTool === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => setSelectedTool(tool.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200 shadow-sm shadow-emerald-950'
                          : 'bg-[#0b101b] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
                      <span>{tool.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-300 bg-[#0b101b]/90 border border-slate-800/80 rounded-xl px-3.5 py-2.5">
                <strong className="text-emerald-400">{activeToolInfo.title}:</strong> {activeToolInfo.desc}
              </p>
            </div>
          </div>

          {/* Right Hero Visual — Interactive App Preview Mockup (responds to selectedTool!) */}
          <div className="lg:col-span-6 relative">
            {/* Ambient Frame Glow */}
            <div className="absolute -inset-1 rounded-[28px] bg-gradient-to-tr from-emerald-500/25 via-cyan-500/15 to-amber-500/20 blur-xl opacity-70 pointer-events-none" />

            <div className="relative rounded-3xl bg-[#090e1a]/95 border border-slate-700/80 shadow-2xl p-4 sm:p-5 overflow-hidden backdrop-blur-xl">
              {/* Top Window Controls */}
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800/90">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500/85" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/85" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/85" />
                  <span className="ml-2 text-[11px] font-mono text-slate-300 truncate">
                    TradeRank • {activeToolInfo.label}
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-mono font-bold shrink-0">
                  ● Cloud Sync On
                </span>
              </div>

              {/* VIEW 1: P&L CALENDAR */}
              {selectedTool === 'calendar' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="p-3 rounded-2xl bg-[#101726] border border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">{tr('Joriy Balans', 'Баланс', 'Balance')}</span>
                      <span className="text-sm sm:text-base font-bold font-mono text-white">$52,259.00</span>
                      <span className="text-[10px] font-mono text-emerald-400 block">+4.52%</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#101726] border border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">Win Rate</span>
                      <span className="text-sm sm:text-base font-bold font-mono text-emerald-400">68.4%</span>
                      <span className="text-[10px] font-mono text-slate-400 block">PF: 2.64</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#101726] border border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">{tr('Qolgan Bufer', 'Остаток буфера', 'Buffer Left')}</span>
                      <span className="text-sm sm:text-base font-bold font-mono text-cyan-400">$2,259</span>
                      <span className="text-[10px] font-mono text-emerald-400 block">{tr('Xavfsiz', 'Безопасно', 'Safe')}</span>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#070b14] border border-slate-800/90 p-3.5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                        {tr('P&L Kalendar (Oylik Natija)', 'P&L Календарь (Месяц)', 'P&L Calendar (Monthly)')}
                      </span>
                      <span className="text-xs font-mono font-bold text-emerald-400">+$2,259.00</span>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {CALENDAR_DAYS.map((d) => (
                        <div
                          key={d.day}
                          className={`p-2 rounded-xl border text-left transition ${
                            d.win
                              ? 'bg-emerald-950/35 border-emerald-500/30 hover:border-emerald-400/60'
                              : 'bg-rose-950/35 border-rose-500/30 hover:border-rose-400/60'
                          }`}
                        >
                          <span className="text-[9px] text-slate-400 font-mono block">{d.day}</span>
                          <span
                            className={`text-xs font-bold font-mono block mt-0.5 ${
                              d.win ? 'text-emerald-300' : 'text-rose-300'
                            }`}
                          >
                            {d.pnl}
                          </span>
                          <span className="text-[9px] text-slate-500 block">{d.trades}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW 2: INTERACTIVE PRE-TRADE CHECKLIST SIMULATOR */}
              {selectedTool === 'checklist' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
                    <div>
                      <span className="text-xs font-bold text-white block">{tr('Bosib tekshirib ko‘ring (Interaktiv):', 'Нажмите для проверки (Интерактив):', 'Click to test (Interactive):')}</span>
                      <span className="text-[11px] text-slate-400">{tr('ICT yoki Classic shartlar bosilganda ball hisoblanadi', 'Баллы считаются при отметке условий ICT/Classic', 'Score updates live as you check rules')}</span>
                    </div>
                    <span
                      className={`text-xs font-mono font-extrabold px-2.5 py-1 rounded-xl border ${
                        simMandatoryOk && simCheckedCount === 5
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                          : simMandatoryOk
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                      }`}
                    >
                      {simCheckedCount}/5 • {simMandatoryOk ? (simCheckedCount === 5 ? 'A+ (+100 XP)' : 'PARTIAL') : tr('XAVFLI!', 'ОПАСНО!', 'RISKY!')}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {DEMO_CHECKLIST_SIM.map((item) => {
                      const checked = Boolean(simChecks[item.id]);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSimChecks((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                          className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition cursor-pointer ${
                            checked
                              ? 'bg-emerald-950/35 border-emerald-500/40 text-white'
                              : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 text-xs font-medium">
                            {checked ? (
                              <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-600 shrink-0" />
                            )}
                            <span>{item.title}</span>
                          </div>
                          {item.mandatory && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 font-bold">
                              {tr('MAJBURIY', 'ОБЯЗ.', 'REQUIRED')}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* VIEW 3: INTIZOM & XP GAMIFIKATSIYA */}
              {selectedTool === 'xp' && (
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/10 via-[#0d1526] to-emerald-500/10 border border-amber-500/35 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">🥇</span>
                        <div>
                          <span className="text-[10px] font-mono text-amber-300 font-bold uppercase">LEVEL 3</span>
                          <h4 className="text-sm font-extrabold text-white">ICT Playbook Master</h4>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono font-extrabold text-xs">
                        +1,650 XP
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300">+1,850 XP {tr('yutuq', 'награда', 'earned')}</span>
                      <span className="text-slate-600">/</span>
                      <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-300">-200 XP {tr('jarima', 'штраф', 'penalty')}</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden p-0.5">
                      <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-amber-400 to-emerald-400" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30">
                      <span className="text-[10px] text-emerald-300 font-bold block">One Good Trade</span>
                      <span className="text-xs font-mono font-extrabold text-white">+100 XP</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-cyan-950/30 border border-cyan-500/30">
                      <span className="text-[10px] text-cyan-300 font-bold block">Good Loss</span>
                      <span className="text-xs font-mono font-extrabold text-white">+50 XP</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/30">
                      <span className="text-[10px] text-rose-300 font-bold block">Rule Breach</span>
                      <span className="text-xs font-mono font-extrabold text-white">-200 XP</span>
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW 4: PROP & FX DRAWDOWN */}
              {selectedTool === 'drawdown' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-2xl bg-slate-950 border border-emerald-500/35 space-y-2">
                      <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                        FX Prop • {tr('Statik DD', 'Статик DD', 'Static DD')}
                      </span>
                      <div className="text-base font-extrabold font-mono text-white">$10,215.08</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {tr('Sliv chegarasi:', 'Лимит потерь:', 'Loss limit:')} <span className="text-rose-400">$9,000.00</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                        <div className="h-full w-4/5 bg-emerald-500 rounded-full" />
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-950 border border-cyan-500/35 space-y-2">
                      <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                        Futures & Perps • Trailing DD
                      </span>
                      <div className="text-base font-extrabold font-mono text-white">$52,180.00</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {tr('Pik - 2K sliv:', 'Пик - 2K лимит:', 'Peak - 2K limit:')} <span className="text-rose-400">$50,180.00</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                        <div className="h-full w-full bg-cyan-500 rounded-full" />
                      </div>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-purple-950/30 border border-purple-500/30 flex items-center justify-between text-xs">
                    <span className="text-purple-200 font-semibold flex items-center gap-2">
                      <FlaskConical className="w-4 h-4 text-purple-400" />
                      {tr('Backtest hisoblari alohida saqlanadi', 'Счета Backtest хранятся отдельно', 'Backtest accounts stay isolated')}
                    </span>
                    <span className="font-mono text-purple-300 text-[11px]">OCT_NQ_2020</span>
                  </div>
                </div>
              )}

              {/* VIEW 5: NOTION JADVAL */}
              {selectedTool === 'notion' && (
                <div className="space-y-2.5 text-xs font-mono">
                  <div className="grid grid-cols-4 text-[10px] text-slate-500 px-3 uppercase font-bold">
                    <span>{tr('Sdelka', 'Сделка', 'Trade')}</span>
                    <span>{tr('Setup / Qoida', 'Сетап / Правила', 'Setup / Rules')}</span>
                    <span>{tr('Sof P&L', 'Чистый P&L', 'Net P&L')}</span>
                    <span className="text-right">{tr('XP Mukofot', 'Награда XP', 'XP Reward')}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-4 items-center">
                    <span className="text-white font-bold">MNQ Long</span>
                    <span className="text-emerald-300 text-[11px]">5/5 • Sweep</span>
                    <span className="text-emerald-400 font-bold">+$175.00</span>
                    <span className="text-right text-emerald-300">+100 XP</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-4 items-center">
                    <span className="text-white font-bold">EURUSD Short</span>
                    <span className="text-cyan-300 text-[11px]">5/5 • SL hit</span>
                    <span className="text-rose-400 font-bold">-$26.00</span>
                    <span className="text-right text-cyan-300">+50 XP</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-4 items-center">
                    <span className="text-white font-bold">MGC Long</span>
                    <span className="text-rose-300 text-[11px]">FOMO • 2/5</span>
                    <span className="text-rose-400 font-bold">-$57.00</span>
                    <span className="text-right text-rose-400">-200 XP</span>
                  </div>
                </div>
              )}

              {/* VIEW 6: PDF & CSV EKSPORT */}
              {selectedTool === 'export' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-rose-500/30 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-5 h-5 text-rose-400" />
                      <div>
                        <span className="text-xs font-bold text-white font-mono block">Tradify10K_2026_December.pdf</span>
                        <span className="text-[10px] text-slate-400">{tr('Equity Curve + Bosiladigan Grafik Linklari', 'Кривая капитала + кликабельные графики', 'Equity Curve + Clickable Chart Links')}</span>
                      </div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 font-bold">PDF</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-emerald-500/30 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Download className="w-5 h-5 text-emerald-400" />
                      <div>
                        <span className="text-xs font-bold text-white font-mono block">OCT_NQ_2020.csv</span>
                        <span className="text-[10px] text-slate-400">{tr('Backtest nomingiz bilan to‘g‘ridan-to‘g‘ri yuklanadi', 'Скачивается с именем вашего бэктеста', 'Downloads with your exact account name')}</span>
                      </div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold">CSV</span>
                  </div>
                </div>
              )}

              {/* Bottom Floating Cards Row inside Hero Visual */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-800/70">
                <div className="p-3 rounded-2xl bg-[#111827]/95 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> One Good Trade
                    </span>
                    <span className="text-[10px] font-mono text-amber-300 font-bold">+100 XP</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    {tr('Barcha qoidalar bajarildi • Avto-qoralama va Bulut himoyasi faol', 'Все правила выполнены • Автосохранение и защита в облаке', 'All rules passed • Auto-draft & Cloud protection active')}
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/10 via-[#111827] to-emerald-500/10 border border-amber-500/30 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      {tr('INTIZOM SCORE', 'ИНДЕКС ДИСЦИПЛИНЫ', 'DISCIPLINE SCORE')}
                    </span>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-xl font-extrabold font-mono text-white">95.2%</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                        MASTER
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-amber-400 font-mono text-xs font-bold">
                    <Flame className="w-4 h-4 text-orange-400" />
                    <span>14</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          3. BENTO HIGHLIGHTS STRIP (WHO IT'S FOR)
      ========================================== */}
      <section className="relative z-10 border-y border-slate-800/80 bg-[#060a14]/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center sm:text-left">
          <div className="space-y-1.5">
            <div className="text-base sm:text-lg font-extrabold text-white flex items-center justify-center sm:justify-start gap-2">
              <Layers className="w-5 h-5 text-cyan-400" />
              <span>Prop, FX, Perps & Real</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tr('Trailing va Statik drawdown bilan har bir hisob alohida nazoratda', 'Контроль Trailing и Static просадки для каждого счёта', 'Separate Trailing & Static drawdown tracking per account')}
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-base sm:text-lg font-extrabold text-white flex items-center justify-center sm:justify-start gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span>{tr('XP Gamifikatsiya', 'XP Геймификация', 'XP Gamification')}</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tr('Qoidali ijro uchun XP ballar, manfiy jarima va Streak olovi', 'Баллы XP за дисциплину, штрафы и серия без нарушений', 'XP rewards for disciplined trades, penalties & streak fire')}
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-base sm:text-lg font-extrabold text-white flex items-center justify-center sm:justify-start gap-2">
              <Compass className="w-5 h-5 text-emerald-400" />
              <span>{tr('ICT & Classic Strategiya', 'Стратегии ICT и Classic', 'ICT & Classic Strategy')}</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tr('Har bir treyder o‘z shaxsiy strategiyasi va majburiy shartlarini erkin tuzadi', 'Каждый трейдер настраивает свою стратегию и обязательные правила', 'Customize your own strategy rules and mandatory checks')}
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-base sm:text-lg font-extrabold text-white flex items-center justify-center sm:justify-start gap-2">
              <Shield className="w-5 h-5 text-violet-400" />
              <span>{tr('2x Zaxira & JSON Eksport', '2x Бэкап и JSON Экспорт', '2x Backup & JSON Export')}</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {tr('Supabase buluti, oflayn navbat, PDF/CSV hisobot va to‘liq .json zaxira', 'Облако Supabase, офлайн-очередь, PDF/CSV отчёты и полный .json бэкап', 'Supabase cloud, offline queue, PDF/CSV reports & .json backup')}
            </p>
          </div>
        </div>
      </section>

      {/* ==========================================
          4. FEATURE SHOWCASE SECTIONS
      ========================================== */}
      <section id="features" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-24">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" /> {tr('Professional Treyderlar Ekotizimi', 'Экосистема для профессиональных трейдеров', 'Ecosystem for Disciplined Traders')}
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            {tr('Emotsiyasiz va Tizimli Savdo Uchun Barcha Vositalar', 'Все инструменты для системной торговли без эмоций', 'Everything Needed for Systematic, Emotion-Free Trading')}
          </h2>
          <p className="text-sm sm:text-base text-slate-400">
            {tr('FOMO va tartibsiz sdelkalarni to‘xtating — har bir qaroringiz aniq ma’lumotlarga asoslansin.', 'Остановите FOMO и хаотичные сделки — пусть каждое решение опирается на точные данные.', 'Stop FOMO and impulsive entries — base every decision on real data and rules.')}
          </p>
        </div>

        {/* BLOCK 1: PROP & FX NAZORAT */}
        <div id="prop-control" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-24">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
              {tr('01 • Ko‘p Hisobli Prop, Real & Backtest Nazorati', '01 • Контроль Prop, Crypto Perps, Real и Backtest счетов', '01 • Multi-Account Prop, Perps, Real & Backtest Control')}
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
              {tr('Futures Trailing, Crypto Perps hamda Forex Statik Drawdown aniq hisoblanadi', 'Точный расчёт Trailing для Futures/Perps и Static Drawdown для Forex', 'Accurate Trailing (Futures/Perps) & Static Drawdown (Forex)')}
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              {tr(
                '$10,000 lik FX prop hisobmi, Crypto Perps prop yoki $50,000 lik Futures prop hisobmi — har biri o‘z boshlang‘ich balansidan foyda foizini (%) to‘g‘ri hisoblaydi. Forex hisoblarida sliv chizig‘i balans ortidan ko‘tarilmaydi (Statik), Futures va Perps hisoblarida esa pik balans bilan birga kuzatiladi.',
                'Будь то счёт FX Prop на $10 000, Crypto Perps Prop или Futures Prop на $50 000 — каждый точно считает доходность в %. Для Forex лимит потерь фиксирован (Static), а для Futures и Perps отслеживается от пикового баланса.',
                'Whether trading a $10k FX prop, Crypto Perps prop, or $50k Futures prop account — each calculates ROI % from its own starting balance with accurate Static or Trailing drawdown limits.'
              )}
            </p>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{tr('Har bir hisob uchun alohida P&L kalendar, balans va grafik', 'Отдельный P&L календарь, баланс и график для каждого счёта', 'Separate P&L calendar, balance, and equity chart per account')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{tr('Backtest hisoblari alohida ajratilgan — eksportda o‘z nomi bilan yuklanadi', 'Счета Backtest отделены — экспортируются под своим именем', 'Isolated Backtest accounts export with their own custom names')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{tr('Profil ichida shaxsiy rasm, bio, trading uslubi va oylik maqsad indikatori', 'Личный профиль с аватаром, био, стилем торговли и целью на месяц', 'Profile with avatar, bio, trading style & monthly goal tracker')}</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-[#0b101b] border border-slate-800 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  {tr('Statik vs Trailing Drawdown Qalqoni', 'Щит просадки: Static vs Trailing', 'Static vs Trailing Drawdown Shield')}
                </span>
                <span className="text-[11px] font-mono text-cyan-400">Real-Time Monitor</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-slate-950/90 border border-emerald-500/30 space-y-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                    FX Prop ({tr('Statik DD', 'Статик DD', 'Static DD')})
                  </span>
                  <div className="text-lg font-bold font-mono text-white">$10,040.08</div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {tr('Qat’iy Sliv:', 'Фикс. лимит:', 'Hard Limit:')} <span className="text-rose-400">$9,000.00</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div className="h-full w-4/5 bg-emerald-500 rounded-full" />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/90 border border-cyan-500/30 space-y-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                    Futures & Perps (Trailing DD)
                  </span>
                  <div className="text-lg font-bold font-mono text-white">$52,180.00</div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {tr('Pik - 2K:', 'Пик - 2K:', 'Peak - 2K:')} <span className="text-rose-400">$50,180.00</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div className="h-full w-full bg-cyan-500 rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BLOCK 2: GAMIFIKATSIYA & INTIZOM (XP) */}
        <div id="gamification" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-24">
          <div className="lg:col-span-6 order-2 lg:order-1">
            <div className="rounded-3xl bg-gradient-to-br from-[#0b101b] via-[#0e1526] to-[#121329] border border-amber-500/30 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  <span className="text-sm font-bold text-white">{tr('Intizom & XP Reytingi', 'Рейтинг дисциплины и XP', 'Discipline & XP Rank')}</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-mono font-bold">
                  Level 3: ICT Master
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="p-3.5 rounded-2xl bg-emerald-950/35 border border-emerald-500/30 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-emerald-300 block">🟢 One Good Trade</span>
                    <span className="text-[11px] text-slate-400">{tr('100% Checklist bajarilgan foydali sdelka', 'Прибыльная сделка с 100% чек-листом', 'Profitable trade with 100% checklist compliance')}</span>
                  </div>
                  <span className="font-mono font-extrabold text-sm text-emerald-400">+100 XP</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-500/30 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-amber-300 block">🟡 {tr('Good Loss (Intizomli Zarar)', 'Good Loss (Дисциплинированный убыток)', 'Good Loss (Disciplined Loss)')}</span>
                    <span className="text-[11px] text-slate-400">{tr('Stop Loss oldi, lekin barcha qoidalar bajarildi', 'Сработал Stop Loss, но все правила соблюдены', 'Hit Stop Loss, but every single rule was followed')}</span>
                  </div>
                  <span className="font-mono font-extrabold text-sm text-amber-400">+50 XP</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-rose-950/30 border border-rose-500/30 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-rose-300 block">🔴 {tr('Rule Breach (Qoida Buzildi)', 'Rule Breach (Нарушение правил)', 'Rule Breach')}</span>
                    <span className="text-[11px] text-slate-400">{tr('Manfiy XP (-200 / -400) qat’iy jarima ko‘rsatiladi', 'Строгий штраф (-200 / -400 XP) отражается в рейтинге', 'Strict negative XP (-200 / -400) penalty applied')}</span>
                  </div>
                  <span className="font-mono font-extrabold text-sm text-rose-400">-200 XP</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
              {tr('02 • Psixologiya & Haqqoniy XP Gamifikatsiya', '02 • Психология и честная XP-геймификация', '02 • Psychology & Honest XP Gamification')}
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
              {tr('Pulni ($) emas, Intizomni birinchi o‘ringa olib chiqing', 'Ставьте на первое место дисциплину, а не только деньги ($)', 'Put Process & Discipline Ahead of P&L ($)')}
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              {tr(
                'Mike Bellafiore (One Good Trade) va Brett Steenbarger tamoyillari asosida qurilgan XP tizimi miyani puldan emas, to‘g‘ri bajarilgan jarayondan rag‘bat olishga o‘rgatadi. Qoida buzilsa, ballar manfiyga ham tushib real holatni ko‘rsatadi.',
                'Система XP на основе принципов One Good Trade учит мозг получать награду за чёткое выполнение плана, а не просто за деньги. Нарушения приводят к отрицательным баллам, показывая реальную картину.',
                'Inspired by One Good Trade, the XP system trains your mindset to reward disciplined execution over random P&L. Breaking rules gives negative XP so your score stays honest.'
              )}
            </p>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300">
              <li className="flex items-center gap-2.5">
                <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                <span>{tr('Ketma-ket qoida buzilmaslik seriyasi (No-Breach Streak)', 'Серия сделок без нарушений (No-Breach Streak)', 'Consecutive rule-compliant streak (No-Breach Streak)')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{tr('Unvonlar: Disciplined Rookie → Consistency Trader → ICT Playbook Master', 'Ранги: Disciplined Rookie → Consistency Trader → ICT Playbook Master', 'Ranks: Disciplined Rookie → Consistency Trader → ICT Playbook Master')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{tr('100% ideal sdelka saqlanganda konfetti mukofot animatsiyasi', 'Анимация конфетти при сохранении идеальной сделки на 100%', 'Confetti reward celebration on 100% A+ setup execution')}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* BLOCK 3: PDF AUDIT & CSV EKSPORT */}
        <div id="exports" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-24">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-violet-400">
              {tr('03 • Notion Jadval, Grafik Linklari & Eksport', '03 • Таблица Notion, ссылки на графики и экспорт', '03 • Notion Table, Chart Links & Export')}
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
              {tr('Har bir sdelkangiz PDF Audit va CSV ko‘rinishida tayyor', 'Каждая сделка готова к PDF-аудиту и экспорту в CSV', 'Every Trade Ready for PDF Audit & CSV Export')}
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              {tr(
                'Savdodan oldingi (Before), savdo ichidagi (In Trade) va yakuniy (After) TradingView / FxReplay havolalarini ketma-ket saqlang. PDF hisobotda har bir grafik linki alohida bosiladigan ko‘rinishda chiqadi, CSV esa Notion va Excel’da xatosiz ochiladi.',
                'Сохраняйте ссылки TradingView / FxReplay до входа (Before), в процессе (In Trade) и после закрытия (After). В PDF ссылки кликабельны, а CSV идеально открывается в Notion и Excel.',
                'Store Before, In-Trade, and After TradingView / FxReplay URLs together. PDF reports include clickable chart links and Equity Curve, while CSV opens cleanly in Notion & Excel.'
              )}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <div className="px-4 py-2.5 rounded-2xl bg-[#0b101b] border border-slate-800 flex items-center gap-2 text-xs font-semibold text-slate-200">
                <FileText className="w-4 h-4 text-rose-400" />
                <span>{tr('Landscape PDF Audit + Equity Curve', 'Альбомный PDF-аудит + Кривая капитала', 'Landscape PDF Audit + Equity Curve')}</span>
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-[#0b101b] border border-slate-800 flex items-center gap-2 text-xs font-semibold text-slate-200">
                <Download className="w-4 h-4 text-emerald-400" />
                <span>{tr('UTF-8 CSV (Notion & Excel mos)', 'UTF-8 CSV (совместимо с Notion и Excel)', 'UTF-8 CSV (Notion & Excel compatible)')}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-[#0b101b] border border-slate-800 p-6 shadow-2xl space-y-3">
              <div className="text-xs font-bold text-slate-300 flex items-center justify-between pb-2 border-b border-slate-800">
                <span>{tr('Eksport Fayl Nomlari & Audit Namunasi', 'Имена файлов экспорта и пример аудита', 'Export File Naming & Audit Sample')}</span>
                <span className="text-[10px] font-mono text-emerald-400">{tr('1-Klik Eksport', 'Экспорт в 1 клик', '1-Click Export')}</span>
              </div>
              <div className="space-y-2 text-xs font-mono">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between gap-2">
                  <span className="text-white font-bold">Tradify10K_2026_December.pdf</span>
                  <span className="text-emerald-400 font-bold">+$125.00</span>
                  <span className="text-amber-300 text-[11px]">+100 XP</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between gap-2">
                  <span className="text-white font-bold">OCT_NQ_2020.csv</span>
                  <span className="text-purple-300 text-[11px]">Backtest</span>
                  <span className="text-sky-400 underline text-[11px]">Before / After Link</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BLOCK 4: INDIVIDUAL STRATEGIYA KONSTRUKTORI */}
        <div id="strategies" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-24">
          <div className="lg:col-span-6 order-2 lg:order-1">
            <div className="rounded-3xl bg-[#0b101b] border border-emerald-500/30 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  {tr('Individual Strategiya Shablonlari', 'Шаблоны индивидуальных стратегий', 'Custom Strategy Templates')}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {tr('Har kimga alohida', 'Персонально', 'Per User')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-2">
                  <span className="text-xs font-bold text-emerald-400 block">⚡ ICT Smart Money</span>
                  <ul className="text-[11px] text-slate-400 space-y-1">
                    <li>• Asia / London / NY Sweep</li>
                    <li>• H4 / H1 FVG / Order Block</li>
                    <li>• M1 / M3 / M5 MSS & iFVG</li>
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-cyan-500/30 space-y-2">
                  <span className="text-xs font-bold text-cyan-400 block">📊 {tr('Classic Texnik Tahlil', 'Классический теханализ', 'Classic Technical Analysis')}</span>
                  <ul className="text-[11px] text-slate-400 space-y-1">
                    <li>• D1 / H4 Trend</li>
                    <li>• Support / Resistance & Trendline</li>
                    <li>• Breakout/Retest + Volume & 1:2 R:R</li>
                  </ul>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-500/30 text-[11px] text-amber-200">
                🛠️ <strong>{tr('Maxsus rejim:', 'Свой режим:', 'Custom Mode:')}</strong>{' '}
                {tr(
                  'Sozlamalar → Strategiya & Shartlar orqali istalgan shartni tahrirlang, majburiy belgilang yoki yangi qoida qo‘shing!',
                  'В Настройки → Стратегия и условия редактируйте любое условие, делайте его обязательным или добавляйте свои правила!',
                  'Under Settings → Strategy & Rules, edit any check, mark it mandatory, or add your own custom rules!'
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              {tr('04 • Individual Strategiya Konstruktori', '04 • Конструктор личной стратегии', '04 • Custom Strategy Builder')}
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
              {tr('ICT, Classic yoki o‘z shaxsiy strategiyangizni yozing', 'Настройте ICT, Classic или свою уникальную стратегию', 'Build ICT, Classic, or Your Own Personal Playbook')}
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              {tr(
                'Siz ICT Smart Money bo‘yicha savdo qilasizmi yoki klassik Support/Resistance, Breakout va Price Action bilan ishlaysizmi? Sozlamalar orqali har bir foydalanuvchi o‘zi uchun alohida strategiya va majburiy tekshiruv shartlarini tuzib oladi.',
                'Торгуете по ICT Smart Money или по классическому Price Action, уровням Support/Resistance и пробоям? Каждый трейдер настраивает свой собственный чек-лист.',
                'Whether you trade ICT Smart Money or classic Support/Resistance, Breakouts, and Price Action, every trader can customize their own mandatory pre-trade rules.'
              )}
            </p>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{tr('Tayyor ICT va Classic shablonlarni 1 klikda yuklash', 'Загрузка готовых шаблонов ICT и Classic в 1 клик', 'Load ICT or Classic presets in 1 click')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{tr('Har bir shartni tahrirlash, majburiy qilish yoki yangi qoida qo‘shish', 'Редактирование условий, выбор обязательных правил и добавление новых', 'Edit rules, toggle mandatory checks, or add custom steps')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{tr('Har bir foydalanuvchi uchun shaxsiy profil, rasm, trading uslubi va oylik maqsad', 'Личный профиль с фото, стилем торговли и месячной целью', 'Personal profile with avatar, trading style & monthly target')}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* ==========================================
          5. HOW IT WORKS (3 STEPS)
      ========================================== */}
      <section id="how-it-works" className="relative z-10 border-t border-slate-800/80 bg-[#060a14]/70 py-20 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              {tr('Qanday Ishlaydi?', 'Как это работает?', 'How It Works')}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              {tr('3 Oddiy Qadamda Tartibli Savdo Tizimi', 'Системный трейдинг в 3 простых шага', 'Structured Trading in 3 Simple Steps')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-[#0b101b] border border-slate-800 space-y-3 hover:border-emerald-500/40 transition">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-mono font-extrabold">
                01
              </div>
              <h3 className="text-lg font-bold text-white">{tr('Hisobingizga Kiring', 'Войдите в аккаунт', 'Sign In Instantly')}</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                {tr(
                  'Google akkauntingiz bilan 1 klikda kiring va Prop, FX, Perps, Real yoki Backtest hisobingizni kerakli balans bilan oching.',
                  'Войдите в 1 клик через Google и создайте свой Prop, FX, Crypto Perps, Real или Backtest счёт с нужным балансом.',
                  'Sign in via Google in 1 click and create your Prop, FX, Crypto Perps, Real, or Backtest account.'
                )}
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#0b101b] border border-slate-800 space-y-3 hover:border-cyan-500/40 transition">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-mono font-extrabold">
                02
              </div>
              <h3 className="text-lg font-bold text-white">{tr('Checklist & Sdelkani Yozing', 'Чек-лист и запись сделки', 'Check Rules & Log Trade')}</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                {tr(
                  'Sozlamalarda ICT, Classic yoki o‘z shaxsiy strategiya shartlaringizni tuzing, keyin har bir sdelkani Before/In/After linklari bilan saqlang.',
                  'Настройте условия ICT, Classic или своей стратегии и сохраняйте сделки со ссылками на графики Before/In/After.',
                  'Customize your ICT, Classic, or custom checklist, then log each trade with Before/In/After chart URLs.'
                )}
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#0b101b] border border-slate-800 space-y-3 hover:border-amber-500/40 transition">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 font-mono font-extrabold">
                03
              </div>
              <h3 className="text-lg font-bold text-white">{tr('XP Yig‘ing va Tahlil Qiling', 'Копите XP и анализируйте', 'Earn XP & Analyze')}</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                {tr(
                  'P&L Kalendar, Drawdown qalqoni va Intizom XP reytingi orqali o‘sishingizni kuzatib, PDF/CSV hisobot oling.',
                  'Отслеживайте рост через P&L календарь, щит просадки и рейтинг XP, а затем выгружайте PDF/CSV отчёты.',
                  'Track your growth with the P&L Calendar, Drawdown shield, and XP ranking, then export PDF/CSV audits.'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          6. FAQ ACCORDION
      ========================================== */}
      <section id="faq" className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-8 scroll-mt-16">
        <div className="text-center space-y-2 mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
            {tr('Ko‘p Beriladigan Savollar', 'Частые вопросы', 'Frequently Asked Questions')}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
            {tr('Yangi Treyderlar Uchun Muhim Javoblar', 'Важные ответы для трейдеров', 'Everything You Need to Know')}
          </h2>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl bg-[#0b101b] border border-slate-800/90 overflow-hidden transition"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left gap-4 cursor-pointer hover:bg-slate-900/50 transition"
                >
                  <span className="text-sm font-bold text-white">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-emerald-400 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-slate-400 leading-relaxed border-t border-slate-800/60 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ==========================================
          7. FINAL CONVERSION BANNER
      ========================================== */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="rounded-3xl bg-gradient-to-r from-emerald-950/70 via-[#0b101b] to-cyan-950/70 border border-emerald-500/30 p-8 sm:p-12 text-center space-y-6 shadow-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
            <Target className="w-3.5 h-3.5" /> {tr('Intizom — Sizning Eng Katta Ustunligingiz', 'Дисциплина — ваше главное преимущество', 'Discipline Is Your Greatest Edge')}
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white max-w-2xl mx-auto">
            {tr('TradeRank Jurnalingizga Hoziroq Kiring va Har Bir Sdelkani Nazorat Qiling', 'Войдите в журнал TradeRank сейчас и контролируйте каждую сделку', 'Open Your TradeRank Journal Now & Master Every Trade')}
          </h2>
          <p className="text-sm text-slate-400 max-w-xl mx-auto">
            {tr('Barcha ma’lumotlar bulutda (Supabase) sinxronlanadi — telefon va kompyuterdan birdek foydalaning.', 'Все данные синхронизируются в облаке (Supabase) — пользуйтесь с телефона и компьютера.', 'All data syncs automatically with Supabase cloud — access seamlessly from desktop or mobile.')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={isGoogleLoading}
              className="px-7 py-3.5 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-extrabold text-sm shadow-xl transition flex items-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
              <span>{isGoogleLoading ? tr('Kirilmoqda...', 'Вход...', 'Signing in...') : tr('Google bilan kirish', 'Войти через Google', 'Sign in with Google')}</span>
              <ChevronRight className="w-4 h-4 text-slate-700" />
            </button>
          </div>
        </div>
      </section>

      {/* ==========================================
          8. FULL FOOTER
      ========================================== */}
      <footer className="relative z-10 border-t border-slate-900 bg-[#02050d] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8 text-xs text-slate-400">
          <div className="md:col-span-2 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <img src="./traderank-logo.png" alt="TradeRank" className="w-6 h-6 object-contain rounded-md" />
              <span className="text-sm font-extrabold text-white">TradeRank</span>
            </div>
            <p className="max-w-sm leading-relaxed text-slate-500">
              {tr(
                'Futures Prop, FX Prop, Perps, Real va Backtest hisoblari uchun yaratilgan intizom nazorati, P&L kalendar, XP gamifikatsiya va PDF/CSV audit tizimi.',
                'Система контроля дисциплины, P&L календарь, XP-геймификация и PDF/CSV аудит для счетов Futures Prop, FX Prop, Perps, Real и Backtest.',
                'Discipline control, P&L calendar, XP gamification & PDF/CSV audits built for Futures Prop, FX Prop, Perps, Real & Backtest accounts.'
              )}
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-white font-bold uppercase tracking-wider text-[11px]">{tr('Bo‘limlar', 'Разделы', 'Sections')}</h4>
            <ul className="space-y-1.5">
              <li><button onClick={() => scrollToSection('features')} className="hover:text-emerald-400 transition">{tr('Imkoniyatlar', 'Возможности', 'Features')}</button></li>
              <li><button onClick={() => scrollToSection('prop-control')} className="hover:text-emerald-400 transition">{tr('Prop & FX Nazorat', 'Prop и FX контроль', 'Prop & FX Control')}</button></li>
              <li><button onClick={() => scrollToSection('gamification')} className="hover:text-emerald-400 transition">{tr('Intizom & XP', 'Дисциплина и XP', 'Discipline & XP')}</button></li>
              <li><button onClick={() => scrollToSection('faq')} className="hover:text-emerald-400 transition">{tr('Savol-Javob', 'Вопросы и ответы', 'FAQ')}</button></li>
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="text-white font-bold uppercase tracking-wider text-[11px]">{tr('Kirish', 'Вход', 'Access')}</h4>
            <ul className="space-y-1.5">
              <li><button onClick={handleGoogleClick} className="hover:text-emerald-400 transition">{tr('Google bilan kirish', 'Войти через Google', 'Sign in with Google')}</button></li>
              <li className="flex items-center gap-1.5 text-slate-500 pt-1">
                <Lock className="w-3.5 h-3.5 text-emerald-500" />
                <span>{tr('Supabase Cloud Himoyalangan', 'Защита облака Supabase', 'Secured by Supabase Cloud')}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-600">
          <span>© 2026 TradeRank. {tr('Barcha huquqlar himoyalangan.', 'Все права защищены.', 'All rights reserved.')}</span>
          <span className="flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-emerald-500" />
            <span>{tr('Intizomli treyding platformasi', 'Платформа дисциплинированного трейдинга', 'Disciplined trading platform')}</span>
          </span>
        </div>
      </footer>
    </div>
  );
};
