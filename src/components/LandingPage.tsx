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

interface LandingPageProps {
  onGoogleLogin: () => Promise<{ success: boolean; message?: string }>;
}

type PreviewToolId = 'calendar' | 'notion' | 'xp' | 'drawdown' | 'checklist' | 'export';

const HERO_TOOLS: { id: PreviewToolId; label: string; title: string; desc: string }[] = [
  {
    id: 'calendar',
    label: 'P&L Kalendar',
    title: 'Kunlik va Haftalik P&L Kalendari',
    desc: 'Har bir savdo kunidagi sof foyda, zarar va sdelkalar sonini vizual kataklarda ko‘ring.',
  },
  {
    id: 'checklist',
    label: 'Pre-Trade Checklist',
    title: 'ICT, Classic yoki Maxsus Strategiya',
    desc: 'Sdelkadan avval o‘z shartlaringizni belgilang — FOMO va rejasiz kirishlarni to‘xtating.',
  },
  {
    id: 'xp',
    label: 'Intizom & XP',
    title: 'One Good Trade Gamifikatsiya',
    desc: '100% qoidali sdelka uchun +100 XP, intizomli zarar uchun +50 XP va Streak reytingi.',
  },
  {
    id: 'drawdown',
    label: 'Prop & FX Nazorat',
    title: 'Trailing va Statik Drawdown Qalqoni',
    desc: 'Futures prop (Trailing) hamda FX prop (Statik) hisoblari uchun aniq sliv chegarasi nazorati.',
  },
  {
    id: 'notion',
    label: 'Notion Jadval',
    title: 'To‘liq Notion Uslubidagi Jurnal',
    desc: 'Before, In-Trade va After grafik linklari, sessiya, HTF trend va SMT izohlari bir joyda.',
  },
  {
    id: 'export',
    label: 'PDF & CSV Eksport',
    title: 'Professional PDF Audit va CSV',
    desc: 'Hisobingiz nomi bilan bosiladigan grafik linkli PDF hisobot va Notion’ga mos CSV.',
  },
];

const CALENDAR_DAYS = [
  { day: '02', pnl: '+$312', trades: '2 ta', win: true },
  { day: '03', pnl: '+$185', trades: '1 ta', win: true },
  { day: '04', pnl: '-$55', trades: '1 ta', win: false },
  { day: '05', pnl: '+$420', trades: '3 ta', win: true },
  { day: '06', pnl: '+$260', trades: '2 ta', win: true },
  { day: '09', pnl: '+$195', trades: '1 ta', win: true },
  { day: '10', pnl: '-$48', trades: '1 ta', win: false },
  { day: '11', pnl: '+$510', trades: '2 ta', win: true },
  { day: '12', pnl: '+$140', trades: '1 ta', win: true },
  { day: '13', pnl: '+$340', trades: '2 ta', win: true },
];

const DEMO_CHECKLIST_SIM = [
  { id: 's1', title: 'Sessiya High / Low Sweep (Asosiy)', mandatory: true },
  { id: 's2', title: 'H4 / H1 FVG yoki Order Block Zonasi', mandatory: false },
  { id: 's3', title: 'M1 / M5 MSS yoki iFVG Tasdiq', mandatory: false },
  { id: 's4', title: 'Aniq Target (Draw on Liquidity)', mandatory: false },
  { id: 's5', title: 'Qat’iy Risk & Kunlik Qalqon', mandatory: false },
];

const FAQ_ITEMS = [
  {
    q: 'Mening ma’lumotlarim va hisoblarim boshqa foydalanuvchilarga ko‘rinadimi?',
    a: 'Yo‘q. Har bir Google akkaunt to‘liq izolyatsiyalangan — yangi kirgan foydalanuvchi faqat o‘z hisoblari, sdelkalari va strategiya qoidalarini ko‘radi.',
  },
  {
    q: 'ICT emas, o‘zimning Classic yoki maxsus strategiyamni kirita olamanmi?',
    a: 'Albatta. Sozlamalar → Strategiya & Shartlar bo‘limida tayyor ICT yoki Classic shablonlarni yuklashingiz, yoki 100% o‘zingizning shaxsiy checklist shartlaringizni yozishingiz mumkin.',
  },
  {
    q: 'Prop firm, shaxsiy Real va Backtest hisoblarini alohida yuritsa bo‘ladimi?',
    a: 'Ha. Futures Prop (Trailing Drawdown), FX Prop (Statik Drawdown), Real hisob va Backtest hisoblarini bir akkaunt ichida alohida-alohida yaratib kuzatishingiz mumkin.',
  },
  {
    q: 'Internet o‘chib qolsa yoki kesh tozalansa ma’lumotlar o‘chib ketmaydimi?',
    a: 'Yo‘q. TradeRank ikki tomonlama lokal zaxira, oflayn sinxronlash navbati va Supabase bulut saqlash tizimidan foydalanadi. Istalgan vaqtda to‘liq .json zaxira yuklab olish ham mumkin.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onGoogleLogin,
}) => {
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
      setAuthError(res.message || 'Google bilan kirishda xatolik yuz berdi');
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
                Intizomli Trading Journal & Prop Tahlil
              </p>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold text-slate-300">
            <button
              onClick={() => scrollToSection('features')}
              className="hover:text-emerald-400 transition cursor-pointer"
            >
              Imkoniyatlar
            </button>
            <button
              onClick={() => scrollToSection('prop-control')}
              className="hover:text-cyan-400 transition cursor-pointer"
            >
              Prop & FX Nazorat
            </button>
            <button
              onClick={() => scrollToSection('gamification')}
              className="hover:text-amber-400 transition cursor-pointer"
            >
              Intizom & XP
            </button>
            <button
              onClick={() => scrollToSection('strategies')}
              className="hover:text-emerald-400 transition cursor-pointer"
            >
              Strategiyalar
            </button>
            <button
              onClick={() => scrollToSection('faq')}
              className="hover:text-violet-400 transition cursor-pointer"
            >
              Savol-Javob
            </button>
          </nav>

          {/* Desktop Right Google Sign-In Button */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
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
              <span>{isGoogleLoading ? 'Kirilmoqda...' : 'Google bilan kirish'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-700" />
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300"
            aria-label="Menyuni ochish"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-800 bg-[#0b101b] px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-300">
              <button onClick={() => scrollToSection('features')} className="text-left py-2 px-3 rounded-xl bg-slate-900/70">Imkoniyatlar</button>
              <button onClick={() => scrollToSection('prop-control')} className="text-left py-2 px-3 rounded-xl bg-slate-900/70">Prop & FX Nazorat</button>
              <button onClick={() => scrollToSection('gamification')} className="text-left py-2 px-3 rounded-xl bg-slate-900/70">Intizom & XP</button>
              <button onClick={() => scrollToSection('strategies')} className="text-left py-2 px-3 rounded-xl bg-slate-900/70">Strategiyalar</button>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={handleGoogleClick}
                disabled={isGoogleLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-white text-slate-900 font-bold text-xs flex items-center justify-center gap-2"
              >
                <span>{isGoogleLoading ? 'Kirilmoqda...' : 'Google bilan kirish →'}</span>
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
                <Sparkles className="w-2.5 h-2.5" /> Yangi Avlod
              </span>
              <span className="text-xs text-slate-200 font-medium">
                Futures Prop, FX Prop, Real & Backtest
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-white leading-[1.06]">
              Treydingda{' '}
              <span className="bg-gradient-to-r from-emerald-400 via-cyan-300 to-amber-300 bg-clip-text text-transparent">
                Temir Intizom
              </span>{' '}
              va Aniq Natijalar Tizimi
            </h1>

            <p className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-xl">
              Tartibsiz Excel jadvallarini unuting. <strong className="text-slate-200">TradeRank</strong> bilan har bir sdelkani
              Before/In/After grafik linklari bilan saqlang, <strong className="text-cyan-300">Trailing & Statik Drawdown</strong> chegarasini kuzating
              va <strong className="text-amber-300">XP gamifikatsiya</strong> orqali intizomni odatga aylantiring.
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
                <span>{isGoogleLoading ? 'Google’ga yo‘naltirilmoqda...' : 'Bepul Google bilan boshlash'}</span>
                <ArrowRight className="w-4 h-4 text-slate-700" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="px-5 py-3.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-bold text-sm transition flex items-center gap-2 cursor-pointer"
              >
                <span>Imkoniyatlarni ko‘rish</span>
                <ChevronRight className="w-4 h-4 text-emerald-400" />
              </button>
            </div>

            {/* Trust Micro-Badges (Strictly accurate, zero fake stats) */}
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 pt-1">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-400" /> 100% Shaxsiy Izolyatsiya
              </span>
              <span className="flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5 text-cyan-400" /> Supabase Bulut + JSON Zaxira
              </span>
              <span className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" /> 10 soniyada ishga tushadi
              </span>
            </div>

            {/* Interactive Tool Switcher Pills */}
            <div className="pt-2 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                JONLI KO‘RINISHNI BOSIB SINAB KO‘RING • 6 TA VOSITA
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
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">Joriy Balans</span>
                      <span className="text-sm sm:text-base font-bold font-mono text-white">$52,259.00</span>
                      <span className="text-[10px] font-mono text-emerald-400 block">+4.52%</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#101726] border border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">Win Rate</span>
                      <span className="text-sm sm:text-base font-bold font-mono text-emerald-400">68.4%</span>
                      <span className="text-[10px] font-mono text-slate-400 block">PF: 2.64</span>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#101726] border border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">Qolgan Bufer</span>
                      <span className="text-sm sm:text-base font-bold font-mono text-cyan-400">$2,259</span>
                      <span className="text-[10px] font-mono text-emerald-400 block">Xavfsiz</span>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#070b14] border border-slate-800/90 p-3.5">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                        P&L Kalendar (Oylik Natija)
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
                      <span className="text-xs font-bold text-white block">Bosib tekshirib ko‘ring (Interaktiv):</span>
                      <span className="text-[11px] text-slate-400">ICT yoki Classic shartlar bosilganda ball hisoblanadi</span>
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
                      {simCheckedCount}/5 • {simMandatoryOk ? (simCheckedCount === 5 ? 'A+ (+100 XP)' : 'PARTIAL') : 'XAVFLI!'}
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
                              MAJBURIY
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
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300">+1,850 XP yutuq</span>
                      <span className="text-slate-600">/</span>
                      <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-300">-200 XP jarima</span>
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
                        FX Prop • Statik DD
                      </span>
                      <div className="text-base font-extrabold font-mono text-white">$10,215.08</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        Sliv chegarasi: <span className="text-rose-400">$9,000.00</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                        <div className="h-full w-4/5 bg-emerald-500 rounded-full" />
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-950 border border-cyan-500/35 space-y-2">
                      <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                        Futures • Trailing DD
                      </span>
                      <div className="text-base font-extrabold font-mono text-white">$52,180.00</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        Pik - 2K sliv: <span className="text-rose-400">$50,180.00</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                        <div className="h-full w-full bg-cyan-500 rounded-full" />
                      </div>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-purple-950/30 border border-purple-500/30 flex items-center justify-between text-xs">
                    <span className="text-purple-200 font-semibold flex items-center gap-2">
                      <FlaskConical className="w-4 h-4 text-purple-400" />
                      Backtest hisoblari alohida saqlanadi
                    </span>
                    <span className="font-mono text-purple-300 text-[11px]">OCT_NQ_2020</span>
                  </div>
                </div>
              )}

              {/* VIEW 5: NOTION JADVAL */}
              {selectedTool === 'notion' && (
                <div className="space-y-2.5 text-xs font-mono">
                  <div className="grid grid-cols-4 text-[10px] text-slate-500 px-3 uppercase font-bold">
                    <span>Sdelka</span>
                    <span>Setup / Qoida</span>
                    <span>Sof P&L</span>
                    <span className="text-right">XP Mukofot</span>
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
                        <span className="text-[10px] text-slate-400">Equity Curve + Bosiladigan Grafik Linklari</span>
                      </div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 font-bold">PDF</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-emerald-500/30 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Download className="w-5 h-5 text-emerald-400" />
                      <div>
                        <span className="text-xs font-bold text-white font-mono block">OCT_NQ_2020.csv</span>
                        <span className="text-[10px] text-slate-400">Backtest nomingiz bilan to‘g‘ridan-to‘g‘ri yuklanadi</span>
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
                    Barcha qoidalar bajarildi • Avto-qoralama va Bulut himoyasi faol
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/10 via-[#111827] to-emerald-500/10 border border-amber-500/30 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      INTIZOM SCORE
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
              <span>Prop, FX & Real</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Trailing va Statik drawdown bilan har bir hisob alohida nazoratda
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-base sm:text-lg font-extrabold text-white flex items-center justify-center sm:justify-start gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span>XP Gamifikatsiya</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Qoidali ijro uchun XP ballar, manfiy jarima va Streak olovi
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-base sm:text-lg font-extrabold text-white flex items-center justify-center sm:justify-start gap-2">
              <Compass className="w-5 h-5 text-emerald-400" />
              <span>ICT & Classic Strategiya</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Har bir treyder o‘z shaxsiy strategiyasi va majburiy shartlarini erkin tuzadi
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-base sm:text-lg font-extrabold text-white flex items-center justify-center sm:justify-start gap-2">
              <Shield className="w-5 h-5 text-violet-400" />
              <span>2x Zaxira & JSON Eksport</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Supabase buluti, oflayn navbat, PDF/CSV hisobot va to‘liq .json zaxira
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
            <Sparkles className="w-3.5 h-3.5" /> Professional Treyderlar Ekotizimi
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Emotsiyasiz va Tizimli Savdo Uchun Barcha Vositalar
          </h2>
          <p className="text-sm sm:text-base text-slate-400">
            FOMO va tartibsiz sdelkalarni to‘xtating — har bir qaroringiz aniq ma’lumotlarga asoslansin.
          </p>
        </div>

        {/* BLOCK 1: PROP & FX NAZORAT */}
        <div id="prop-control" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-24">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">
              01 • Ko‘p Hisobli Prop, Real & Backtest Nazorati
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
              Futures Trailing ham, Forex Statik Drawdown ham aniq hisoblanadi
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              $10,000 lik FX prop hisobmi yoki $50,000 lik Futures prop hisobmi — har biri o‘z
              boshlang‘ich balansidan foyda foizini (%) to‘g‘ri hisoblaydi. Forex hisoblarida sliv
              chizig‘i balans ortidan ko‘tarilmaydi (Statik), Futures hisoblarida esa pik balans bilan
              birga kuzatiladi.
            </p>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Har bir hisob uchun alohida P&L kalendar, balans va grafik</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Backtest hisoblari alohida ajratilgan — eksportda o‘z nomi bilan yuklanadi</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Profil ichida shaxsiy rasm, bio, trading uslubi va oylik maqsad indikatori</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-[#0b101b] border border-slate-800 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  Statik vs Trailing Drawdown Qalqoni
                </span>
                <span className="text-[11px] font-mono text-cyan-400">Real-Time Monitor</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-slate-950/90 border border-emerald-500/30 space-y-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                    FX Prop (Statik DD)
                  </span>
                  <div className="text-lg font-bold font-mono text-white">$10,040.08</div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    Qat’iy Sliv: <span className="text-rose-400">$9,000.00</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div className="h-full w-4/5 bg-emerald-500 rounded-full" />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/90 border border-cyan-500/30 space-y-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                    Futures Prop (Trailing DD)
                  </span>
                  <div className="text-lg font-bold font-mono text-white">$52,180.00</div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    Pik - 2K: <span className="text-rose-400">$50,180.00</span>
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
                  <span className="text-sm font-bold text-white">Intizom & XP Reytingi</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-mono font-bold">
                  Level 3: ICT Master
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="p-3.5 rounded-2xl bg-emerald-950/35 border border-emerald-500/30 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-emerald-300 block">🟢 One Good Trade</span>
                    <span className="text-[11px] text-slate-400">100% Checklist bajarilgan foydali sdelka</span>
                  </div>
                  <span className="font-mono font-extrabold text-sm text-emerald-400">+100 XP</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-500/30 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-amber-300 block">🟡 Good Loss (Intizomli Zarar)</span>
                    <span className="text-[11px] text-slate-400">Stop Loss oldi, lekin barcha qoidalar bajarildi</span>
                  </div>
                  <span className="font-mono font-extrabold text-sm text-amber-400">+50 XP</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-rose-950/30 border border-rose-500/30 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-rose-300 block">🔴 Rule Breach (Qoida Buzildi)</span>
                    <span className="text-[11px] text-slate-400">Manfiy XP (-200 / -400) qat’iy jarima ko‘rsatiladi</span>
                  </div>
                  <span className="font-mono font-extrabold text-sm text-rose-400">-200 XP</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
              02 • Psixologiya & Haqqoniy XP Gamifikatsiya
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
              Pulni ($) emas, Intizomni birinchi o‘ringa olib chiqing
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Mike Bellafiore (<em>One Good Trade</em>) va Brett Steenbarger (<em>The Psychology of Trading</em>)
              tamoyillari asosida qurilgan XP tizimi miyani puldan emas, to‘g‘ri bajarilgan jarayondan
              rag‘bat olishga o‘rgatadi. Qoida buzilsa, ballar manfiyga ham tushib real holatni ko‘rsatadi.
            </p>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300">
              <li className="flex items-center gap-2.5">
                <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                <span>Ketma-ket qoida buzilmaslik seriyasi (No-Breach Streak)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Unvonlar: Disciplined Rookie → Consistency Trader → ICT Playbook Master</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>100% ideal sdelka saqlanganda konfetti mukofot animatsiyasi</span>
              </li>
            </ul>
          </div>
        </div>

        {/* BLOCK 3: PDF AUDIT & CSV EKSPORT */}
        <div id="exports" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center scroll-mt-24">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-violet-400">
              03 • Notion Jadval, Grafik Linklari & Eksport
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
              Har bir sdelkangiz PDF Audit va CSV ko‘rinishida tayyor
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Savdodan oldingi (Before), savdo ichidagi (In Trade) va yakuniy (After) TradingView /
              FxReplay havolalarini ketma-ket saqlang. PDF hisobotda har bir grafik linki alohida
              bosiladigan ko‘rinishda chiqadi, CSV esa Notion va Excel’da xatosiz ochiladi.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <div className="px-4 py-2.5 rounded-2xl bg-[#0b101b] border border-slate-800 flex items-center gap-2 text-xs font-semibold text-slate-200">
                <FileText className="w-4 h-4 text-rose-400" />
                <span>Landscape PDF Audit + Equity Curve</span>
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-[#0b101b] border border-slate-800 flex items-center gap-2 text-xs font-semibold text-slate-200">
                <Download className="w-4 h-4 text-emerald-400" />
                <span>UTF-8 CSV (Notion & Excel mos)</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-[#0b101b] border border-slate-800 p-6 shadow-2xl space-y-3">
              <div className="text-xs font-bold text-slate-300 flex items-center justify-between pb-2 border-b border-slate-800">
                <span>Eksport Fayl Nomlari & Audit Namunasi</span>
                <span className="text-[10px] font-mono text-emerald-400">1-Klik Eksport</span>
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
                  Individual Strategiya Shablonlari
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Har kimga alohida
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-2">
                  <span className="text-xs font-bold text-emerald-400 block">⚡ ICT Smart Money</span>
                  <ul className="text-[11px] text-slate-400 space-y-1">
                    <li>• Asia / London Sweep</li>
                    <li>• H4 / H1 FVG yoki OB</li>
                    <li>• M1 / M3 / M5 MSS & iFVG</li>
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-cyan-500/30 space-y-2">
                  <span className="text-xs font-bold text-cyan-400 block">📊 Classic Texnik Tahlil</span>
                  <ul className="text-[11px] text-slate-400 space-y-1">
                    <li>• D1 / H4 Trend Yo‘nalishi</li>
                    <li>• Support / Resistance & Trendline</li>
                    <li>• Breakout/Retest + Volume & 1:2 R:R</li>
                  </ul>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-500/30 text-[11px] text-amber-200">
                🛠️ <strong>Maxsus rejim:</strong> Sozlamalar → <em>Strategiya & Shartlar</em> orqali istalgan shartni tahrirlang, majburiy belgilang yoki yangi qoida qo‘shing!
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              04 • Individual Strategiya Konstruktori
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
              ICT, Classic yoki o‘z shaxsiy strategiyangizni yozing
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Siz ICT Smart Money bo‘yicha savdo qilasizmi yoki klassik Support/Resistance,
              Breakout va Price Action bilan ishlaysizmi? Sozlamalar orqali har bir foydalanuvchi
              o‘zi uchun alohida strategiya va majburiy tekshiruv shartlarini tuzib oladi.
            </p>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Tayyor ICT va Classic shablonlarni 1 klikda yuklash</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Har bir shartni tahrirlash, majburiy qilish yoki yangi qoida qo‘shish</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Har bir foydalanuvchi uchun shaxsiy profil, rasm, trading uslubi va oylik maqsad</span>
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
              Qanday Ishlaydi?
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              3 Oddiy Qadamda Tartibli Savdo Tizimi
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-[#0b101b] border border-slate-800 space-y-3 hover:border-emerald-500/40 transition">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-mono font-extrabold">
                01
              </div>
              <h3 className="text-lg font-bold text-white">Hisobingizga Kiring</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Google akkauntingiz bilan 1 klikda kiring va Prop, FX, Real yoki Backtest hisobingizni
                kerakli balans bilan oching.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#0b101b] border border-slate-800 space-y-3 hover:border-cyan-500/40 transition">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-mono font-extrabold">
                02
              </div>
              <h3 className="text-lg font-bold text-white">Checklist & Sdelkani Yozing</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Sozlamalarda ICT, Classic yoki o‘z shaxsiy strategiya shartlaringizni tuzing, keyin
                har bir sdelkani Before/In/After linklari bilan saqlang.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#0b101b] border border-slate-800 space-y-3 hover:border-amber-500/40 transition">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 font-mono font-extrabold">
                03
              </div>
              <h3 className="text-lg font-bold text-white">XP Yig‘ing va Tahlil Qiling</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                P&L Kalendar, Drawdown qalqoni va Intizom XP reytingi orqali o‘sishingizni kuzatib,
                PDF/CSV hisobot oling.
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
            Ko‘p Beriladigan Savollar
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
            Yangi Treyderlar Uchun Muhim Javoblar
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
            <Target className="w-3.5 h-3.5" /> Intizom — Sizning Eng Katta Ustunligingiz
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white max-w-2xl mx-auto">
            TradeRank Jurnalingizga Hoziroq Kiring va Har Bir Sdelkani Nazorat Qiling
          </h2>
          <p className="text-sm text-slate-400 max-w-xl mx-auto">
            Barcha ma’lumotlar bulutda (Supabase) sinxronlanadi — telefon va kompyuterdan birdek foydalaning.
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
              <span>{isGoogleLoading ? 'Kirilmoqda...' : 'Google bilan kirish'}</span>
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
              Futures Prop, FX Prop, Real va Backtest hisoblari uchun yaratilgan intizom nazorati, P&L
              kalendar, XP gamifikatsiya va PDF/CSV audit tizimi.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-white font-bold uppercase tracking-wider text-[11px]">Bo‘limlar</h4>
            <ul className="space-y-1.5">
              <li><button onClick={() => scrollToSection('features')} className="hover:text-emerald-400 transition">Imkoniyatlar</button></li>
              <li><button onClick={() => scrollToSection('prop-control')} className="hover:text-emerald-400 transition">Prop & FX Nazorat</button></li>
              <li><button onClick={() => scrollToSection('gamification')} className="hover:text-emerald-400 transition">Intizom & XP</button></li>
              <li><button onClick={() => scrollToSection('faq')} className="hover:text-emerald-400 transition">Savol-Javob</button></li>
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="text-white font-bold uppercase tracking-wider text-[11px]">Kirish</h4>
            <ul className="space-y-1.5">
              <li><button onClick={handleGoogleClick} className="hover:text-emerald-400 transition">Google bilan kirish</button></li>
              <li className="flex items-center gap-1.5 text-slate-500 pt-1">
                <Lock className="w-3.5 h-3.5 text-emerald-500" />
                <span>Supabase Cloud Himoyalangan</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-600">
          <span>© 2026 TradeRank. Barcha huquqlar himoyalangan.</span>
          <span className="flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-emerald-500" />
            <span>Intizomli treyding platformasi</span>
          </span>
        </div>
      </footer>
    </div>
  );
};
