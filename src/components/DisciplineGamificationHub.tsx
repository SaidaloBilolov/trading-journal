import React, { useState, useMemo } from 'react';
import { 
  Trophy, 
  Flame, 
  Zap, 
  Award, 
  Sparkles, 
  Plus, 
  FileText, 
  Download, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Target, 
  Compass, 
  Brain, 
  BookOpen, 
  ChevronRight, 
  Filter,
  ShieldCheck,
  TrendingUp,
  Clock,
  ArrowUpRight,
  HelpCircle,
  Lock,
  Unlock,
  Share2
} from 'lucide-react';
import { Trade } from '../types/journal';
import { 
  calculateDisciplineGamification, 
  TRADER_RANKS, 
  TraderRank, 
  evaluateTradeReward 
} from '../utils/disciplineGamification';
import { useLanguage } from '../contexts/LanguageContext';
import { DisciplineShareCardModal } from './DisciplineShareCardModal';

interface DisciplineGamificationHubProps {
  trades: Trade[];
  accountName: string;
  onOpenNewTrade: () => void;
  onSelectTrade: (trade: Trade) => void;
  onExportPDF: () => void;
  onExportExcel: () => void;
  userName?: string;
  userAvatar?: string;
}

export const DisciplineGamificationHub: React.FC<DisciplineGamificationHubProps> = ({
  trades,
  accountName,
  onOpenNewTrade,
  onSelectTrade,
  onExportPDF,
  onExportExcel,
  userName,
  userAvatar,
}) => {
  const { tr } = useLanguage();
  const gamification = useMemo(() => calculateDisciplineGamification(trades), [trades]);

  const [tradeFilter, setTradeFilter] = useState<'ALL' | 'PERFECT' | 'GOOD_LOSS' | 'BREACH'>('ALL');
  const [isShareOpen, setIsShareOpen] = useState(false);

  // Filtrlangan sdelkalar
  const filteredTrades = useMemo(() => {
    if (tradeFilter === 'ALL') return gamification.evaluatedTrades;
    if (tradeFilter === 'PERFECT') {
      return gamification.evaluatedTrades.filter((item) => item.reward.type === 'ONE_GOOD_TRADE');
    }
    if (tradeFilter === 'GOOD_LOSS') {
      return gamification.evaluatedTrades.filter((item) => item.reward.type === 'GOOD_LOSS');
    }
    return gamification.evaluatedTrades.filter((item) => item.reward.type === 'RULE_BREACH');
  }, [gamification.evaluatedTrades, tradeFilter]);

  const isNegativeXp = gamification.totalXp < 0;
  const formattedTotalXp = `${gamification.totalXp > 0 ? '+' : ''}${gamification.totalXp.toLocaleString()} XP`;
  const recentTenTrades = useMemo(
    () => [...gamification.evaluatedTrades].slice(0, 10).reverse(),
    [gamification.evaluatedTrades]
  );

  const rankColorStyles = {
    amber: {
      badgeBg: 'bg-amber-500/15',
      badgeBorder: 'border-amber-500/30',
      badgeText: 'text-amber-400',
      progressFill: 'from-amber-500 to-amber-600',
      glow: 'shadow-amber-500/10',
    },
    cyan: {
      badgeBg: 'bg-cyan-500/15',
      badgeBorder: 'border-cyan-500/30',
      badgeText: 'text-cyan-400',
      progressFill: 'from-cyan-500 to-teal-500',
      glow: 'shadow-cyan-500/10',
    },
    emerald: {
      badgeBg: 'bg-emerald-500/15',
      badgeBorder: 'border-emerald-500/30',
      badgeText: 'text-emerald-400',
      progressFill: 'from-emerald-500 to-teal-400',
      glow: 'shadow-emerald-500/10',
    },
    purple: {
      badgeBg: 'bg-purple-500/15',
      badgeBorder: 'border-purple-500/30',
      badgeText: 'text-purple-400',
      progressFill: 'from-purple-500 to-indigo-500',
      glow: 'shadow-purple-500/10',
    },
  }[gamification.currentRank.color] || {
    badgeBg: 'bg-emerald-500/15',
    badgeBorder: 'border-emerald-500/30',
    badgeText: 'text-emerald-400',
    progressFill: 'from-emerald-500 to-teal-400',
    glow: 'shadow-emerald-500/10',
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      
      {/* 1. HERO SPOTLIGHT BANNER: RANK, XP PROGRESS & HIGH-IMPACT METRICS */}
      <div className={`relative overflow-hidden bg-gradient-to-br from-[#070e1b] via-[#0d182b] to-[#071324] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 border ${
        isNegativeXp ? 'border-rose-500/40' : 'border-emerald-500/40'
      }`}>
        
        {/* Decorative background glow */}
        <div className={`absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full blur-3xl pointer-events-none ${
          isNegativeXp ? 'bg-rose-500/10' : 'bg-emerald-500/10'
        }`} />
        <div className="absolute bottom-0 left-1/4 -mb-20 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 pb-6 border-b border-slate-800/80">
          
          {/* Rank Title & Level Info */}
          <div className="flex items-center gap-4 sm:gap-5">
            <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-3xl border-2 flex items-center justify-center text-3xl sm:text-4xl shadow-xl shrink-0 transform hover:scale-105 transition-transform duration-300 ${
              isNegativeXp
                ? 'bg-rose-500/15 border-rose-500/40 shadow-rose-950/40'
                : `${rankColorStyles.badgeBg} ${rankColorStyles.badgeBorder} shadow-emerald-950/50`
            }`}>
              {isNegativeXp ? '⚠️' : gamification.currentRank.badgeIcon}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full ${rankColorStyles.badgeBg} ${rankColorStyles.badgeText} border ${rankColorStyles.badgeBorder} font-bold shadow-sm`}>
                  LEVEL {gamification.currentRank.level}
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800/90 text-slate-200 border border-slate-700/70 font-medium">
                  {accountName}
                </span>
                {isNegativeXp && (
                  <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/35 font-bold">
                    {tr('Intizom Qarzi • Recovery', 'Долг дисциплины • Восстановление', 'Discipline Debt • Recovery')}
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight mt-1.5">
                {gamification.currentRank.titleUz}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
                {tr(
                  'Miyani puldan ($ PnL) emas, 100% intizomli harakatdan dopamin olishga o‘rgatamiz! (One Good Trade)',
                  'Учим мозг получать дофамин не от денег ($), а от 100% дисциплины! (One Good Trade)',
                  'Train your brain to seek dopamine from 100% disciplined execution over random P&L!'
                )}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-start lg:justify-end">
            <button
              onClick={onOpenNewTrade}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-bold text-xs sm:text-sm transition-all shadow-lg shadow-emerald-500/25 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>{tr('+ Sdelka (Checklist)', '+ Сделка (Чек-лист)', '+ Trade (Checklist)')}</span>
            </button>
            <button
              onClick={() => setIsShareOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-bold text-xs transition shadow-sm cursor-pointer"
              title={tr('Post / Story uchun rasm va tekshirish linki', 'Карточка для Поста/Сторис и ссылка-аудит', 'Post/Story card & Audit link')}
            >
              <Share2 className="w-4 h-4" />
              <span>{tr('Post / Story & Link', 'Пост / Сторис & Ссылка', 'Post / Story & Link')}</span>
            </button>
            <button
              onClick={onExportPDF}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-slate-600 text-slate-200 font-semibold text-xs transition shadow-sm"
              title={tr('Intizom auditi va hisobotini PDF formatida yuklab olish', 'Скачать PDF-аудит дисциплины', 'Download PDF discipline audit')}
            >
              <FileText className="w-4 h-4 text-rose-400" />
              <span>PDF Audit</span>
            </button>
            <button
              onClick={onExportExcel}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-slate-600 text-slate-200 font-semibold text-xs transition shadow-sm"
              title={tr('Sdelkalar va intizom ballarini CSV (.csv) jadvaliga ko‘chirish', 'Экспорт сделок и баллов XP в CSV', 'Export trades & XP to CSV')}
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>CSV (.csv)</span>
            </button>
          </div>
        </div>

        {/* XP Progress Bar & Formula Ledger */}
        <div className={`relative z-10 space-y-3 bg-slate-950/70 border p-4 sm:p-5 rounded-2xl ${
          isNegativeXp ? 'border-rose-500/35' : 'border-slate-800/80'
        }`}>
          <div className="flex flex-wrap items-center justify-between text-xs gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-slate-400 font-medium">{tr('Jami Sof Ballar:', 'Итого чистых XP:', 'Total Net XP:')}</span>
              <span className={`text-lg sm:text-xl font-extrabold font-mono px-2.5 py-0.5 rounded-xl border ${
                isNegativeXp
                  ? 'bg-rose-500/15 text-rose-400 border-rose-500/35'
                  : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35'
              }`}>
                {formattedTotalXp}
              </span>
              {/* Transparent Formula Breakdown */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                  +{gamification.earnedXp.toLocaleString()} XP {tr('yutuq', 'награда', 'earned')}
                </span>
                <span className="text-slate-600">/</span>
                <span className="px-2 py-0.5 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/20">
                  -{gamification.lostXp.toLocaleString()} XP {tr('jarima', 'штраф', 'penalty')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-slate-400">
              {gamification.nextRank ? (
                <>
                  <span>{tr('Keyingi unvon:', 'Следующий ранг:', 'Next rank:')}</span>
                  <span className="font-bold text-white flex items-center gap-1">
                    <span>{gamification.nextRank.badgeIcon}</span>
                    <span>{gamification.nextRank.titleUz}</span>
                  </span>
                  <span className={`font-mono font-semibold ${isNegativeXp ? 'text-amber-400' : 'text-emerald-400'}`}>
                    ({(gamification.nextRank.minXp - gamification.totalXp).toLocaleString()} XP {tr('qoldi', 'осталось', 'left')})
                  </span>
                </>
              ) : (
                <span className="text-purple-400 font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  {tr('Maksimal Darajaga Erishildi!', 'Максимальный ранг достигнут!', 'Max Rank Reached!')}
                </span>
              )}
            </div>
          </div>

          <div className="w-full bg-slate-900 rounded-full h-3.5 overflow-hidden p-0.5 border border-slate-700/60">
            {isNegativeXp ? (
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-600 via-rose-500 to-amber-500 transition-all duration-700 shadow-md"
                style={{ width: `${Math.min(100, Math.max(8, Math.round((Math.abs(gamification.totalXp) / 1000) * 100)))}%` }}
              />
            ) : (
              <div
                className={`h-full rounded-full bg-gradient-to-r ${rankColorStyles.progressFill} transition-all duration-700 shadow-md`}
                style={{ width: `${gamification.totalXp === 0 ? 0 : Math.max(3, gamification.levelProgressPct)}%` }}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            {isNegativeXp ? (
              <span className="text-rose-300 font-medium">
                ⚠️ Manfiy balansni <strong className="text-white font-mono">0 XP</strong> ga tiklash uchun yana <strong className="text-emerald-400 font-mono">+{Math.abs(gamification.totalXp).toLocaleString()} XP</strong> ({Math.ceil(Math.abs(gamification.totalXp) / 100)} ta mukammal sdelka) kerak.
              </span>
            ) : (
              <span className="text-slate-400">
                Daraja progressi: <strong className="text-white font-mono">{gamification.levelProgressPct}%</strong>
              </span>
            )}

            {recentTenTrades.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 text-[10px] uppercase tracking-wider font-semibold">Oxirgi sdelkalar:</span>
                <div className="flex items-center gap-1">
                  {recentTenTrades.map(({ trade, reward }) => (
                    <button
                      key={trade.id}
                      type="button"
                      onClick={() => onSelectTrade(trade)}
                      title={`${trade.instrument} (${trade.date}): ${reward.xp > 0 ? `+${reward.xp}` : reward.xp} XP`}
                      className={`w-5 h-5 rounded-md text-[10px] font-bold flex items-center justify-center border transition hover:scale-110 cursor-pointer ${
                        reward.type === 'ONE_GOOD_TRADE'
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                          : reward.type === 'GOOD_LOSS'
                          ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                          : 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                      }`}
                    >
                      {reward.type === 'ONE_GOOD_TRADE' ? '✓' : reward.type === 'GOOD_LOSS' ? '🛡' : '✕'}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 4 High-Impact Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          
          {/* Card 1: Discipline Score */}
          <div className="bg-[#0b1220]/90 border border-slate-800 rounded-2xl p-4 shadow-inner flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                {tr('Intizom Foizi', 'Индекс дисциплины', 'Discipline Score')}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                {gamification.perfectTradesCount + gamification.goodLossCount}/{trades.length}
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
                  {gamification.disciplineScore}%
                </span>
                <span className="text-[11px] text-slate-400 font-medium">{tr('qoidali', 'по плану', 'compliant')}</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                {gamification.disciplineScore >= 80 ? tr('🟢 Ajoyib professional intizom', '🟢 Отличная про-дисциплина', '🟢 Great pro discipline') : tr('🟡 Rejaga bo‘ysunishni oshiring', '🟡 Повышайте соблюдение плана', '🟡 Improve rule adherence')}
              </p>
            </div>
          </div>

          {/* Card 2: Current Streak (No-Breach) */}
          <div className="bg-[#0b1220]/90 border border-slate-800 rounded-2xl p-4 shadow-inner flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-amber-400">
                <Flame className="w-4 h-4" />
                {tr('Joriy Seriya (Streak)', 'Текущая серия', 'Current Streak')}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                NO-BREACH
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-extrabold text-amber-400 font-mono">
                  {gamification.streakNoBreach}
                </span>
                <span className="text-[11px] text-slate-400 font-medium">{tr('sdelka', 'сделок', 'trades')}</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                {tr('Ketma-ket 100% qoidaga amal qilingan', 'Подряд сделок строго по правилам', 'Consecutive 100% rule-compliant trades')}
              </p>
            </div>
          </div>

          {/* Card 3: Best Streak Record */}
          <div className="bg-[#0b1220]/90 border border-slate-800 rounded-2xl p-4 shadow-inner flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-cyan-400">
                <Zap className="w-4 h-4" />
                {tr('Rekord Seriya', 'Рекордная серия', 'Best Streak')}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                {tr('ENG YUQORI', 'РЕКОРД', 'PEAK')}
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-extrabold text-cyan-400 font-mono">
                  {gamification.bestStreakNoBreach}
                </span>
                <span className="text-[11px] text-slate-400 font-medium">{tr('sdelka', 'сделок', 'trades')}</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                {tr('Tarixdagi eng uzoq intizomli seriya', 'Самая длинная серия без нарушений', 'Longest streak in history')}
              </p>
            </div>
          </div>

          {/* Card 4: Rule Breaches vs Good Losses */}
          <div className="bg-[#0b1220]/90 border border-slate-800 rounded-2xl p-4 shadow-inner flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-rose-400">
                <AlertTriangle className="w-4 h-4" />
                {tr('Qoida Buzilishlari', 'Нарушения правил', 'Rule Breaches')}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/20">
                -{gamification.lostXp.toLocaleString()} XP
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-rose-400 font-mono">
                  {gamification.breachCount}
                </span>
                <span className="text-[11px] text-slate-400">{tr('ta xato', 'ошибок', 'breaches')}</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                {tr('Intizomli zararlar:', 'Дисциплинированных SL:', 'Good Losses:')} <span className="text-emerald-400 font-bold">{gamification.goodLossCount}</span> (+50 XP)
              </p>
            </div>
          </div>

        </div>

      </div>

      {/* 2. XP YIG'ISH VA INTIZOM QOIDALARI (HOW TO EARN XP & AVOID MISTAKES) */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-emerald-400" />
            <span>{tr('XP Ballari va Intizom Qoidalari', 'Баллы XP и правила дисциплины', 'XP Scoring & Discipline Rules')}</span>
          </h2>
          <p className="text-xs text-slate-400">
            {tr('Har bir sdelka o‘z natijasiga emas, bajarilgan qoidalar sifatiga qarab baholanadi.', 'Каждая сделка оценивается не по деньгам, а по качеству исполнения.', 'Every trade is scored by rule execution quality rather than luck or random P&L.')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Card 1: One Good Trade */}
          <div className="bg-gradient-to-b from-emerald-950/30 to-[#07131b] border border-emerald-500/40 rounded-3xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-xl text-emerald-400">
                  🏆
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono font-bold text-xs">
                  +100 XP
                </span>
              </div>
              <h3 className="text-base font-bold text-white">One Good Trade (Mukammal Ijro)</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                100% barcha checklist qoidalariga amal qilingan va foyda bilan yopilgan sdelka. Barcha shartlar bekamu-ko‘st bajarilgan!
              </p>
              <div className="bg-emerald-950/40 border border-emerald-500/20 rounded-xl p-3 text-[11px] text-emerald-300 italic">
                “Bitta ajoyib sdelka qiling, keyin navbatdagi ajoyib sdelka ustida ishlang. Foyda esa to‘g‘ri harakatlarning nojo‘ya natijasidir.”
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-emerald-900/40 flex items-center justify-between text-xs text-emerald-400 font-semibold">
              <span>Sizda: {gamification.perfectTradesCount} ta</span>
              <span>Jami: +{gamification.perfectTradesCount * 100} XP</span>
            </div>
          </div>

          {/* Card 2: Good Loss */}
          <div className="bg-gradient-to-b from-cyan-950/30 to-[#07131b] border border-cyan-500/40 rounded-3xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-xl text-cyan-400">
                  🛡️
                </div>
                <span className="px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-mono font-bold text-xs">
                  +50 XP
                </span>
              </div>
              <h3 className="text-base font-bold text-white">Good Loss (Intizomli Zarar)</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Stop Loss urildi, lekin sdelka 100% qoidalar (sweep, POI, risk nazorati) asosida ochilgan. SL surilmadi, risk qat’iy saqlandi!
              </p>
              <div className="bg-cyan-950/40 border border-cyan-500/20 rounded-xl p-3 text-[11px] text-cyan-300 italic">
                “Zarar — bu treyding biznesining tabiiy xarajatidir. Intizomli zarar qilgan treyder g‘olibdir, chunki uning kapitali omon qoladi.”
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-cyan-900/40 flex items-center justify-between text-xs text-cyan-400 font-semibold">
              <span>Sizda: {gamification.goodLossCount} ta</span>
              <span>Jami: +{gamification.goodLossCount * 50} XP</span>
            </div>
          </div>

          {/* Card 3: Rule Breach */}
          <div className="bg-gradient-to-b from-rose-950/30 to-[#15070a] border border-rose-500/40 rounded-3xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-xl text-rose-400">
                  ⚠️
                </div>
                <span className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 font-mono font-bold text-xs">
                  -200 XP
                </span>
              </div>
              <h3 className="text-base font-bold text-white">Rule Breach (Qoida Buzilishi)</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Qoidalar buzildi: FOMO, likvidlik olinmasdan kirish, Stop Loss surish, avtobusda/ko‘chada savdo qilish yoki riskni oshirib yuborish.
              </p>
              <div className="bg-rose-950/40 border border-rose-500/20 rounded-xl p-3 text-[11px] text-rose-300 italic">
                “Qoida buzilgan sdelkadan hatto foyda ko‘rsangiz ham, bu yomon trade hisoblanadi. Chunki bu miyani noto‘g‘ri odatga o‘rgatadi.”
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-rose-900/40 flex items-center justify-between text-xs text-rose-400 font-semibold">
              <span>Sizda: {gamification.breachCount} ta</span>
              <span className="font-mono">Jami: -{gamification.lostXp.toLocaleString()} XP</span>
            </div>
          </div>

        </div>
      </div>

      {/* 3. IDEAL TRADE'NING 5 OLTIN QOIDASI (ONE GOOD TRADE PLAYBOOK) */}
      <div className="bg-[#0b101b] border border-slate-800/80 rounded-3xl p-6 sm:p-7 shadow-xl space-y-6">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Compass className="w-5 h-5 text-cyan-400" />
            <span>100% Ideal Trade'ning 5 Oltin Qoidasi (One Good Trade Playbook)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Har bir sdelkaga kirishdan avval o‘zingizdan ushbu 5 ta shart to‘liq bajarilganini so‘rang. Ularga rioya qilsangiz, avtomatik +100 XP olasiz!
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 sm:gap-4">
          
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between hover:border-emerald-500/40 transition">
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold text-emerald-400 px-2 py-0.5 rounded-md bg-emerald-500/10 inline-block">
                1-QOIDA
              </span>
              <h4 className="text-sm font-bold text-white">Likvidlik Sweep (Asia / London / NY)</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Kamida 1 ta sessiya (Osiyo, London yoki Pre-market/NY) High yoki Low likvidligi olingan bo‘lishi shart. Likvidliksiz kirish taqiqlanadi!
              </p>
            </div>
            <div className="mt-3 text-[10px] text-emerald-400 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Yonilg‘i olindi</span>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between hover:border-emerald-500/40 transition">
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold text-cyan-400 px-2 py-0.5 rounded-md bg-cyan-500/10 inline-block">
                2-QOIDA
              </span>
              <h4 className="text-sm font-bold text-white">HTF POI (H4 / H1 FVG yoki OB)</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Katta taymfreymda aniq manzil: narx nima sababdan qaytmoqda? FVG yoki Order Block zonasi bormi? O‘rtada savdo qilmang.
              </p>
            </div>
            <div className="mt-3 text-[10px] text-cyan-400 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Kontekst tasdiqlandi</span>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between hover:border-emerald-500/40 transition">
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold text-purple-400 px-2 py-0.5 rounded-md bg-purple-500/10 inline-block">
                3-QOIDA
              </span>
              <h4 className="text-sm font-bold text-white">LTF Tasdiq (M1 / M5 MSS yoki iFVG)</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Bozor strukturasi sinishini (Market Structure Shift) yoki iFVG hosil bo‘lishini kuting. Shoshilmang, bozor o‘z yo‘lini ko‘rsatsin.
              </p>
            </div>
            <div className="mt-3 text-[10px] text-purple-400 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Struktura o‘zgardi</span>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between hover:border-emerald-500/40 transition">
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold text-amber-400 px-2 py-0.5 rounded-md bg-amber-500/10 inline-block">
                4-QOIDA
              </span>
              <h4 className="text-sm font-bold text-white">Aniq Target (Draw on Liquidity)</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Take Profit havoga qo‘yilmaydi! Eng yaqin qarama-qarshi likvidlik maydoni (PDH/PDL yoki sessiya ekstremumi)ga qo‘yiladi.
              </p>
            </div>
            <div className="mt-3 text-[10px] text-amber-400 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Maqsad aniq</span>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between hover:border-emerald-500/40 transition">
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold text-rose-400 px-2 py-0.5 rounded-md bg-rose-500/10 inline-block">
                5-QOIDA
              </span>
              <h4 className="text-sm font-bold text-white">Qat’iy Risk ($40–$45 / 1-2 mikro)</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Stop Loss qo‘yildimi — uni aslo orqaga surmang! Bitta sdelkaga 0.2% dan ortiq xavf qilmang. Kunlik qalqon limitini buzmang.
              </p>
            </div>
            <div className="mt-3 text-[10px] text-rose-400 font-medium flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Kapital himoyalangan</span>
            </div>
          </div>

        </div>
      </div>

      {/* 4. XATOLAR TAHLILI VA PSIXOLOGIK RETSEPTLAR (MISTAKES DIAGNOSTICS & ANTIDOTES) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left: Dynamic Mistake Breakdown */}
        <div className="bg-[#0b101b] border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <span>Qaysi Xatolar Sababli XP Yo‘qotildi?</span>
              </h3>
              <p className="text-xs text-slate-400">Jurnalga kiritilgan sdelkalaringizdagi xatolar diagnostikasi</p>
            </div>
            <span className="text-xs font-mono px-2 py-1 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/20 font-bold">
              -{gamification.breachCount * 200} XP
            </span>
          </div>

          {gamification.mistakes.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 mx-auto flex items-center justify-center text-xl">
                ✨
              </div>
              <p className="text-sm font-bold text-white">Qoida buzilishlari topilmadi!</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Siz hozirgacha barcha sdelkalaringizda intizomni mukammal saqlagansiz. Shunday davom eting!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {gamification.mistakes.map((m, idx) => (
                <div key={idx} className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-rose-300 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-rose-400" />
                      {m.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-300">
                        {m.count} marta
                      </span>
                      <span className="text-xs font-mono font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20">
                        -{m.lostXp} XP
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
                    <strong className="text-emerald-400">Dori (Maslahat): </strong> {m.tipUz}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Trader Rank Roadmap */}
        <div className="bg-[#0b101b] border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-400" />
                <span>Treder Unvonlari Yo‘l Xaritasi</span>
              </h3>
              <p className="text-xs text-slate-400">XP to‘plab yangi professional pog‘onalarni oching</p>
            </div>
            <span className={`text-xs font-mono font-bold ${isNegativeXp ? 'text-rose-400' : 'text-emerald-400'}`}>
              {formattedTotalXp}
            </span>
          </div>

          <div className="space-y-3">
            {TRADER_RANKS.map((rank) => {
              const isCurrent = rank.level === gamification.currentRank.level;
              const isUnlocked = gamification.totalXp >= rank.minXp;
              const neededXp = rank.minXp - gamification.totalXp;

              return (
                <div 
                  key={rank.level}
                  className={`p-4 rounded-2xl border transition-all ${
                    isCurrent
                      ? isNegativeXp
                        ? 'bg-rose-950/20 border-rose-500/40 shadow-lg shadow-rose-950/30 ring-1 ring-rose-500/25'
                        : 'bg-emerald-950/25 border-emerald-500/50 shadow-lg shadow-emerald-950/40 ring-1 ring-emerald-500/30'
                      : isUnlocked
                      ? 'bg-slate-900/40 border-slate-800 text-slate-300'
                      : 'bg-slate-950/40 border-slate-800/50 opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="text-2xl">{rank.badgeIcon}</div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-bold">
                            Level {rank.level}
                          </span>
                          <h4 className="text-sm font-bold text-white">{rank.titleUz}</h4>
                          {isCurrent && (
                            <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${
                              isNegativeXp
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                                : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                            }`}>
                              {isNegativeXp ? 'RECOVERY' : 'HOZIRGI FAOL'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {rank.level === 1 && 'Boshlang‘ich intizom, Stop Loss qo‘yish va xatolarni kamaytirish.'}
                          {rank.level === 2 && '10+ ketma-ket qoidali sdelka va hissiyotlarni to‘liq jilovlash.'}
                          {rank.level === 3 && 'Benuqson likvidlik sweep va POI zonalarni tanlash mahorati.'}
                          {rank.level === 4 && 'Institut darajasidagi intizom, sovuqqon ijro va eng yuqori daraja.'}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-mono font-bold text-slate-200 block">
                        {rank.minXp} XP
                      </span>
                      {isUnlocked ? (
                        <span className="text-[10px] text-emerald-400 flex items-center gap-1 justify-end mt-0.5">
                          <Unlock className="w-3 h-3" /> Ochiq
                        </span>
                      ) : (
                        <span className={`text-[10px] flex items-center gap-1 justify-end mt-0.5 font-mono ${
                          rank.level === 1 ? 'text-rose-400' : 'text-slate-500'
                        }`}>
                          <Lock className="w-3 h-3" /> {neededXp.toLocaleString()} XP kerak
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* 5. SDELKALAR INTIZOM AUDITI VA XP FEED (DETAILED AUDIT LIST) */}
      <div className="bg-[#0b101b] border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-400" />
              <span>{tr('Sdelkalar Intizom Auditi va Tarixi', 'Аудит дисциплины и история сделок', 'Trade Discipline Audit & Feed')}</span>
            </h3>
            <p className="text-xs text-slate-400">
              {tr('Har bir sdelkangiz qoidaga amal qilganligiga qarab baholangan ro‘yxat', 'Список всех сделок с оценкой соблюдения правил', 'Every trade graded by your playbook compliance')}
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            <button
              onClick={() => setTradeFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                tradeFilter === 'ALL'
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              {tr('Barchasi', 'Все', 'All')} ({gamification.evaluatedTrades.length})
            </button>
            <button
              onClick={() => setTradeFilter('PERFECT')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                tradeFilter === 'PERFECT'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-emerald-400 hover:bg-slate-900'
              }`}
            >
              🏆 Perfect (+100 XP) ({gamification.perfectTradesCount})
            </button>
            <button
              onClick={() => setTradeFilter('GOOD_LOSS')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                tradeFilter === 'GOOD_LOSS'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-cyan-400 hover:bg-slate-900'
              }`}
            >
              🛡️ Good Loss (+50 XP) ({gamification.goodLossCount})
            </button>
            <button
              onClick={() => setTradeFilter('BREACH')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                tradeFilter === 'BREACH'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  : 'text-slate-400 hover:text-rose-400 hover:bg-slate-900'
              }`}
            >
              ⚠️ Qoida Buzilgan (-200 XP) ({gamification.breachCount})
            </button>
          </div>
        </div>

        {/* Trade Feed */}
        {filteredTrades.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-xs">
            Ushbu filtr bo‘yicha sdelkalar topilmadi.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredTrades.map(({ trade, reward }) => (
              <div
                key={trade.id}
                onClick={() => onSelectTrade(trade)}
                className="py-3.5 px-3 rounded-2xl hover:bg-slate-900/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 cursor-pointer transition-colors group"
              >
                {/* Left: Trade info & Instrument */}
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                    reward.type === 'ONE_GOOD_TRADE'
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : reward.type === 'GOOD_LOSS'
                      ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30'
                      : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                  }`}>
                    {reward.type === 'ONE_GOOD_TRADE' ? '🏆' : reward.type === 'GOOD_LOSS' ? '🛡️' : '⚠️'}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white text-xs px-2 py-0.5 bg-slate-800 rounded-lg">
                        {trade.instrument}
                      </span>
                      <span className={`text-xs font-semibold ${trade.direction === 'Long' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {trade.direction}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">
                        {trade.date} • {trade.time}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                      {trade.notes || trade.entry_reason || trade.mental_state || 'Izohsiz sdelka'}
                    </p>
                  </div>
                </div>

                {/* Right: Badge, Checklist score & Net PnL */}
                <div className="flex items-center justify-between w-full md:w-auto md:justify-end gap-4 shrink-0">
                  <span className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-xl border ${
                    reward.type === 'ONE_GOOD_TRADE'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : reward.type === 'GOOD_LOSS'
                      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                      : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                  }`}>
                    {reward.shortTag}
                  </span>

                  <span className="text-xs font-mono text-slate-400 hidden sm:inline">
                    Checklist: {trade.checklist_score}/{trade.checklist_total}
                  </span>

                  <div className="text-right min-w-[90px]">
                    <span className={`text-sm font-mono font-bold ${trade.net_pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {trade.net_pnl >= 0 ? '+' : ''}${trade.net_pnl.toFixed(2)}
                    </span>
                  </div>

                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-slate-300 transition-colors" />
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      <DisciplineShareCardModal
        trades={trades}
        accountName={accountName}
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        userName={userName}
        userAvatar={userAvatar}
      />
    </div>
  );
};
