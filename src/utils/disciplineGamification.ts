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
  // Qoidalarga to'liq amal qilinganmi?
  // 1. followed_rules false bo'lmasligi kerak
  // 2. checklist_score >= 5 yoki discipline 'A_PLUS' yoki session_sweep true bo'lishi lozim
  const isCompliant = (trade.followed_rules !== false) && 
                      (trade.discipline === 'A_PLUS' || trade.checklist_score >= 5 || trade.session_sweep === true);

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

export interface DisciplineGamificationStats {
  totalXp: number;
  disciplineScore: number; // 0 - 100%
  streakNoBreach: number;
  perfectTradesCount: number;
  goodLossCount: number;
  breachCount: number;
  currentRank: TraderRank;
  nextRank: TraderRank | null;
  levelProgressPct: number;
}

/**
 * Barcha sdelkalar bo'yicha umumiy Intizom Gamifikatsiyasini hisoblaydi
 */
export const calculateDisciplineGamification = (trades: Trade[]): DisciplineGamificationStats => {
  if (!trades || trades.length === 0) {
    return {
      totalXp: 0,
      disciplineScore: 100,
      streakNoBreach: 0,
      perfectTradesCount: 0,
      goodLossCount: 0,
      breachCount: 0,
      currentRank: TRADER_RANKS[0],
      nextRank: TRADER_RANKS[1],
      levelProgressPct: 0,
    };
  }

  let totalXp = 0;
  let compliantCount = 0;
  let perfectTradesCount = 0;
  let goodLossCount = 0;
  let breachCount = 0;

  // Xronologik tartibda hisoblash (sanalari bo'yicha)
  const sorted = [...trades].sort((a, b) => {
    const da = `${a.date} ${a.time || '00:00'}`;
    const db = `${b.date} ${b.time || '00:00'}`;
    return da.localeCompare(db);
  });

  sorted.forEach((trade) => {
    const reward = evaluateTradeReward(trade);
    totalXp += reward.xp;
    if (reward.isCompliant) {
      compliantCount++;
      if (reward.type === 'ONE_GOOD_TRADE') {
        perfectTradesCount++;
      } else {
        goodLossCount++;
      }
    } else {
      breachCount++;
    }
  });

  // XP 0 dan kam bo'lmaydi
  totalXp = Math.max(0, totalXp);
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
    const range = nextRank.minXp - currentRank.minXp;
    const currentInRange = totalXp - currentRank.minXp;
    levelProgressPct = Math.min(100, Math.max(0, Math.round((currentInRange / range) * 100)));
  }

  return {
    totalXp,
    disciplineScore,
    streakNoBreach,
    perfectTradesCount,
    goodLossCount,
    breachCount,
    currentRank,
    nextRank,
    levelProgressPct,
  };
};
