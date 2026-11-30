/**
 * Helper utility for resolving and handling chart and screenshot URLs.
 * Automatically transforms web share links (such as FxReplay, Gyazo, Imgur)
 * into directly viewable image URLs while preserving the original interactive link.
 */

export const resolveChartImageUrl = (rawUrl?: string): string => {
  if (!rawUrl) return '';
  const url = rawUrl.trim();

  // FxReplay share links:
  // e.g. https://fxreplay.com/s/65cfc34707 -> https://fxreplay.com/s/65cfc34707.png
  // e.g. https://www.fxreplay.com/s/b2d98ca81d -> https://fxreplay.com/s/b2d98ca81d.png
  // e.g. https://fxreplay.com/share/b2d98ca81d -> https://fxreplay.com/share/b2d98ca81d.png
  const fxMatch = url.match(/^(https?:\/\/(?:www\.)?fxreplay\.com\/(?:s|share)\/[a-zA-Z0-9_-]+)(?:\.png|\.jpg|\/)?$/i);
  if (fxMatch) {
    return `${fxMatch[1]}.png`;
  }

  // Gyazo links: https://gyazo.com/abc -> https://i.gyazo.com/abc.png
  const gyazoMatch = url.match(/^https?:\/\/gyazo\.com\/([a-zA-Z0-9]+)$/i);
  if (gyazoMatch) {
    return `https://i.gyazo.com/${gyazoMatch[1]}.png`;
  }

  // Imgur links: https://imgur.com/abc -> https://i.imgur.com/abc.png
  const imgurMatch = url.match(/^https?:\/\/(?:www\.)?imgur\.com\/([a-zA-Z0-9]+)$/i);
  if (imgurMatch) {
    return `https://i.imgur.com/${imgurMatch[1]}.png`;
  }

  return url;
};

export const isFxReplayUrl = (url?: string): boolean => {
  if (!url) return false;
  return /fxreplay\.com/i.test(url);
};

export const isTradingViewUrl = (url?: string): boolean => {
  if (!url) return false;
  return /tradingview\.com/i.test(url);
};
