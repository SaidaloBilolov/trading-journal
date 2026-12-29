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
  Share2,
  RotateCcw
} from 'lucide-react';
import { Trade, DisciplineChallengeGoal } from '../types/journal';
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
  accountId?: string;
  challengeGoal?: DisciplineChallengeGoal;
  onUpdateChallengeGoal?: (goal: DisciplineChallengeGoal | undefined) => void;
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
  accountId,
  challengeGoal,
  onUpdateChallengeGoal,
  onOpenNewTrade,
  onSelectTrade,
  onExportPDF,
  onExportExcel,
  userName,
  userAvatar,
}) => {
  const { tr } = useLanguage();
  const gamification = useMemo(
    () => calculateDisciplineGamification(trades, challengeGoal),
    [trades, challengeGoal]
  );

  const [tradeFilter, setTradeFilter] = useState<'ALL' | 'PERFECT' | 'GOOD_LOSS' | 'BREACH'>('ALL');
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [draftTargetTrades, setDraftTargetTrades] = useState<number>(challengeGoal?.target_trades || 30);
  const [isEditingGoal, setIsEditingGoal] = useState(false);

  const handleStartOrResetChallenge = (targetCount: number, includeExistingStreak = false) => {
    if (!onUpdateChallengeGoal) return;
    const cleanTarget = Math.max(1, Math.min(500, Math.round(targetCount || 30)));
    let baselineIds = trades.map((t) => t.id);

    if (includeExistingStreak && gamification.streakNoBreach > 0) {
      const chrono = [...trades].sort((a, b) => {
        const da = `${a.date} ${a.time || '00:00'} ${a.created_at || ''}`;
        const db = `${b.date} ${b.time || '00:00'} ${b.created_at || ''}`;
        return da.localeCompare(db);
      });
      const keepStart = Math.max(0, chrono.length - gamification.streakNoBreach);
      baselineIds = chrono.slice(0, keepStart).map((t) => t.id);
    }

    onUpdateChallengeGoal({
      id: `ch-${Date.now()}`,
      target_trades: cleanTarget,
      started_at: new Date().toISOString(),
      baseline_trade_ids: baselineIds,
      account_id: accountId,
    });
    setIsEditingGoal(false);
  };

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
    <div className="space-y-5 animate-fadeIn">
      {/* 1. CLEAN RANK & XP PROGRESS CARD */}
      <div className={`bg-[#0b101b] rounded-2xl p-5 sm:p-6 shadow-sm space-y-5 border ${
        isNegativeXp ? 'border-rose-500/40' : 'border-slate-800'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          {/* Rank Title & Level Info */}
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center text-2xl shrink-0 ${
              isNegativeXp
                ? 'bg-rose-500/15 border-rose-500/35'
                : `${rankColorStyles.badgeBg} ${rankColorStyles.badgeBorder}`
            }`}>
              {isNegativeXp ? '⚠️' : gamification.currentRank.badgeIcon}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md ${rankColorStyles.badgeBg} ${rankColorStyles.badgeText} font-semibold`}>
                  LEVEL {gamification.currentRank.level}
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-400 font-medium">
                  {accountName}
                </span>
                {isNegativeXp && (
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-400 font-semibold">
                    {tr('Tiklanish', 'Восстановление', 'Recovery')}
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-2xl font-bold text-white tracking-tight mt-1">
                {gamification.currentRank.titleUz}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {tr(
                  'Pulga emas, 100% intizomli ijroga e’tibor qarating (One Good Trade).',
                  'Фокус не на деньгах, а на 100% дисциплине исполнения (One Good Trade).',
                  'Focus on 100% disciplined execution over random P&L (One Good Trade).'
                )}
              </p>
            </div>
          </div>

          {/* Single-line Compact Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenNewTrade}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{tr('Checklist Sdelka', 'Сделка', 'Checklist Trade')}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 font-medium text-xs transition cursor-pointer whitespace-nowrap"
              title={tr('Post / Story kartasi va audit linki', 'Карточка для Поста/Сторис и ссылка', 'Post/Story card & Audit link')}
            >
              <Share2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>{tr('Post / Story', 'Пост / Сторис', 'Post / Story')}</span>
            </button>
            <button
              type="button"
              onClick={onExportPDF}
              className="p-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-medium text-xs flex items-center gap-1 transition cursor-pointer"
              title={tr('PDF Audit yuklab olish', 'Скачать PDF', 'Download PDF')}
            >
              <FileText className="w-3.5 h-3.5 text-rose-400" />
              <span>PDF</span>
            </button>
            <button
              type="button"
              onClick={onExportExcel}
              className="p-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-medium text-xs flex items-center gap-1 transition cursor-pointer"
              title={tr('CSV yuklab olish', 'Скачать CSV', 'Download CSV')}
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Flat XP Progress Bar */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between text-xs gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-400 font-medium">{tr('Jami XP:', 'Итого XP:', 'Net XP:')}</span>
              <span className={`text-base font-bold font-mono px-2.5 py-0.5 rounded-lg ${
                isNegativeXp ? 'bg-rose-500/15 text-rose-400' : 'bg-emerald-500/15 text-emerald-400'
              }`}>
                {formattedTotalXp}
              </span>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                +{gamification.earnedXp.toLocaleString()} {tr('yutuq', 'плюс', 'earned')}
              </span>
              <span className="text-[11px] font-mono text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-md">
                -{gamification.lostXp.toLocaleString()} {tr('jarima', 'штраф', 'penalty')}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-slate-400 text-xs">
              {gamification.nextRank ? (
                <>
                  <span>{tr('Keyingi unvon:', 'След. ранг:', 'Next:')}</span>
                  <span className="font-semibold text-white">
                    {gamification.nextRank.badgeIcon} {gamification.nextRank.titleUz}
                  </span>
                  <span className={`font-mono font-semibold ${isNegativeXp ? 'text-amber-400' : 'text-emerald-400'}`}>
                    ({(gamification.nextRank.minXp - gamification.totalXp).toLocaleString()} XP)
                  </span>
                </>
              ) : (
                <span className="text-emerald-400 font-semibold">{tr('Maksimal daraja!', 'Макс. ранг!', 'Max Rank!')}</span>
              )}
            </div>
          </div>

          <div className="w-full bg-slate-800/80 rounded-full h-2 overflow-hidden">
            {isNegativeXp ? (
              <div
                className="h-full rounded-full bg-rose-500 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(8, Math.round((Math.abs(gamification.totalXp) / 1000) * 100)))}%` }}
              />
            ) : (
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${gamification.totalXp === 0 ? 0 : Math.max(3, gamification.levelProgressPct)}%` }}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            {isNegativeXp ? (
              <span className="text-rose-400">
                {tr('0 XP ga tiklash uchun yana', 'Для выхода в 0 XP нужно ещё', 'To recover to 0 XP:')} <strong className="font-mono">+{Math.abs(gamification.totalXp).toLocaleString()} XP</strong>
              </span>
            ) : (
              <span className="text-slate-400">
                {tr('Daraja progressi:', 'Прогресс уровня:', 'Level progress:')} <strong className="text-white font-mono">{gamification.levelProgressPct}%</strong>
                {gamification.challengeXp > 0 && (
                  <span className="ml-2 text-emerald-400 font-mono">
                    (+{gamification.challengeXp.toLocaleString()} XP Challenge)
                  </span>
                )}
              </span>
            )}

            {recentTenTrades.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400 text-[10px] uppercase tracking-wider font-medium">
                  {tr('Oxirgi 10 sdelka:', 'Последние 10:', 'Last 10:')}
                </span>
                <div className="flex items-center gap-1">
                  {recentTenTrades.map(({ trade, reward }) => (
                    <button
                      key={trade.id}
                      type="button"
                      onClick={() => onSelectTrade(trade)}
                      title={`${trade.instrument} (${trade.date}): ${reward.xp > 0 ? `+${reward.xp}` : reward.xp} XP`}
                      className={`w-5 h-5 rounded-md text-[10px] font-bold flex items-center justify-center transition hover:scale-110 cursor-pointer ${
                        reward.type === 'ONE_GOOD_TRADE'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : reward.type === 'GOOD_LOSS'
                          ? 'bg-cyan-500/15 text-cyan-400'
                          : 'bg-rose-500/15 text-rose-400'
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
      </div>

      {/* 1.5 DISCIPLINE CHALLENGE GOAL CARD (30 TA QOIDABUZARSIZ SDELKA MAQSADI) */}
      <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <span>
                  {gamification.challengeProgress
                    ? tr(
                        `Keyingi ${gamification.challengeProgress.targetTrades} ta Qoidasiz Sdelka Maqsadi`,
                        `Цель: ${gamification.challengeProgress.targetTrades} сделок без нарушений`,
                        `Next ${gamification.challengeProgress.targetTrades} Clean Trades Challenge`
                      )
                    : tr(
                        'Intizom Maqsadini Belgilang (masalan: Keyingi 30 ta Sdelka)',
                        'Установите цель дисциплины (например: 30 сделок)',
                        'Set a Clean Trading Challenge (e.g. 30 Trades)'
                      )}
                </span>
                {gamification.challengeProgress?.isCompleted && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 font-mono text-[10px] font-semibold">
                    ✓ BAJARILDI (+{gamification.challengeProgress.completionBonusXp} XP)
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {tr(
                  'Har bir qoidabuzarsiz sdelkada XP bonuslari bosqichma-bosqich oshib boradi (+10 → +20 → +30 → +40 XP + Yakuniy Bonus)',
                  'С каждой чистой сделкой бонусные XP растут шаг за шагом (+10 → +20 → +30 → +40 XP + Финальный бонус)',
                  'Earn progressive streak XP on every clean trade (+10 → +20 → +30 → +40 XP + Completion Bonus)'
                )}
              </p>
            </div>
          </div>

          {gamification.challengeProgress && onUpdateChallengeGoal && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDraftTargetTrades(gamification.challengeProgress!.targetTrades);
                  setIsEditingGoal((prev) => !prev);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 transition cursor-pointer"
              >
                {tr('Sozlash', 'Изменить', 'Edit')}
              </button>
              <button
                type="button"
                onClick={() => handleStartOrResetChallenge(gamification.challengeProgress!.targetTrades)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 flex items-center gap-1 transition cursor-pointer"
                title={tr('Bugungi sdelkadan 0 dan qayta boshlash', 'Начать заново с 0', 'Restart from 0')}
              >
                <RotateCcw className="w-3 h-3" />
                <span>{tr('Qayta', 'Сброс', 'Restart')}</span>
              </button>
            </div>
          )}
        </div>

        {/* Active Challenge Progress Display */}
        {gamification.challengeProgress && !isEditingGoal ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-white">
                  {gamification.challengeProgress.currentCleanCount} / {gamification.challengeProgress.targetTrades}
                </span>
                <span className="text-slate-400">
                  {tr('ta ketma-ket toza sdelka', 'чистых сделок подряд', 'consecutive clean trades')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 font-semibold">
                  +{gamification.challengeProgress.challengeXpEarned} XP {tr('yig‘ildi', 'набрано', 'earned')}
                </span>
                {!gamification.challengeProgress.isCompleted && (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
                    {tr('Keyingi sdelka:', 'Следующая:', 'Next clean:')} <strong className="text-emerald-400">+{100 + gamification.challengeProgress.nextTradeBonusXp + gamification.challengeProgress.milestoneStepBonus} XP</strong>
                  </span>
                )}
              </div>
            </div>

            {/* Clean Progress Bar + Milestone Markers */}
            <div className="space-y-1.5">
              <div className="w-full h-2.5 rounded-full bg-slate-800/80 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${Math.max(gamification.challengeProgress.currentCleanCount > 0 ? 4 : 0, gamification.challengeProgress.progressPct)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>0%</span>
                {[5, 10, 20].filter((m) => m < gamification.challengeProgress!.targetTrades).map((m) => (
                  <span
                    key={m}
                    className={gamification.challengeProgress!.currentCleanCount >= m ? 'text-emerald-400 font-semibold' : ''}
                  >
                    {m} {gamification.challengeProgress!.currentCleanCount >= m ? '✓' : `(+${m * 5} XP)`}
                  </span>
                ))}
                <span className={gamification.challengeProgress.isCompleted ? 'text-emerald-400 font-semibold' : ''}>
                  {gamification.challengeProgress.targetTrades} 🏆 (+{gamification.challengeProgress.completionBonusXp} XP)
                </span>
              </div>
            </div>

            {gamification.challengeProgress.breachesSinceStart > 0 && (
              <div className="text-[11px] text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-lg flex items-center justify-between">
                <span>
                  {tr(
                    `Maqsad davomida ${gamification.challengeProgress.breachesSinceStart} marta qoida buzilgani uchun seriya qaytadan hisoblandi. Endi uzluksiz davom eting!`,
                    `За время цели было ${gamification.challengeProgress.breachesSinceStart} нарушений, серия сброшена. Продолжайте чисто!`,
                    `${gamification.challengeProgress.breachesSinceStart} rule breach(es) reset your streak during this challenge. Keep going clean!`
                  )}
                </span>
              </div>
            )}
          </div>
        ) : (
          /* Goal Setup / Editor Form */
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 mr-1">{tr('Maqsad soni:', 'Цель сделок:', 'Target trades:')}</span>
              {[10, 20, 30, 50, 100].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setDraftTargetTrades(num)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold border transition cursor-pointer ${
                    draftTargetTrades === num
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {num} {num === 30 ? '⭐' : ''}
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={500}
                value={draftTargetTrades}
                onChange={(e) => setDraftTargetTrades(Math.max(1, Number(e.target.value) || 30))}
                className="w-20 bg-[#070b14] border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-mono text-white text-center"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-slate-400">
                {tr(
                  `Yakuniy mukofot: +${draftTargetTrades >= 30 ? Math.round((draftTargetTrades / 30) * 500) : Math.round(draftTargetTrades * 12)} XP + har bir sdelka uchun o‘sib boruvchi bonus XP`,
                  `Финальная награда: +${draftTargetTrades >= 30 ? Math.round((draftTargetTrades / 30) * 500) : Math.round(draftTargetTrades * 12)} XP + прогрессивный бонус за каждую сделку`,
                  `Completion reward: +${draftTargetTrades >= 30 ? Math.round((draftTargetTrades / 30) * 500) : Math.round(draftTargetTrades * 12)} XP + progressive per-trade streak XP`
                )}
              </span>

              <div className="flex items-center gap-2">
                {gamification.streakNoBreach > 0 && (
                  <button
                    type="button"
                    onClick={() => handleStartOrResetChallenge(draftTargetTrades, true)}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-emerald-400 transition cursor-pointer"
                  >
                    {tr(`Joriy seriyadan (${gamification.streakNoBreach}/${draftTargetTrades})`, `С текущей серии (${gamification.streakNoBreach})`, `Include current streak (${gamification.streakNoBreach})`)}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleStartOrResetChallenge(draftTargetTrades, false)}
                  className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition cursor-pointer"
                >
                  {tr(`Keyingi ${draftTargetTrades} ta Sdelkadan Boshlash`, `Начать на ${draftTargetTrades} сделок`, `Start ${draftTargetTrades}-Trade Goal`)}
                </button>
                {isEditingGoal && (
                  <button
                    type="button"
                    onClick={() => setIsEditingGoal(false)}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400 cursor-pointer"
                  >
                    {tr('Bekor', 'Отмена', 'Cancel')}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. SKYMETRICS 4-COLUMN KPI METRIC ROW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* KPI 1: Discipline Score */}
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">{tr('Intizom Foizi', 'Дисциплина', 'Discipline')}</span>
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400">
              {gamification.perfectTradesCount + gamification.goodLossCount}/{trades.length}
            </span>
          </div>
          <div className="my-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-white font-mono">{gamification.disciplineScore}%</span>
            <span className="text-[11px] text-slate-400">{tr('qoidali', 'по плану', 'compliant')}</span>
          </div>
          <span className="text-[11px] text-slate-400">
            {gamification.disciplineScore >= 80
              ? tr('Yaxshi professional intizom', 'Отличная про-дисциплина', 'Strong pro discipline')
              : tr('Rejaga bo‘ysunishni oshiring', 'Повышайте соблюдение плана', 'Improve rule adherence')}
          </span>
        </div>

        {/* KPI 2: Current Streak */}
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">{tr('Joriy Seriya', 'Текущая серия', 'Current Streak')}</span>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-400">
              NO-BREACH
            </span>
          </div>
          <div className="my-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-white font-mono">{gamification.streakNoBreach}</span>
            <span className="text-[11px] text-slate-400">{tr('sdelka', 'сделок', 'trades')}</span>
          </div>
          <span className="text-[11px] text-slate-400">
            {tr('Ketma-ket qoidali sdelkalar', 'Подряд строго по плану', 'Consecutive clean trades')}
          </span>
        </div>

        {/* KPI 3: Best Streak */}
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">{tr('Rekord Seriya', 'Рекордная серия', 'Best Streak')}</span>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-400">
              {tr('REKORD', 'РЕКОРД', 'PEAK')}
            </span>
          </div>
          <div className="my-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-white font-mono">{gamification.bestStreakNoBreach}</span>
            <span className="text-[11px] text-slate-400">{tr('sdelka', 'сделок', 'trades')}</span>
          </div>
          <span className="text-[11px] text-slate-400">
            {tr('Tarixdagi eng uzun seriya', 'Лучшая серия в истории', 'All-time clean record')}
          </span>
        </div>

        {/* KPI 4: Rule Breaches */}
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">{tr('Qoida Buzilishi', 'Нарушения', 'Rule Breaches')}</span>
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-400">
              -{gamification.lostXp.toLocaleString()} XP
            </span>
          </div>
          <div className="my-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-white font-mono">{gamification.breachCount}</span>
            <span className="text-[11px] text-slate-400">{tr('ta xato', 'ошибок', 'breaches')}</span>
          </div>
          <span className="text-[11px] text-slate-400">
            {tr('Intizomli SL:', 'Хороших SL:', 'Good Losses:')} <strong className="text-emerald-400 font-mono">{gamification.goodLossCount}</strong>
          </span>
        </div>
      </div>

      {/* 3. XP YIG'ISH VA INTIZOM QOIDALARI */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">
              {tr('XP Ballari va Baholash Tizimi', 'Баллы XP и правила оценки', 'XP Scoring Rules')}
            </h3>
            <p className="text-xs text-slate-400">
              {tr('Har bir sdelka natijasi emas, qoidalar ijrosiga qarab baholanadi', 'Оценка по качеству исполнения правил, а не по деньгам', 'Trades are graded strictly by playbook compliance')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: One Good Trade */}
          <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                  <Trophy className="w-4 h-4" />
                </div>
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 font-mono font-semibold text-xs">
                  +100 XP
                </span>
              </div>
              <h4 className="text-sm font-semibold text-white">One Good Trade</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                {tr(
                  '100% barcha checklist qoidalariga amal qilingan va foyda bilan yopilgan mukammal sdelka.',
                  'Сделка, закрытая в плюс при 100% соблюдении всех правил чек-листа.',
                  'Winning trade executed with 100% checklist compliance.'
                )}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">{gamification.perfectTradesCount} {tr('ta sdelka', 'сд.', 'trades')}</span>
              <span className="text-emerald-400 font-semibold">+{gamification.perfectTradesCount * 100} XP</span>
            </div>
          </div>

          {/* Card 2: Good Loss */}
          <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/15 flex items-center justify-center text-cyan-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span className="px-2.5 py-0.5 rounded-md bg-cyan-500/15 text-cyan-400 font-mono font-semibold text-xs">
                  +50 XP
                </span>
              </div>
              <h4 className="text-sm font-semibold text-white">Good Loss ({tr('Intizomli Zarar', 'Дисциплинированный SL', 'Clean SL')})</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                {tr(
                  'Stop Loss urildi, lekin sweep, POI va risk qoidalari 100% saqlandi. SL orqaga surilmadi.',
                  'Сработал Stop Loss, но sweep, POI и риск соблюдены на 100% без сдвига SL.',
                  'Stopped out while following sweep, POI and fixed risk with zero SL widening.'
                )}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">{gamification.goodLossCount} {tr('ta sdelka', 'сд.', 'trades')}</span>
              <span className="text-cyan-400 font-semibold">+{gamification.goodLossCount * 50} XP</span>
            </div>
          </div>

          {/* Card 3: Rule Breach */}
          <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-xl bg-rose-500/15 flex items-center justify-center text-rose-400">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <span className="px-2.5 py-0.5 rounded-md bg-rose-500/15 text-rose-400 font-mono font-semibold text-xs">
                  -200 XP
                </span>
              </div>
              <h4 className="text-sm font-semibold text-white">Rule Breach ({tr('Qoida Buzilishi', 'Нарушение правил', 'Breach')})</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                {tr(
                  'FOMO, likvidliksiz kirish, Stop Loss surish yoki ruxsat etilgan risk limitini oshirib yuborish.',
                  'FOMO, вход без ликвидности, сдвиг Stop Loss или превышение допустимого риска.',
                  'FOMO entry, no liquidity sweep, widening Stop Loss, or oversizing risk.'
                )}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">{gamification.breachCount} {tr('ta xato', 'ошиб.', 'breaches')}</span>
              <span className="text-rose-400 font-semibold">-{gamification.lostXp.toLocaleString()} XP</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. IDEAL TRADE'NING 5 OLTIN QOIDASI */}
      <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Compass className="w-4 h-4 text-emerald-400" />
            <span>{tr('Ideal Sdelkaning 5 Oltin Qoidasi', '5 золотых правил идеальной сделки', '5 Golden Rules of One Good Trade')}</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {tr('Kirishdan oldin ushbu 5 ta shart bajarilganiga ishonch hosil qiling', 'Убедитесь, что все 5 условий выполнены перед входом', 'Verify all 5 execution conditions before opening a position')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { num: '01', color: 'text-emerald-400 bg-emerald-500/15', title: tr('Likvidlik Sweep', 'Сбор ликвидности', 'Liquidity Sweep'), desc: tr('Asia, London yoki NY High/Low likvidligi olingan bo‘lishi shart.', 'Должна быть снята ликвидность Asia, London или NY.', 'Session High/Low liquidity must be swept first.') },
            { num: '02', color: 'text-cyan-400 bg-cyan-500/15', title: 'HTF POI Zona', desc: tr('Katta taymfreymda aniq FVG yoki Order Block zonasi.', 'Чёткая зона FVG или Order Block на старшем TF.', 'Clear higher-timeframe FVG or Order Block POI.') },
            { num: '03', color: 'text-purple-400 bg-purple-500/15', title: 'LTF Tasdiq (MSS)', desc: tr('M1 / M5 da struktura sinishi yoki iFVG tasdig‘i.', 'Слом структуры (MSS) или iFVG на M1 / M5.', 'Wait for M1/M5 MSS or iFVG displacement.') },
            { num: '04', color: 'text-amber-400 bg-amber-500/15', title: tr('Aniq Target (DOL)', 'Чёткая цель (DOL)', 'Clear Target (DOL)'), desc: tr('Take Profit qarama-qarshi likvidlik zonasi (PDH/PDL)ga qo‘yiladi.', 'Take Profit ставится на противоположную ликвидность.', 'Target opposing liquidity pool cleanly.') },
            { num: '05', color: 'text-rose-400 bg-rose-500/15', title: tr('Qat’iy Risk', 'Строгий риск', 'Strict Risk'), desc: tr('Stop Loss aslo surilmaydi, kunlik limit va risk qat’iy saqlanadi.', 'Stop Loss не двигается, риск строго в рамках плана.', 'Never widen Stop Loss; honor daily shield limits.') },
          ].map((rule) => (
            <div key={rule.num} className="bg-[#070b14] border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between space-y-2">
              <div className="space-y-1.5">
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md inline-block ${rule.color}`}>
                  #{rule.num}
                </span>
                <h4 className="text-xs font-semibold text-white">{rule.title}</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">{rule.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. XATOLAR DIAGNOSTIKASI & TREDER UNVONLARI */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Dynamic Mistake Breakdown */}
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-white">
                {tr('Xatolar Diagnostikasi', 'Диагностика ошибок', 'Mistake Diagnostics')}
              </h3>
              <p className="text-xs text-slate-400">{tr('Qaysi xatolar sabab XP yo‘qotildi', 'Причины потери XP баллов', 'XP lost per mistake category')}</p>
            </div>
            <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-400 font-semibold">
              -{gamification.breachCount * 200} XP
            </span>
          </div>

          {gamification.mistakes.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <p className="text-sm font-semibold text-white">{tr('Qoida buzilishlari topilmadi', 'Нарушений не найдено', 'Zero rule breaches')}</p>
              <p className="text-xs text-slate-400">
                {tr('Barcha sdelkalarda intizom saqlangan.', 'Дисциплина соблюдена во всех сделках.', 'Clean discipline across all trades.')}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {gamification.mistakes.map((m, idx) => (
                <div key={idx} className="bg-[#070b14] border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                      {m.category}
                    </span>
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="text-slate-400">{m.count}x</span>
                      <span className="font-semibold text-rose-400 bg-rose-500/15 px-2 py-0.5 rounded-md">
                        -{m.lostXp} XP
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    <strong className="text-emerald-400">{tr('Yechim:', 'Решение:', 'Fix:')} </strong>
                    {m.tipUz}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Trader Rank Roadmap */}
        <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-white">
                {tr('Treder Unvonlari Yo‘l Xaritasi', 'Карта рангов трейдера', 'Trader Rank Roadmap')}
              </h3>
              <p className="text-xs text-slate-400">{tr('XP yig‘ib yangi bosqichlarni oching', 'Открывайте новые уровни за XP', 'Unlock higher tiers with clean XP')}</p>
            </div>
            <span className={`text-xs font-mono font-semibold ${isNegativeXp ? 'text-rose-400' : 'text-emerald-400'}`}>
              {formattedTotalXp}
            </span>
          </div>

          <div className="space-y-2.5">
            {TRADER_RANKS.map((rank) => {
              const isCurrent = rank.level === gamification.currentRank.level;
              const isUnlocked = gamification.totalXp >= rank.minXp;
              const neededXp = rank.minXp - gamification.totalXp;

              return (
                <div
                  key={rank.level}
                  className={`p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                    isCurrent
                      ? isNegativeXp
                        ? 'bg-rose-500/10 border-rose-500/40'
                        : 'bg-emerald-500/10 border-emerald-500/40'
                      : isUnlocked
                      ? 'bg-[#070b14] border-slate-800'
                      : 'bg-[#070b14] border-slate-800 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xl shrink-0">{rank.badgeIcon}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                          LVL {rank.level}
                        </span>
                        <h4 className="text-xs font-semibold text-white truncate">{rank.titleUz}</h4>
                        {isCurrent && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                            isNegativeXp ? 'bg-rose-500/15 text-rose-400' : 'bg-emerald-500/15 text-emerald-400'
                          }`}>
                            {isNegativeXp ? 'RECOVERY' : tr('FAOL', 'АКТИВ', 'ACTIVE')}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {rank.level === 1 && 'Stop Loss intizomi va xatolarni kamaytirish.'}
                        {rank.level === 2 && '10+ ketma-ket qoidali sdelka va barqaror ijro.'}
                        {rank.level === 3 && 'Aniq likvidlik sweep va POI zonalarni tanlash.'}
                        {rank.level === 4 && 'Institut darajasidagi sovuqqon intizom.'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono">
                    <span className="text-xs font-semibold text-white block">{rank.minXp} XP</span>
                    {isUnlocked ? (
                      <span className="text-[10px] text-emerald-400 flex items-center gap-1 justify-end mt-0.5">
                        <Unlock className="w-3 h-3" /> {tr('Ochiq', 'Открыт', 'Open')}
                      </span>
                    ) : (
                      <span className={`text-[10px] flex items-center gap-1 justify-end mt-0.5 ${
                        rank.level === 1 ? 'text-rose-400' : 'text-slate-400'
                      }`}>
                        <Lock className="w-3 h-3" /> {neededXp.toLocaleString()} XP
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 6. SDELKALAR INTIZOM AUDITI VA XP FEED */}
      <div className="bg-[#0b101b] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-white">
              {tr('Sdelkalar Intizom Auditi', 'Аудит дисциплины сделок', 'Trade Discipline Audit')}
            </h3>
            <p className="text-xs text-slate-400">
              {tr('Har bir sdelkaning qoidaga muvofiqligi va XP natijasi', 'Оценка соблюдения правил по каждой сделке', 'Playbook adherence score per trade')}
            </p>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setTradeFilter('ALL')}
              className={`px-3 py-1 rounded-xl text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                tradeFilter === 'ALL' ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tr('Barchasi', 'Все', 'All')} ({gamification.evaluatedTrades.length})
            </button>
            <button
              type="button"
              onClick={() => setTradeFilter('PERFECT')}
              className={`px-3 py-1 rounded-xl text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                tradeFilter === 'PERFECT' ? 'bg-emerald-500/15 text-emerald-400 font-semibold' : 'text-slate-400 hover:text-emerald-400'
              }`}
            >
              +100 XP ({gamification.perfectTradesCount})
            </button>
            <button
              type="button"
              onClick={() => setTradeFilter('GOOD_LOSS')}
              className={`px-3 py-1 rounded-xl text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                tradeFilter === 'GOOD_LOSS' ? 'bg-cyan-500/15 text-cyan-400 font-semibold' : 'text-slate-400 hover:text-cyan-400'
              }`}
            >
              +50 XP ({gamification.goodLossCount})
            </button>
            <button
              type="button"
              onClick={() => setTradeFilter('BREACH')}
              className={`px-3 py-1 rounded-xl text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                tradeFilter === 'BREACH' ? 'bg-rose-500/15 text-rose-400 font-semibold' : 'text-slate-400 hover:text-rose-400'
              }`}
            >
              -200 XP ({gamification.breachCount})
            </button>
          </div>
        </div>

        {filteredTrades.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            {tr('Ushbu filtr bo‘yicha sdelkalar topilmadi.', 'Сделки не найдены.', 'No trades match this filter.')}
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredTrades.map(({ trade, reward, challengeBonusXp, challengeStep }) => (
              <div
                key={trade.id}
                onClick={() => onSelectTrade(trade)}
                className="py-3 px-2 rounded-xl hover:bg-slate-900/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 cursor-pointer transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    reward.type === 'ONE_GOOD_TRADE'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : reward.type === 'GOOD_LOSS'
                      ? 'bg-cyan-500/15 text-cyan-400'
                      : 'bg-rose-500/15 text-rose-400'
                  }`}>
                    {reward.type === 'ONE_GOOD_TRADE' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : reward.type === 'GOOD_LOSS' ? (
                      <ShieldCheck className="w-4 h-4" />
                    ) : (
                      <AlertTriangle className="w-4 h-4" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-white text-xs px-2 py-0.5 bg-slate-900 border border-slate-800 rounded-md">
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
                      {trade.notes || trade.entry_reason || trade.mental_state || tr('Izohsiz sdelka', 'Без комментария', 'No note')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between w-full md:w-auto md:justify-end gap-3 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full ${
                      reward.type === 'ONE_GOOD_TRADE'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : reward.type === 'GOOD_LOSS'
                        ? 'bg-cyan-500/15 text-cyan-400'
                        : 'bg-rose-500/15 text-rose-400'
                    }`}>
                      {reward.shortTag}
                    </span>
                    {challengeBonusXp && challengeBonusXp > 0 && (
                      <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                        +{challengeBonusXp} XP (#{challengeStep})
                      </span>
                    )}
                  </div>

                  <span className="text-xs font-mono text-slate-400 hidden sm:inline">
                    {trade.checklist_score}/{trade.checklist_total}
                  </span>

                  <div className="text-right min-w-[85px]">
                    <span className={`text-sm font-mono font-bold ${trade.net_pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {trade.net_pnl > 0 ? '+' : trade.net_pnl < 0 ? '-' : ''}${Math.abs(trade.net_pnl).toFixed(2)}
                    </span>
                  </div>

                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white transition-colors" />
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
