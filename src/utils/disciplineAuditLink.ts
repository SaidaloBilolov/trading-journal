import { Trade } from '../types/journal';
import { calculateDisciplineGamification } from './disciplineGamification';

export interface AuditTradeEntry {
  d: string; // date
  t: string; // time
  i: string; // instrument
  dir: 'L' | 'S';
  cs: number; // checklist_score
  ct: number; // checklist_total
  fr: boolean; // followed_rules
  rr: number; // rr_ratio
  res: 'W' | 'L' | 'B';
  url?: string; // chart_url or before_photo
  rew: 'ONE_GOOD_TRADE' | 'GOOD_LOSS' | 'RULE_BREACH';
}

export interface DisciplineAuditSnapshot {
  v: 1;
  ts: string;
  trader: string;
  avatar?: string;
  account: string;
  level: number;
  rank: string;
  icon: string;
  xp: number;
  idx: number;
  comp: number;
  tot: number;
  streak: number;
  best: number;
  breach: number;
  trades: AuditTradeEntry[];
}

export const buildDisciplineAuditSnapshot = (
  trades: Trade[],
  accountName: string,
  traderName: string,
  traderAvatar?: string
): DisciplineAuditSnapshot => {
  const g = calculateDisciplineGamification(trades);
  const safeAvatar = traderAvatar && traderAvatar.startsWith('http') ? traderAvatar : undefined;

  const compactTrades: AuditTradeEntry[] = g.evaluatedTrades.slice(0, 25).map(({ trade, reward }) => ({
    d: trade.date,
    t: trade.time || '',
    i: trade.instrument,
    dir: trade.direction === 'Long' ? 'L' : 'S',
    cs: trade.checklist_score,
    ct: trade.checklist_total || 5,
    fr: trade.followed_rules !== undefined ? Boolean(trade.followed_rules) : Boolean(trade.session_sweep),
    rr: Number(trade.rr_ratio) || 0,
    res: trade.net_pnl > 0 ? 'W' : trade.net_pnl < 0 ? 'L' : 'B',
    url: trade.chart_url || trade.before_photo || undefined,
    rew: reward.type,
  }));

  return {
    v: 1,
    ts: new Date().toISOString(),
    trader: traderName || 'Trader',
    avatar: safeAvatar,
    account: accountName || 'Trading Account',
    level: g.currentRank.level,
    rank: g.currentRank.titleUz,
    icon: g.currentRank.badgeIcon,
    xp: g.totalXp,
    idx: Number(g.disciplineScore.toFixed(1)),
    comp: g.perfectTradesCount + g.goodLossCount,
    tot: trades.length,
    streak: g.streakNoBreach,
    best: g.bestStreakNoBreach,
    breach: g.breachCount,
    trades: compactTrades,
  };
};

export const encodeAuditUrl = (snapshot: DisciplineAuditSnapshot): string => {
  const json = JSON.stringify(snapshot);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64url = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  return `${baseUrl}?audit=${base64url}`;
};

export const decodeAuditFromUrl = (search?: string): DisciplineAuditSnapshot | null => {
  try {
    const params = new URLSearchParams(search ?? window.location.search);
    const raw = params.get('audit');
    if (!raw) return null;
    const base64 = raw.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as DisciplineAuditSnapshot;
    if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.trades)) return null;
    return parsed;
  } catch {
    return null;
  }
};
