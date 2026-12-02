import { Trade } from '../types/journal';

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
  { level: 3, titleUz: 'ICT Playbook Master', badgeIcon: '🥇', minXp: 1500, nextLevelXp: 3000, color: 'emerald' },
  { level: 4, titleUz: 'Elite Disciplined Trader', badgeIcon: '💎', minXp: 3000, nextLevelXp: 5000, color: 'purple' },
];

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
  evaluatedTrades: { trade: Trade; reward: TradeReward }[];
}

/**
 * Barcha sdelkalar bo'yicha umumiy Intizom Gamifikatsiyasini hisoblaydi
 */
export const calculateDisciplineGamification = (trades: Trade[]): DisciplineGamificationStats => {
  if (!trades || trades.length === 0) {
    return {
      totalXp: 0,
      earnedXp: 0,
      lostXp: 0,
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

  const evaluatedTrades: { trade: Trade; reward: TradeReward }[] = [];

  sorted.forEach((trade) => {
    const reward = evaluateTradeReward(trade);
    totalXp += reward.xp;
    if (reward.xp >= 0) {
      earnedXp += reward.xp;
    } else {
      lostXp += Math.abs(reward.xp);
    }
    evaluatedTrades.push({ trade, reward });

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
