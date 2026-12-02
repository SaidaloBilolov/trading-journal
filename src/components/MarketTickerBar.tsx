import React from 'react';

interface TickerItem {
  symbol: string;
  name: string;
  tag: string;
  dotColor: string;
}

const MARKET_ITEMS: TickerItem[] = [
  { symbol: 'MNQ / NQ', name: 'NASDAQ 100', tag: 'INDEX', dotColor: 'bg-cyan-400' },
  { symbol: 'ES', name: 'S&P 500', tag: 'INDEX', dotColor: 'bg-emerald-400' },
  { symbol: 'YM', name: 'DOW 30', tag: 'INDEX', dotColor: 'bg-sky-400' },
  { symbol: 'XAU/USD', name: 'TILLA (GOLD)', tag: 'METALS', dotColor: 'bg-amber-400' },
  { symbol: 'EUR/USD', name: 'EURO / DOLLAR', tag: 'FX', dotColor: 'bg-emerald-400' },
  { symbol: 'GBP/USD', name: 'POUND / DOLLAR', tag: 'FX', dotColor: 'bg-teal-400' },
  { symbol: 'USD/JPY', name: 'DOLLAR / YEN', tag: 'FX', dotColor: 'bg-indigo-400' },
  { symbol: 'NVDA', name: 'NVIDIA', tag: 'STOCK', dotColor: 'bg-lime-400' },
  { symbol: 'AAPL', name: 'APPLE', tag: 'STOCK', dotColor: 'bg-slate-300' },
  { symbol: 'TSLA', name: 'TESLA', tag: 'STOCK', dotColor: 'bg-rose-400' },
  { symbol: 'MSFT', name: 'MICROSOFT', tag: 'STOCK', dotColor: 'bg-cyan-400' },
  { symbol: 'BTC/USD', name: 'BITCOIN', tag: 'CRYPTO', dotColor: 'bg-amber-500' },
];

export const MarketTickerBar: React.FC = () => {
  return (
    <div className="w-full h-8 bg-[#02050d] border-b border-slate-800/80 overflow-hidden select-none flex items-center">
      <div className="animate-ticker-marquee flex items-center gap-7 whitespace-nowrap px-4">
        {[...MARKET_ITEMS, ...MARKET_ITEMS, ...MARKET_ITEMS].map((item, idx) => (
          <div key={`${item.symbol}-${idx}`} className="inline-flex items-center gap-2 text-[11px] font-mono">
            <span className={`w-1.5 h-1.5 rounded-full ${item.dotColor} shrink-0`} />
            <span className="font-bold text-slate-200">{item.symbol}</span>
            <span className="text-slate-500 font-medium">{item.name}</span>
            <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-800 text-slate-400 font-semibold tracking-wider">
              {item.tag}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
