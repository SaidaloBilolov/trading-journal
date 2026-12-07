import React, { useState } from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  ShieldAlert, 
  Zap, 
  RotateCcw, 
  ArrowRight, 
  HelpCircle,
  Clock,
  Sparkles
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ChecklistItem, UserSettings, StrategyProfile } from '../types/journal';
import { useLanguage } from '../contexts/LanguageContext';

interface PreTradeChecklistProps {
  items: ChecklistItem[];
  settings: UserSettings;
  todayTradeCount: number;
  todayNetPnl: number;
  onOpenTradeWithChecklist: (score: number, total: number, sweepPassed: boolean) => void;
  strategies?: StrategyProfile[];
  activeStrategyId?: string;
  onSelectStrategy?: (strategyId: string) => void;
  onOpenStrategySettings?: () => void;
}

export const PreTradeChecklist: React.FC<PreTradeChecklistProps> = ({
  items,
  settings,
  todayTradeCount,
  todayNetPnl,
  onOpenTradeWithChecklist,
  strategies = [],
  activeStrategyId,
  onSelectStrategy,
  onOpenStrategySettings,
}) => {
  const { tr } = useLanguage();
  // Checkbox states stored by item id
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});

  const activeItems = items.filter((item) => item.enabled);
  const totalCount = activeItems.length;
  const strategyType = settings.strategy_type || 'ict';
  const strategyName = settings.strategy_name || (strategyType === 'classic' ? 'Classic Texnik Tahlil' : 'ICT Smart Money');

  // Calculate score
  const currentScore = activeItems.filter((item) => checkedMap[item.id]).length;

  // Check all mandatory rules dynamically (works for ICT, Classic, and Custom)
  const mandatoryItems = activeItems.filter((it) => it.is_mandatory);
  const isMandatoryPassed =
    mandatoryItems.length > 0
      ? mandatoryItems.every((it) => Boolean(checkedMap[it.id]))
      : true;
  const effectiveMinScore = Math.min(settings.min_checklist_score, Math.max(1, totalCount));

  // Rules: Green pass ONLY IF minimum score achieved AND all mandatory rules are checked
  const isGreenLight = totalCount > 0 && currentScore >= effectiveMinScore && isMandatoryPassed;

  // Shield checks
  const isTradeLimitReached = todayTradeCount >= settings.max_daily_trades;
  const isDailyLossBreached = todayNetPnl <= -settings.max_daily_loss;
  const isShieldLocked = isTradeLimitReached || isDailyLossBreached;

  const handleToggle = (id: string) => {
    setCheckedMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      
      // If newly became green light, trigger celebration
      const newScore = activeItems.filter((item) => next[item.id]).length;
      const mandatoryNow =
        mandatoryItems.length > 0 ? mandatoryItems.every((it) => Boolean(next[it.id])) : true;
      if (newScore >= effectiveMinScore && mandatoryNow && !isGreenLight) {
        try {
          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.7 },
            colors: ['#10b981', '#34d399', '#059669', '#6ee7b7'],
          });
        } catch {
          // Ignore
        }
      }

      return next;
    });
  };

  const handleReset = () => {
    const empty: Record<string, boolean> = {};
    activeItems.forEach((it) => {
      empty[it.id] = false;
    });
    setCheckedMap(empty);
  };

  const handleCreateTrade = () => {
    onOpenTradeWithChecklist(currentScore, totalCount, isMandatoryPassed);
  };

  return (
    <div className="space-y-6">
      
      {/* Kunlik Qalqon (Daily Shield) Alert if locked */}
      {isShieldLocked && (
        <div className="p-4 rounded-2xl bg-rose-950/80 border-2 border-rose-500 text-rose-200 shadow-2xl flex items-start gap-4 animate-bounce">
          <ShieldAlert className="w-8 h-8 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white tracking-wide">
              {tr('DIQQAT: KUNLIK QALQON ISHGA TUSHDI — SAVDONI TO‘XTATING!', 'ВНИМАНИЕ: СРАБОТАЛ ДНЕВНОЙ ЩИТ — ОСТАНОВИТЕ ТОРГОВЛЮ!', 'WARNING: DAILY SHIELD TRIGGERED — STOP TRADING!')}
            </h3>
            <p className="text-xs text-rose-300">
              {isTradeLimitReached && tr(`Bugungi maksimal sdelkalar limiti (${settings.max_daily_trades} ta) to‘ldi.`, `Достигнут дневной лимит сделок (${settings.max_daily_trades}).`, `Daily trade limit (${settings.max_daily_trades}) reached.`)}
              {isTradeLimitReached && isDailyLossBreached && ' '}
              {isDailyLossBreached && tr(`Kunlik zarar chegarasi (-$${settings.max_daily_loss}) buzildi.`, `Превышен дневной лимит убытка (-$${settings.max_daily_loss}).`, `Daily loss limit (-$${settings.max_daily_loss}) hit.`)}
              {' '}{tr('Bozor bilan urushmang, ertangi yangi sessiyani kuting!', 'Не боритесь с рынком, дождитесь следующей сессии!', 'Do not fight the market — wait for the next session!')}
            </p>
          </div>
        </div>
      )}

      {/* Main Checklist Container */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-2xl relative overflow-hidden backdrop-blur-xl">
        
        {/* Glow background accent */}
        <div 
          className={`absolute -top-32 -right-32 w-80 h-80 rounded-full blur-3xl pointer-events-none transition-all duration-700 ${
            isGreenLight ? 'bg-emerald-500/15' : 'bg-rose-500/10'
          }`}
        />

        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-slate-800 gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/20 uppercase tracking-wider flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" /> {strategyName}
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {tr('Min. ruxsat:', 'Мин. допуск:', 'Min pass:')} {effectiveMinScore}/{totalCount}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white mt-1.5 tracking-tight">
              {tr('Savdodan Oldingi Majburiy Tekshiruv', 'Обязательная проверка перед сделкой', 'Mandatory Pre-Trade Checklist')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              {tr('Tugmani bosishdan oldin har bir shartni xolisona belgilang. Shartlar to‘liq bajarilmagunicha bozorga kirmang!', 'Отметьте каждое правило честно перед входом. Не входите в рынок, пока условия не выполнены!', 'Check every rule honestly before entering. Stay out until all required setups align!')}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={handleReset}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 transition-colors"
              title={tr('Belgilangan shartlarni qayta tozalash', 'Сбросить отметки', 'Reset checks')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{tr('Tozalash', 'Сброс', 'Reset')}</span>
            </button>
            <div className="px-3.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-sm font-bold text-white shadow-inner">
              <span className={isGreenLight ? 'text-emerald-400' : 'text-amber-400'}>{currentScore}</span>
              <span className="text-slate-500"> / {totalCount} {tr('ball', 'балл.', 'pts')}</span>
            </div>
          </div>
        </div>

        {/* Multi-Strategy Switcher Bar */}
        {(strategies.length > 0 || onOpenStrategySettings) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-950/70 border border-slate-800/90">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                {tr('Strategiya:', 'Стратегия:', 'Strategy:')}
              </span>
              {strategies.map((strat) => {
                const isActive = strat.id === (activeStrategyId || strategies[0]?.id);
                return (
                  <button
                    key={strat.id}
                    type="button"
                    onClick={() => {
                      if (!isActive && onSelectStrategy) {
                        setCheckedMap({});
                        onSelectStrategy(strat.id);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-sm'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <span>{strat.type === 'ict' ? '⚡' : strat.type === 'classic' ? '📊' : '✨'}</span>
                    <span>{strat.name}</span>
                  </button>
                );
              })}
            </div>
            {onOpenStrategySettings && (
              <button
                type="button"
                onClick={onOpenStrategySettings}
                className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 transition cursor-pointer"
              >
                {tr('+ Strategiya Qo‘shish / Sozlash', '+ Добавить / Настроить', '+ Add / Edit Strategy')}
              </button>
            )}
          </div>
        )}

        {/* 1. KATTA HOLAT BANNERI (STATUS BANNER) */}
        <div className="my-6">
          {isGreenLight ? (
            <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-emerald-950/90 to-teal-950/80 border-2 border-emerald-500/80 shadow-2xl shadow-emerald-950/60 transition-all duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/30 animate-pulse">
                    <CheckCircle2 className="w-7 h-7 text-emerald-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-bold uppercase tracking-wider">
                        {tr('YASHIL RUXSAT', 'ЗЕЛЁНЫЙ СВЕТ', 'GREEN LIGHT')}
                      </span>
                      <span className="text-xs text-emerald-300 font-mono">{tr('Ball:', 'Баллы:', 'Score:')} {currentScore}/{totalCount} (A+ Setup)</span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white mt-1">
                      {tr('SAVDO QILISH MUMKIN — SETUP TASDIQLANDI', 'МОЖНО ТОРГОВАТЬ — СЕТАП ПОДТВЕРЖДЁН', 'CLEARED TO TRADE — SETUP CONFIRMED')}
                    </h3>
                    <p className="text-xs text-emerald-200/80 mt-0.5">
                      {tr(
                        `${strategyName} strategiyangizning barcha majburiy shartlari bajarildi. Xotirjamlik bilan reja asosida kiring.`,
                        `Все обязательные правила стратегии "${strategyName}" выполнены. Входите спокойно по плану.`,
                        `All required rules for "${strategyName}" are met. Execute calmly according to plan.`
                      )}
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleCreateTrade}
                  disabled={isShieldLocked}
                  className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm text-slate-950 shadow-xl transition-all ${
                    isShieldLocked
                      ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                      : 'bg-emerald-400 hover:bg-emerald-300 shadow-emerald-500/40 hover:scale-105 active:scale-95'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{tr('+ Shu Tekshiruv Bilan Sdelka Ochish', '+ Открыть сделку с чек-листом', '+ Log Trade With Checklist')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className={`p-5 sm:p-6 rounded-2xl border-2 transition-all duration-300 ${
              !isMandatoryPassed
                ? 'bg-rose-950/70 border-rose-500/80 shadow-2xl shadow-rose-950/60'
                : 'bg-amber-950/50 border-amber-500/70 shadow-xl shadow-amber-950/40'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${
                    !isMandatoryPassed 
                      ? 'bg-rose-500/20 border border-rose-500/50 text-rose-400 shadow-rose-500/20 animate-pulse'
                      : 'bg-amber-500/20 border border-amber-500/50 text-amber-400 shadow-amber-500/20'
                  }`}>
                    {!isMandatoryPassed ? (
                      <XCircle className="w-7 h-7" />
                    ) : (
                      <AlertTriangle className="w-7 h-7" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        !isMandatoryPassed
                          ? 'bg-rose-500 text-white'
                          : 'bg-amber-400 text-slate-950'
                      }`}>
                        {!isMandatoryPassed ? tr('QIZIL TAQIQ', 'КРАСНЫЙ ЗАПРЕТ', 'RED BLOCK') : tr('KUTISH REJIMI', 'ОЖИДАНИЕ', 'WAIT MODE')}
                      </span>
                      <span className="text-xs font-mono text-slate-300">
                        {tr(
                          `Hozirgi ball: ${currentScore} / ${totalCount} (Kamida ${effectiveMinScore} ta shart kerak)`,
                          `Текущий балл: ${currentScore} / ${totalCount} (Минимум ${effectiveMinScore})`,
                          `Current score: ${currentScore} / ${totalCount} (Need at least ${effectiveMinScore})`
                        )}
                      </span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white mt-1">
                      {!isMandatoryPassed
                        ? strategyType === 'ict'
                          ? tr('DIQQAT: SWEEP BO‘LMAGAN — KIRMA, SWEEP BO‘LGUNCHA KUT!', 'ВНИМАНИЕ: НЕТ СВИПА — НЕ ВХОДИТЕ!', 'STOP: NO SWEEP YET — WAIT FOR LIQUIDITY!')
                          : tr('DIQQAT: MAJBURIY SHART BAJARILMAGAN — KIRISH TAQIQLANADI!', 'ВНИМАНИЕ: ОБЯЗАТЕЛЬНОЕ УСЛОВИЕ НЕ ВЫПОЛНЕНО!', 'STOP: MANDATORY RULE MISSING — DO NOT ENTER!')
                        : tr('KUTING — STRATEGIYA SHARTLARI TO‘LIQ EMAS', 'ЖДИТЕ — УСЛОВИЯ СТРАТЕГИИ НЕ ПОЛНЫЕ', 'WAIT — STRATEGY CONDITIONS INCOMPLETE')}
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {!isMandatoryPassed
                        ? strategyType === 'ict'
                          ? tr('Osiyo, London yoki New York sessiyasi likvidligi olinmasdan savdoga kirish — depozitni xavf ostiga qo‘yadi!', 'Вход без снятия ликвидности Азии, Лондона или NY ставит депозит под риск!', 'Entering without Asia, London, or NY session sweep puts your capital at risk!')
                          : tr(`"${strategyName}" bo‘yicha majburiy belgilangan shartlar bajarilmaguncha savdoga kirmang!`, `Не входите, пока не выполнены обязательные правила для "${strategyName}"!`, `Do not enter until all mandatory rules for "${strategyName}" are confirmed!`)
                        : tr('Shartlar to‘liq bajarilmaguncha sabr bilan kuting. Bozor orqasidan quvishingiz shart emas.', 'Терпеливо дождитесь всех условий. Не гонитесь за рынком.', 'Wait patiently for full confirmation. Never chase the market.')}
                    </p>
                  </div>
                </div>

                <div className="text-xs text-slate-400 bg-slate-950/70 px-4 py-2.5 rounded-xl border border-slate-800 text-center sm:text-right">
                  <span className="block font-medium text-slate-300">{tr('Bozor har doim imkoniyat beradi', 'Рынок всегда даст возможность', 'The market always gives opportunities')}</span>
                  <span className="text-[11px] text-slate-500">{tr('Shoshilmaslik — professional treyder odati', 'Терпение — привычка профи', 'Patience is a pro trader habit')}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2. CHECKLIST ITEMS LIST */}
        <div className="space-y-3.5">
          {activeItems.map((item, index) => {
            const isChecked = Boolean(checkedMap[item.id]);
            const isSweep = item.is_mandatory;

            return (
              <div
                key={item.id}
                onClick={() => handleToggle(item.id)}
                className={`group cursor-pointer p-4 rounded-2xl border transition-all duration-200 select-none ${
                  isChecked
                    ? isSweep
                      ? 'bg-emerald-950/40 border-emerald-500/60 shadow-lg shadow-emerald-950/30'
                      : 'bg-slate-850/80 border-emerald-500/40 bg-slate-900'
                    : isSweep
                    ? 'bg-rose-950/20 border-rose-900/60 hover:border-rose-700/80'
                    : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/40'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  
                  {/* Custom High-Contrast Checkbox */}
                  <div className="pt-0.5 shrink-0">
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${
                        isChecked
                          ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30'
                          : isSweep
                          ? 'border-2 border-rose-500/70 bg-rose-950/30'
                          : 'border-2 border-slate-700 bg-slate-900 group-hover:border-slate-500'
                      }`}
                    >
                      {isChecked && <CheckCircle2 className="w-4 h-4 stroke-[3]" />}
                    </div>
                  </div>

                  {/* Title and Strategy description */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-slate-500">#{index + 1}</span>
                      <h4 className={`text-sm sm:text-base font-bold transition-colors ${
                        isChecked ? 'text-white' : 'text-slate-200'
                      }`}>
                        {item.title}
                      </h4>
                      {item.is_mandatory && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-rose-500/20 text-rose-300 border border-rose-500/30">
                          {tr('Majburiy Shart', 'Обязательно', 'Required')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {/* Status indicator pill */}
                  <div className="hidden sm:block shrink-0 pt-0.5">
                    <span className={`text-[11px] font-mono px-2.5 py-1 rounded-full border ${
                      isChecked
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : isSweep
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                        : 'bg-slate-900 text-slate-500 border-slate-800'
                    }`}>
                      {isChecked ? tr('Bajarildi', 'Выполнено', 'Checked') : tr('Kutilmoqda', 'Ожидается', 'Pending')}
                    </span>
                  </div>

                </div>
              </div>
            );
          })}
        </div>

        {/* Strategy Reminder Footer */}
        <div className="mt-6 pt-5 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-400 gap-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-400" />
            <span>{tr('Optimal savdo vaqti:', 'Оптимальное время:', 'Optimal session:')} <strong>17:00 – 21:00 (NY Open)</strong></span>
          </div>
          <div className="flex items-center gap-2 text-slate-400 font-mono">
            <span>{tr('Risk chegarasi:', 'Лимит риска:', 'Risk limit:')} <strong>${settings.risk_per_trade} / {tr('sdelka', 'сделка', 'trade')}</strong></span>
          </div>
        </div>

      </div>

    </div>
  );
};
