import React, { useEffect, useRef, useState } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface FallbackQuote {
  symbol: string;
  label: string;
  price: string;
  changePct?: number;
}

const DEFAULT_FALLBACK_QUOTES: FallbackQuote[] = [
  { symbol: 'XAU/USD', label: 'Gold', price: '—' },
  { symbol: 'EUR/USD', label: 'Euro', price: '—' },
  { symbol: 'GBP/USD', label: 'Pound', price: '—' },
  { symbol: 'USD/JPY', label: 'Yen', price: '—' },
  { symbol: 'BTC/USD', label: 'Bitcoin', price: '—' },
];

export const MarketTickerBar: React.FC = () => {
  const widgetContainerRef = useRef<HTMLDivElement>(null);
  const [useFallback, setUseFallback] = useState(false);
  const [fallbackQuotes, setFallbackQuotes] = useState<FallbackQuote[]>(DEFAULT_FALLBACK_QUOTES);

  useEffect(() => {
    const container = widgetContainerRef.current;
    if (!container) return;

    let cancelled = false;
    container.innerHTML = '';

    const widgetSlot = document.createElement('div');
    widgetSlot.className = 'tradingview-widget-container__widget';
    container.appendChild(widgetSlot);

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-ticker-tape.js';
    script.async = true;
    script.text = JSON.stringify({
      symbols: [
        { proName: 'FOREXCOM:NSXUSD', title: 'NASDAQ 100' },
        { proName: 'FOREXCOM:SPXUSD', title: 'S&P 500' },
        { proName: 'FOREXCOM:DJI', title: 'Dow 30' },
        { proName: 'OANDA:XAUUSD', title: 'XAU/USD (Tilla)' },
        { proName: 'FX:EURUSD', title: 'EUR/USD' },
        { proName: 'FX:GBPUSD', title: 'GBP/USD' },
        { proName: 'FX:USDJPY', title: 'USD/JPY' },
        { proName: 'NASDAQ:AAPL', title: 'Apple' },
        { proName: 'NASDAQ:NVDA', title: 'NVIDIA' },
        { proName: 'NASDAQ:TSLA', title: 'Tesla' },
        { proName: 'NASDAQ:MSFT', title: 'Microsoft' },
        { proName: 'BITSTAMP:BTCUSD', title: 'BTC/USD' },
      ],
      showSymbolLogo: true,
      isTransparent: true,
      displayMode: 'compact',
      colorTheme: 'dark',
      locale: 'en',
    });

    script.onerror = () => {
      if (!cancelled) setUseFallback(true);
    };

    container.appendChild(script);

    // If an extension/adblocker silently prevents TradingView iframe mount within 5s, switch to live CORS FX/Gold fallback marquee
    const checkTimer = window.setTimeout(() => {
      if (!cancelled && !container.querySelector('iframe')) {
        setUseFallback(true);
      }
    }, 5000);

    return () => {
      cancelled = true;
      window.clearTimeout(checkTimer);
      container.innerHTML = '';
    };
  }, []);

  // Fetch live Forex + Gold/BTC quotes only if fallback marquee activates
  useEffect(() => {
    if (!useFallback) return;

    let active = true;
    const loadLiveQuotes = async () => {
      const next: FallbackQuote[] = [];
      try {
        const [binanceRes, fxRes] = await Promise.allSettled([
          fetch('https://data-api.binance.vision/api/v3/ticker/24hr?symbols=%5B%22PAXGUSDT%22,%22BTCUSDT%22%5D'),
          fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR,GBP,JPY'),
        ]);

        if (binanceRes.status === 'fulfilled' && binanceRes.value.ok) {
          const items = (await binanceRes.value.json()) as Array<{
            symbol: string;
            lastPrice: string;
            priceChangePercent: string;
          }>;
          items.forEach((it) => {
            const num = parseFloat(it.lastPrice);
            const pct = parseFloat(it.priceChangePercent);
            if (it.symbol === 'PAXGUSDT' && Number.isFinite(num)) {
              next.push({
                symbol: 'XAU/USD',
                label: 'Gold',
                price: `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                changePct: Number.isFinite(pct) ? pct : undefined,
              });
            }
            if (it.symbol === 'BTCUSDT' && Number.isFinite(num)) {
              next.push({
                symbol: 'BTC/USD',
                label: 'Bitcoin',
                price: `$${num.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
                changePct: Number.isFinite(pct) ? pct : undefined,
              });
            }
          });
        }

        if (fxRes.status === 'fulfilled' && fxRes.value.ok) {
          const fx = (await fxRes.value.json()) as {
            rates?: { EUR?: number; GBP?: number; JPY?: number };
          };
          if (fx.rates?.EUR) {
            next.push({
              symbol: 'EUR/USD',
              label: 'Euro / Dollar',
              price: (1 / fx.rates.EUR).toFixed(4),
            });
          }
          if (fx.rates?.GBP) {
            next.push({
              symbol: 'GBP/USD',
              label: 'Pound / Dollar',
              price: (1 / fx.rates.GBP).toFixed(4),
            });
          }
          if (fx.rates?.JPY) {
            next.push({
              symbol: 'USD/JPY',
              label: 'Dollar / Yen',
              price: fx.rates.JPY.toFixed(2),
            });
          }
        }
      } catch {
        // Keep previous quotes cleanly
      }

      if (active && next.length > 0) {
        setFallbackQuotes(next);
      }
    };

    loadLiveQuotes();
    const interval = window.setInterval(loadLiveQuotes, 60000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [useFallback]);

  return (
    <div className="w-full bg-[#02050d] border-b border-slate-800/80 overflow-hidden select-none z-50">
      {!useFallback ? (
        <div
          ref={widgetContainerRef}
          className="tradingview-widget-container w-full min-h-[46px]"
        />
      ) : (
        <div className="relative flex items-center h-9 overflow-hidden">
          <div className="flex items-center gap-8 animate-ticker-marquee whitespace-nowrap px-4">
            {[...fallbackQuotes, ...fallbackQuotes, ...fallbackQuotes].map((item, idx) => {
              const isPos = (item.changePct ?? 0) >= 0;
              return (
                <div key={`${item.symbol}-${idx}`} className="flex items-center gap-2 text-xs font-mono">
                  <span className="font-bold text-white">{item.symbol}</span>
                  <span className="text-[10px] text-slate-400 uppercase">{item.label}</span>
                  <span className="text-slate-100 font-semibold">{item.price}</span>
                  {item.changePct !== undefined && (
                    <span
                      className={`inline-flex items-center gap-0.5 text-[11px] font-bold ${
                        isPos ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isPos ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {isPos ? '+' : ''}
                      {item.changePct.toFixed(2)}%
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
