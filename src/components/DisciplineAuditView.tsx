import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ExternalLink,
  Flame,
  Zap,
  ArrowLeft,
  Calendar,
} from 'lucide-react';
import { DisciplineAuditSnapshot } from '../utils/disciplineAuditLink';
import { useLanguage } from '../contexts/LanguageContext';

interface DisciplineAuditViewProps {
  snapshot: DisciplineAuditSnapshot;
  onExitAudit: () => void;
}

export const DisciplineAuditView: React.FC<DisciplineAuditViewProps> = ({
  snapshot,
  onExitAudit,
}) => {
  const { tr } = useLanguage();
  const [filter, setFilter] = useState<'ALL' | 'COMPLIANT' | 'BREACH'>('ALL');

  const filtered = snapshot.trades.filter((t) => {
    if (filter === 'COMPLIANT') return t.rew !== 'RULE_BREACH';
    if (filter === 'BREACH') return t.rew === 'RULE_BREACH';
    return true;
  });

  const formattedTime = (() => {
    try {
      return new Date(snapshot.ts).toLocaleString();
    } catch {
      return snapshot.ts;
    }
  })();

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 py-8 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Verified Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#070d1b] border border-emerald-500/30 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                  ✓ {tr('Tasdiqlangan Intizom Auditi', 'Подтверждённый аудит дисциплины', 'Verified Discipline Audit')}
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  TradeRank Audit
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>{formattedTime}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onExitAudit}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white transition self-start sm:self-auto"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{tr('TradeRank Jurnaliga O‘tish', 'Перейти в TradeRank', 'Open TradeRank')}</span>
          </button>
        </div>

        {/* Trader & Summary Card */}
        <div className="bg-gradient-to-br from-[#070e1b] via-[#0d182b] to-[#071324] border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
            <div className="flex items-center gap-4">
              {snapshot.avatar ? (
                <img
                  src={snapshot.avatar}
                  alt={snapshot.trader}
                  className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-500/40"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-slate-900 border-2 border-emerald-500/40 flex items-center justify-center text-2xl">
                  {snapshot.icon}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-white">{snapshot.trader}</h1>
                  <span className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-bold">
                    ✓ Verified
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1 flex-wrap text-xs text-slate-400">
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono font-bold text-[11px]">
                    LEVEL {snapshot.level} • {snapshot.rank}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-200 font-medium">
                    {snapshot.account}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <div className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">
                {tr('Jami Sof XP', 'Итого чистых XP', 'Total Net XP')}
              </div>
              <div className={`text-2xl sm:text-3xl font-black font-mono ${snapshot.xp >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {snapshot.xp > 0 ? '+' : ''}{snapshot.xp.toLocaleString()} XP
              </div>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] text-slate-400 font-medium">
                {tr('Intizom Indeksi', 'Индекс дисциплины', 'Discipline Index')}
              </div>
              <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
                {snapshot.idx.toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {snapshot.comp}/{snapshot.tot} {tr('qoida bo‘yicha', 'по правилам', 'compliant')}
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                <span>{tr('Joriy Seriya', 'Текущая серия', 'Current Streak')}</span>
              </div>
              <div className="text-2xl font-black text-white font-mono mt-1">
                {snapshot.streak}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {tr('buzilmasdan ketma-ket', 'без нарушений подряд', 'clean trades in a row')}
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-cyan-400" />
                <span>{tr('Rekord Seriya', 'Рекордная серия', 'Best Streak')}</span>
              </div>
              <div className="text-2xl font-black text-cyan-400 font-mono mt-1">
                {snapshot.best}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {tr('eng uzun seriya', 'самая длинная серия', 'all-time record')}
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                <span>{tr('Qoida Buzilishi', 'Нарушения правил', 'Rule Breaches')}</span>
              </div>
              <div className="text-2xl font-black text-rose-400 font-mono mt-1">
                {snapshot.breach}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {tr('jami xatolar', 'всего нарушений', 'total breaches')}
              </div>
            </div>
          </div>
        </div>

        {/* Trade-by-Trade Verification Table */}
        <div className="bg-[#0b101d] border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="p-4 sm:p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white">
                {tr('Sdelkalar va Checklist Tekshiruvi', 'Проверка сделок и чек-листа', 'Trade-by-Trade Checklist Proof')}
              </h2>
              <p className="text-[11px] text-slate-400">
                {tr('Oxirgi sdelkalar bo‘yicha qoida bajarilishi va grafik isbotlari', 'Соблюдение правил и ссылки на графики по последним сделкам', 'Rule compliance and chart links for recent trades')}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'ALL', label: tr('Barchasi', 'Все', 'All') },
                  { id: 'COMPLIANT', label: tr('✓ Qoida bo‘yicha', '✓ По плану', '✓ Compliant') },
                  { id: 'BREACH', label: tr('✗ Buzilish', '✗ Нарушения', '✗ Breaches') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                    filter === tab.id
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">{tr('Sana', 'Дата', 'Date')}</th>
                  <th className="py-3 px-3">{tr('Para', 'Пара', 'Pair')}</th>
                  <th className="py-3 px-3">{tr('Yo‘nalish', 'Напр.', 'Side')}</th>
                  <th className="py-3 px-3">Checklist</th>
                  <th className="py-3 px-3">{tr('Qoida', 'Правила', 'Rules')}</th>
                  <th className="py-3 px-3">R:R</th>
                  <th className="py-3 px-3">{tr('Holat', 'Статус', 'Audit')}</th>
                  <th className="py-3 px-4 text-right">{tr('Grafik / Isbot', 'График', 'Proof')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      {tr('Sdelkalar topilmadi', 'Сделки не найдены', 'No trades found')}
                    </td>
                  </tr>
                ) : (
                  filtered.map((item, idx) => (
                    <tr key={`${item.d}-${item.t}-${idx}`} className="hover:bg-slate-900/50 transition">
                      <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">
                        {item.d} <span className="text-slate-500">{item.t}</span>
                      </td>
                      <td className="py-3 px-3 font-bold text-white whitespace-nowrap">{item.i}</td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.dir === 'L'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {item.dir === 'L' ? 'LONG' : 'SHORT'}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-200 whitespace-nowrap">
                        {item.cs}/{item.ct}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {item.fr ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{tr('HA', 'ДА', 'YES')}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-400 font-bold">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{tr('YO‘Q', 'НЕТ', 'NO')}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-300 whitespace-nowrap">
                        {item.rr > 0 ? `+${item.rr.toFixed(1)}R` : `${item.rr.toFixed(1)}R`}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {item.rew === 'ONE_GOOD_TRADE' ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                            ✓ ONE GOOD TRADE
                          </span>
                        ) : item.rew === 'GOOD_LOSS' ? (
                          <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold">
                            🛡️ GOOD LOSS
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
                            ✗ RULE BREACH
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {item.url ? (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 font-bold text-[11px]"
                          >
                            <span>{tr('Grafik', 'График', 'Chart')}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
