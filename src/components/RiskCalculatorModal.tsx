import React, { useState, useEffect } from 'react';
import { X, Calculator, ShieldAlert, TrendingUp, DollarSign } from 'lucide-react';

interface RiskCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  accountBalance: number;
  accountName: string;
  dailyLossLimit: number;
}

const INSTRUMENT_PRESETS = [
  { id: 'MNQ', label: 'MNQ (Micro Nasdaq)', unitLabel: 'Punkt (Points)', valuePerUnit: 2, unitName: 'kontrakt' },
  { id: 'MES', label: 'MES (Micro S&P 500)', unitLabel: 'Punkt (Points)', valuePerUnit: 5, unitName: 'kontrakt' },
  { id: 'MGC', label: 'MGC (Micro Gold)', unitLabel: 'Punkt (Points)', valuePerUnit: 10, unitName: 'kontrakt' },
  { id: 'NQ', label: 'NQ (Mini Nasdaq)', unitLabel: 'Punkt (Points)', valuePerUnit: 20, unitName: 'kontrakt' },
  { id: 'FX_MAJOR', label: 'Forex (EURUSD / GBPUSD)', unitLabel: 'Pip (SL pips)', valuePerUnit: 10, unitName: 'lot' },
  { id: 'XAUUSD', label: 'XAUUSD (Gold Spot)', unitLabel: 'Pips (10 cents)', valuePerUnit: 1, unitName: 'lot' },
];

export const RiskCalculatorModal: React.FC<RiskCalculatorModalProps> = ({
  isOpen,
  onClose,
  accountBalance,
  accountName,
  dailyLossLimit,
}) => {
  const [balance, setBalance] = useState<number>(accountBalance || 10000);
  const [riskPercent, setRiskPercent] = useState<number>(0.5);
  const [stopLossDistance, setStopLossDistance] = useState<number>(20);
  const [presetId, setPresetId] = useState<string>('MNQ');
  const [customPointValue, setCustomPointValue] = useState<number>(2);
  const [rrRatio, setRrRatio] = useState<number>(2);

  useEffect(() => {
    if (isOpen) {
      setBalance(Number(accountBalance.toFixed(2)) || 10000);
    }
  }, [isOpen, accountBalance]);

  if (!isOpen) return null;

  const activePreset = INSTRUMENT_PRESETS.find((p) => p.id === presetId) || INSTRUMENT_PRESETS[0];
  const pointValue = customPointValue > 0 ? customPointValue : activePreset.valuePerUnit;

  const riskDollars = (balance * riskPercent) / 100;
  const rawPositionSize = stopLossDistance > 0 && pointValue > 0
    ? riskDollars / (stopLossDistance * pointValue)
    : 0;

  const isForex = presetId === 'FX_MAJOR' || presetId === 'XAUUSD';
  const formattedPositionSize = isForex
    ? rawPositionSize.toFixed(2)
    : Math.max(0, Math.floor(rawPositionSize * 10) / 10).toString();
  const wholeContracts = Math.max(0, Math.floor(rawPositionSize));
  const targetProfit = riskDollars * rrRatio;
  const exceedsDailyLimit = dailyLossLimit > 0 && riskDollars > dailyLossLimit;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#0b101b] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Pozitsiya & Risk Kalkulyatori</h3>
              <p className="text-xs text-slate-400">
                {accountName} • Savdodan oldin aniq lot / kontrakt hajmini hisoblang
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {/* Instrument Selector */}
          <div>
            <label className="text-xs font-medium text-slate-300 block mb-1.5">
              Instrument / Bozor
            </label>
            <select
              value={presetId}
              onChange={(e) => {
                const next = INSTRUMENT_PRESETS.find((p) => p.id === e.target.value);
                setPresetId(e.target.value);
                if (next) setCustomPointValue(next.valuePerUnit);
              }}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
            >
              {INSTRUMENT_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1.5">
                Hisob Balansi ($)
              </label>
              <div className="relative">
                <DollarSign className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={balance}
                  onChange={(e) => setBalance(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 flex items-center justify-between mb-1.5">
                <span>Bitta Sdelkadagi Risk (%)</span>
                <span className="font-mono text-cyan-400 font-bold">{riskPercent}%</span>
              </label>
              <div className="flex gap-1.5 mb-1.5">
                {[0.25, 0.5, 1, 2].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setRiskPercent(pct)}
                    className={`flex-1 py-1 rounded-lg text-[11px] font-mono border cursor-pointer ${
                      riskPercent === pct
                        ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 font-bold'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={0.05}
                max={20}
                step="0.05"
                value={riskPercent}
                onChange={(e) => setRiskPercent(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1.5">
                Stop Loss ({activePreset.unitLabel})
              </label>
              <input
                type="number"
                min={0.1}
                step="any"
                value={stopLossDistance}
                onChange={(e) => setStopLossDistance(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1.5">
                Maqsad R:R (masalan 1:{rrRatio})
              </label>
              <input
                type="number"
                min={0.5}
                step="0.5"
                value={rrRatio}
                onChange={(e) => setRrRatio(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Results Box */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-cyan-500/30 space-y-3">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block">Tavsiya Hajm</span>
                <span className="text-lg font-extrabold font-mono text-cyan-400 block mt-0.5">
                  {isForex ? formattedPositionSize : wholeContracts}
                </span>
                <span className="text-[10px] text-slate-500">{activePreset.unitName}</span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block">Risk ($)</span>
                <span className="text-lg font-extrabold font-mono text-rose-400 block mt-0.5">
                  -${riskDollars.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-500">{riskPercent}% balansdan</span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase block">Kutilayotgan TP</span>
                <span className="text-lg font-extrabold font-mono text-emerald-400 block mt-0.5">
                  +${targetProfit.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-500">1:{rrRatio} R:R</span>
              </div>
            </div>

            {!isForex && rawPositionSize < 1 && rawPositionSize > 0 && (
              <p className="text-[11px] text-amber-300 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                <span>
                  1 ta mikro kontraktda SL {stopLossDistance} punkt bo‘lsa risk ${(stopLossDistance * pointValue).toFixed(2)} bo‘ladi (aniq hisob: {rawPositionSize.toFixed(2)} kontrakt).
                </span>
              </p>
            )}

            {exceedsDailyLimit && (
              <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-300 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  Diqqat: Bu risk (${riskDollars.toFixed(2)}) kunlik zarar limitingizdan (${dailyLossLimit}) katta!
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
