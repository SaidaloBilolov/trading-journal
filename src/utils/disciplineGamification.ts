import { Trade, DisciplineChallengeGoal } from '../types/journal';

export type DisciplineRewardType = 'ONE_GOOD_TRADE' | 'GOOD_LOSS' | 'RULE_BREACH';

export interface TradeReward {
  type: DisciplineRewardType;
  xp: number;
  badge: string;
  labelUz: string;
  shortTag: string;
  description: string;
  isCompliant: boolean;
}

export interface TraderRank {
  level: number;
  titleUz: string;
  badgeIcon: string;
  minXp: number;
  nextLevelXp: number;
  color: string;
}

export const TRADER_RANKS: TraderRank[] = [
  { level: 1, titleUz: 'Disciplined Rookie', badgeIcon: '🥉', minXp: 0, nextLevelXp: 500, color: 'amber' },
  { level: 2, titleUz: 'Consistency Trader', badgeIcon: '🥈', minXp: 500, nextLevelXp: 1500, color: 'cyan' },
  { level: 3, titleUz: 'ICT Playbook Master', badgeIcon: '🥇', minXp: 1500, nextLevelXp: 3500, color: 'emerald' },
  { level: 4, titleUz: 'Elite Disciplined Trader', badgeIcon: '💎', minXp: 3500, nextLevelXp: 7000, color: 'purple' },
];

export interface ChallengeProgressStats {
  isActive: boolean;
  targetTrades: number;
  currentCleanCount: number;
  totalTradesSinceStart: number;
  breachesSinceStart: number;
  progressPct: number;
  isCompleted: boolean;
  challengeXpEarned: number;
  nextTradeBonusXp: number;
  completionBonusXp: number;
  milestoneStepBonus: number;
  tradeResults: Array<{ tradeId: string; isCompliant: boolean; bonusXp: number; stepNumber: number }>;
}

const getStepStreakBonusXp = (stepNumber: number): number => {
  if (stepNumber <= 0) return 0;
  if (stepNumber <= 5) return 10;
  if (stepNumber <= 10) return 20;
  if (stepNumber <= 20) return 30;
  return 40;
};

export const calculateChallengeProgress = (
  trades: Trade[],
  challenge?: DisciplineChallengeGoal
): ChallengeProgressStats | null => {
  if (!challenge || challenge.target_trades <= 0) return null;

  const targetTrades = Math.max(1, Math.round(challenge.target_trades));
  const baselineSet = new Set(challenge.baseline_trade_ids || []);
  const completionBonusXp = targetTrades >= 30 ? Math.round((targetTrades / 30) * 500) : Math.round(targetTrades * 12);

  const sorted = [...trades].sort((a, b) => {
    const da = `${a.date} ${a.time || '00:00'} ${a.created_at || ''}`;
    const db = `${b.date} ${b.time || '00:00'} ${b.created_at || ''}`;
    return da.localeCompare(db);
  });

  const challengeTrades = sorted.filter((t) => {
    if (baselineSet.has(t.id)) return false;
    if (challenge.account_id && t.account_id && t.account_id !== challenge.account_id) return false;
    return true;
  });

  let cleanStreak = 0;
  let breachesSinceStart = 0;
  let challengeXpEarned = 0;
  let completedAwarded = false;
  const tradeResults: ChallengeProgressStats['tradeResults'] = [];

  for (const t of challengeTrades) {
    const reward = evaluateTradeReward(t);
    if (reward.isCompliant) {
      cleanStreak++;
      const stepBonus = getStepStreakBonusXp(cleanStreak);
      let milestoneBonus = 0;
      if (cleanStreak === 5 || cleanStreak === 10 || cleanStreak === 20) {
        milestoneBonus = cleanStreak * 5; // +25, +50, +100 milestone boost
      }
      let compBonus = 0;
      if (!completedAwarded && cleanStreak >= targetTrades) {
        compBonus = completionBonusXp;
        completedAwarded = true;
      }
      const totalTradeChallengeBonus = stepBonus + milestoneBonus + compBonus;
      challengeXpEarned += totalTradeChallengeBonus;
      tradeResults.push({
        tradeId: t.id,
        isCompliant: true,
        bonusXp: totalTradeChallengeBonus,
        stepNumber: cleanStreak,
      });
    } else {
      breachesSinceStart++;
      cleanStreak = 0;
      tradeResults.push({
        tradeId: t.id,
        isCompliant: false,
        bonusXp: 0,
        stepNumber: 0,
      });
    }
  }

  const clampedCount = Math.min(targetTrades, cleanStreak);
  const nextStep = cleanStreak + 1;
  const nextTradeBonusXp = getStepStreakBonusXp(nextStep);
  const milestoneStepBonus =
    nextStep === 5 || nextStep === 10 || nextStep === 20
      ? nextStep * 5
      : nextStep === targetTrades
      ? completionBonusXp
      : 0;

  return {
    isActive: true,
    targetTrades,
    currentCleanCount: clampedCount,
    totalTradesSinceStart: challengeTrades.length,
    breachesSinceStart,
    progressPct: Math.min(100, Math.round((clampedCount / targetTrades) * 100)),
    isCompleted: cleanStreak >= targetTrades,
    challengeXpEarned,
    nextTradeBonusXp,
    completionBonusXp,
    milestoneStepBonus,
    tradeResults,
  };
};

/**
 * Har bir alohida sdelkani intizom va qoidalar asosida baholaydi
 */
export const evaluateTradeReward = (trade: Trade): TradeReward => {
  // Qoidalar buzilgan bo'lsa (followed_rules = false yoki RULE_VIOLATION) to'g'ridan-to'g'ri -200 XP jarima
  const hasBreachFlag =
    trade.followed_rules === false ||
    trade.discipline === 'RULE_VIOLATION';

  const hasFullChecklist =
    trade.checklist_total > 0
      ? trade.checklist_score >= trade.checklist_total
      : trade.checklist_score >= 5;

  const isCompliant =
    !hasBreachFlag &&
    (trade.discipline === 'A_PLUS' || hasFullChecklist || trade.session_sweep === true);

  if (isCompliant) {
    if (trade.net_pnl < 0) {
      // Intizomli Zarar (Good Loss)
      return {
        type: 'GOOD_LOSS',
        xp: 50,
        badge: '🛡️ Good Loss (+50 XP)',
        shortTag: '+50 XP (Good Loss)',
        labelUz: 'Intizomli Zarar (Good Loss)',
        description: 'Barcha qoidalar 100% bajarildi, risk qat’iy nazoratda! Bu professional treyderning to‘g‘ri zarari.',
        isCompliant: true,
      };
    }
    // One Good Trade (100% Perfect Execution)
    return {
      type: 'ONE_GOOD_TRADE',
      xp: 100,
      badge: '🏆 One Good Trade (+100 XP)',
      shortTag: '+100 XP (100% Qoidali)',
      labelUz: '100% Perfect Execution',
      description: 'Mukammal ijro! 100% checklist va strategiya qoidalari bekamu-ko‘st bajarildi.',
      isCompliant: true,
    };
  }

  // Qoida buzilgan sdelka (Rule Breach)
  return {
    type: 'RULE_BREACH',
    xp: -200,
    badge: '⚠️ Rule Breach (-200 XP)',
    shortTag: '-200 XP (Qoida Buzildi)',
    labelUz: 'Qoida Buzilishi (Rule Breach)',
    description: 'Qoidalar yoki checklist to‘liq bajarilmadi. Diqqatni pulga emas, intizomga qarating!',
    isCompliant: false,
  };
};

export interface MistakeStat {
  category: string;
  count: number;
  lostXp: number;
  tipUz: string;
}

export interface DisciplineGamificationStats {
  totalXp: number;
  earnedXp: number;
  lostXp: number;
  challengeXp: number;
  challengeProgress: ChallengeProgressStats | null;
  disciplineScore: number; // 0 - 100%
  streakNoBreach: number;
  bestStreakNoBreach: number;
  perfectTradesCount: number;
  goodLossCount: number;
  breachCount: number;
  currentRank: TraderRank;
  nextRank: TraderRank | null;
  levelProgressPct: number;
  mistakes: MistakeStat[];
  evaluatedTrades: { trade: Trade; reward: TradeReward; challengeBonusXp?: number; challengeStep?: number }[];
}

/**
 * Barcha sdelkalar bo'yicha umumiy Intizom Gamifikatsiyasini hisoblaydi
 */
export const calculateDisciplineGamification = (
  trades: Trade[],
  challengeGoal?: DisciplineChallengeGoal
): DisciplineGamificationStats => {
  const challengeProgress = calculateChallengeProgress(trades || [], challengeGoal);
  const challengeBonusMap = new Map(
    (challengeProgress?.tradeResults || []).map((r) => [r.tradeId, r])
  );

  if (!trades || trades.length === 0) {
    return {
      totalXp: 0,
      earnedXp: 0,
      lostXp: 0,
      challengeXp: 0,
      challengeProgress,
      disciplineScore: 100,
      streakNoBreach: 0,
      bestStreakNoBreach: 0,
      perfectTradesCount: 0,
      goodLossCount: 0,
      breachCount: 0,
      currentRank: TRADER_RANKS[0],
      nextRank: TRADER_RANKS[1],
      levelProgressPct: 0,
      mistakes: [],
      evaluatedTrades: [],
    };
  }

  let totalXp = 0;
  let earnedXp = 0;
  let lostXp = 0;
  let compliantCount = 0;
  let perfectTradesCount = 0;
  let goodLossCount = 0;
  let breachCount = 0;

  // Xronologik tartibda hisoblash (sana, vaqt va yaratilgan vaqti bo'yicha)
  const sorted = [...trades].sort((a, b) => {
    const da = `${a.date} ${a.time || '00:00'} ${a.created_at || ''}`;
    const db = `${b.date} ${b.time || '00:00'} ${b.created_at || ''}`;
    return da.localeCompare(db);
  });

  const mistakeCountMap = new Map<string, number>();

  // Best streak tracking
  let bestStreakNoBreach = 0;
  let currentRunningStreak = 0;

  const evaluatedTrades: { trade: Trade; reward: TradeReward; challengeBonusXp?: number; challengeStep?: number }[] = [];

  sorted.forEach((trade) => {
    const reward = evaluateTradeReward(trade);
    const chRes = challengeBonusMap.get(trade.id);
    const chBonus = chRes?.bonusXp || 0;
    const tradeTotalXp = reward.xp + chBonus;

    totalXp += tradeTotalXp;
    if (tradeTotalXp >= 0) {
      earnedXp += tradeTotalXp;
    } else {
      lostXp += Math.abs(tradeTotalXp);
    }
    evaluatedTrades.push({
      trade,
      reward,
      challengeBonusXp: chBonus > 0 ? chBonus : undefined,
      challengeStep: chRes && chRes.stepNumber > 0 ? chRes.stepNumber : undefined,
    });

    if (reward.isCompliant) {
      compliantCount++;
      currentRunningStreak++;
      if (currentRunningStreak > bestStreakNoBreach) {
        bestStreakNoBreach = currentRunningStreak;
      }
      if (reward.type === 'ONE_GOOD_TRADE') {
        perfectTradesCount++;
      } else {
        goodLossCount++;
      }
    } else {
      breachCount++;
      currentRunningStreak = 0;

      // Xato sababini aniqlash
      let errorName = trade.mistake_category || '';
      if (!errorName || errorName.includes('Нет ошибки')) {
        if (trade.mental_state && trade.mental_state !== 'Xotirjam' && trade.mental_state !== 'NO') {
          errorName = trade.mental_state;
        } else if (trade.followed_rules === false) {
          errorName = 'Qoidaga amal qilinmadi (Checklist to‘liq emas)';
        } else if (!trade.session_sweep && !trade.asia_sweep && !trade.london_sweep && !trade.ny_sweep) {
          errorName = 'Likvidlik sweep olinmasdan oldin kirilgan';
        } else {
          errorName = 'Shoshilish / Rejasiz kirish';
        }
      }
      mistakeCountMap.set(errorName, (mistakeCountMap.get(errorName) || 0) + 1);
    }
  });

  // Manfiy XP ham haqqoniy ko'rsatiladi (masalan: -200 XP, -400 XP)
  const disciplineScore = Number(((compliantCount / trades.length) * 100).toFixed(1));

  // Oxirgi sdelkalardan boshlab ketma-ket qoidali seriya (streak)
  let streakNoBreach = 0;
  for (let i = sorted.length - 1; i >= 0; i--) {
    const reward = evaluateTradeReward(sorted[i]);
    if (reward.isCompliant) {
      streakNoBreach++;
    } else {
      break;
    }
  }

  // Darajani aniqlash (Rank)
  let currentRank = TRADER_RANKS[0];
  let nextRank: TraderRank | null = TRADER_RANKS[1];

  for (let i = TRADER_RANKS.length - 1; i >= 0; i--) {
    if (totalXp >= TRADER_RANKS[i].minXp) {
      currentRank = TRADER_RANKS[i];
      nextRank = TRADER_RANKS[i + 1] || null;
      break;
    }
  }

  let levelProgressPct = 100;
  if (nextRank) {
    if (totalXp < 0) {
      levelProgressPct = 0;
    } else {
      const range = nextRank.minXp - currentRank.minXp;
      const currentInRange = totalXp - currentRank.minXp;
      levelProgressPct = Math.min(100, Math.max(0, Math.round((currentInRange / range) * 100)));
    }
  }

  // Xatolar statistikasi
  const mistakes: MistakeStat[] = Array.from(mistakeCountMap.entries())
    .map(([category, count]) => {
      let tipUz = 'Har bir sdelkaga kirishdan oldin checklist va POI tasdig‘ini kuting!';
      if (category.toLowerCase().includes('fomo') || category.toLowerCase().includes('shoshil')) {
        tipUz = 'Bozor hech qachon ketib qolmaydi. Eng kamida bitta aniq likvidlik sweep va MSS bo‘lishini kuting!';
      } else if (category.toLowerCase().includes('asab') || category.toLowerCase().includes('alam')) {
        tipUz = 'Ziyon ko‘rgandan so‘ng kamida 30 daqiqa terminalni yoping. O‘ch olish istagi hisobni sliv qiladi.';
      } else if (category.toLowerCase().includes('sweep') || category.toLowerCase().includes('likvid')) {
        tipUz = 'Likvidlik — bozorning yonilg‘isi. Osiyo yoki London likvidligi yechilmaguncha bozor yo‘nalish olmaydi.';
      } else if (category.toLowerCase().includes('stop') || category.toLowerCase().includes('sl')) {
        tipUz = 'Stop Loss — sizning himoyachingiz. Uni surish orqali zararni 5-10 barobar oshirib yuborasiz.';
      }

      return {
        category,
        count,
        lostXp: count * 200,
        tipUz,
      };
    })
    .sort((a, b) => b.count - a.count);

  return {
    totalXp,
    earnedXp,
    lostXp,
    challengeXp: challengeProgress?.challengeXpEarned || 0,
    challengeProgress,
    disciplineScore,
    streakNoBreach,
    bestStreakNoBreach,
    perfectTradesCount,
    goodLossCount,
    breachCount,
    currentRank,
    nextRank,
    levelProgressPct,
    mistakes,
    evaluatedTrades: evaluatedTrades.reverse(), // Eng oxirgilari tepada
  };
};
