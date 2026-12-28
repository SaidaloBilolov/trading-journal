export interface NyTimeInfo {
  hour: number;
  minute: number;
  nyTimeStr: string;
  tzLabel: 'EST' | 'EDT';
  uzbOffsetHours: number; // +10 in winter (EST), +9 in summer (EDT)
}

export interface MacroDefinition {
  value: string;
  shortLabel: string;
  nyStartMin: number;
  nyEndMin: number;
  defaultNyPickMin: number;
}

export const MACRO_DEFINITIONS: MacroDefinition[] = [
  {
    value: '02:33 – 03:00 EST (London AM Macro)',
    shortLabel: 'London AM Macro',
    nyStartMin: 2 * 60 + 33,
    nyEndMin: 3 * 60,
    defaultNyPickMin: 2 * 60 + 35,
  },
  {
    value: '04:03 – 04:30 EST (London Open Macro)',
    shortLabel: 'London Open Macro',
    nyStartMin: 4 * 60 + 3,
    nyEndMin: 4 * 60 + 30,
    defaultNyPickMin: 4 * 60 + 5,
  },
  {
    value: '08:50 – 09:10 EST (Pre-Market Macro)',
    shortLabel: 'Pre-Market Macro',
    nyStartMin: 8 * 60 + 50,
    nyEndMin: 9 * 60 + 10,
    defaultNyPickMin: 8 * 60 + 55,
  },
  {
    value: 'После открытия рынка (9:30)',
    shortLabel: '9:30 Open',
    nyStartMin: 9 * 60 + 30,
    nyEndMin: 9 * 60 + 49,
    defaultNyPickMin: 9 * 60 + 35,
  },
  {
    value: '09:50 – 10:10 EST (NY AM Open Macro)',
    shortLabel: '09:50-10:10 Macro',
    nyStartMin: 9 * 60 + 50,
    nyEndMin: 10 * 60 + 10,
    defaultNyPickMin: 9 * 60 + 55,
  },
  {
    value: '10:50 – 11:10 EST (NY AM Continuation Macro)',
    shortLabel: '10:50-11:10 Macro',
    nyStartMin: 10 * 60 + 50,
    nyEndMin: 11 * 60 + 10,
    defaultNyPickMin: 10 * 60 + 55,
  },
  {
    value: '11:50 – 12:10 EST (NY Lunch Macro)',
    shortLabel: '11:50-12:10 Macro',
    nyStartMin: 11 * 60 + 50,
    nyEndMin: 12 * 60 + 10,
    defaultNyPickMin: 11 * 60 + 55,
  },
  {
    value: '13:10 – 13:40 EST (NY Afternoon Macro)',
    shortLabel: '13:10-13:40 Macro',
    nyStartMin: 13 * 60 + 10,
    nyEndMin: 13 * 60 + 40,
    defaultNyPickMin: 13 * 60 + 15,
  },
  {
    value: '13:50 – 14:10 EST (NY PM Continuation Macro)',
    shortLabel: '13:50-14:10 Macro',
    nyStartMin: 13 * 60 + 50,
    nyEndMin: 14 * 60 + 10,
    defaultNyPickMin: 13 * 60 + 55,
  },
  {
    value: '15:15 – 15:45 EST (Market Close Macro)',
    shortLabel: '15:15-15:45 Macro',
    nyStartMin: 15 * 60 + 15,
    nyEndMin: 15 * 60 + 45,
    defaultNyPickMin: 15 * 60 + 20,
  },
  {
    value: 'Pre-Market (08:30 - 09:30)',
    shortLabel: 'Pre-Market',
    nyStartMin: 8 * 60 + 30,
    nyEndMin: 9 * 60 + 29,
    defaultNyPickMin: 8 * 60 + 40,
  },
  {
    value: 'New York AM (09:30 - 11:30)',
    shortLabel: 'NY AM Session',
    nyStartMin: 9 * 60 + 30,
    nyEndMin: 11 * 60 + 30,
    defaultNyPickMin: 10 * 60 + 20,
  },
  {
    value: 'New York PM (13:30 - 16:00)',
    shortLabel: 'NY PM Session',
    nyStartMin: 13 * 60 + 30,
    nyEndMin: 16 * 60,
    defaultNyPickMin: 14 * 60 + 30,
  },
  {
    value: 'London sessiyasi (London Open)',
    shortLabel: 'London',
    nyStartMin: 3 * 60,
    nyEndMin: 8 * 60 + 29,
    defaultNyPickMin: 3 * 60 + 15,
  },
  {
    value: 'Asia / Osiyo sessiyasi',
    shortLabel: 'Asia',
    nyStartMin: 20 * 60,
    nyEndMin: 26 * 60, // wraps across midnight
    defaultNyPickMin: 20 * 60 + 30,
  },
];

const parseTimeParts = (timeStr?: string): { hour: number; minute: number } | null => {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2})[:.](\d{2})$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
};

export const formatMinutes = (totalMinutes: number): string => {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/**
 * Converts a trade date + Uzbekistan local time (Asia/Tashkent, UTC+5)
 * into exact New York time (EST in winter / EDT in summer).
 */
export const convertUzbToNyTime = (dateStr: string, uzbTimeStr: string): NyTimeInfo => {
  const parsed = parseTimeParts(uzbTimeStr) || { hour: 19, minute: 50 };
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : new Date().toISOString().slice(0, 10);
  const isoUzb = `${safeDate}T${String(parsed.hour).padStart(2, '0')}:${String(parsed.minute).padStart(2, '0')}:00+05:00`;
  const instant = new Date(isoUzb);

  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZoneName: 'short',
    }).formatToParts(instant);

    const hRaw = Number(parts.find((p) => p.type === 'hour')?.value ?? '9');
    const hour = hRaw === 24 ? 0 : hRaw;
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '50');
    const tzRaw = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'EST';
    const tzLabel: 'EST' | 'EDT' = tzRaw.includes('EDT') ? 'EDT' : 'EST';
    const uzbOffsetHours = tzLabel === 'EDT' ? 9 : 10;

    return {
      hour,
      minute,
      nyTimeStr: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      tzLabel,
      uzbOffsetHours,
    };
  } catch {
    const estMin = parsed.hour * 60 + parsed.minute - 10 * 60;
    const norm = ((estMin % 1440) + 1440) % 1440;
    const hour = Math.floor(norm / 60);
    const minute = norm % 60;
    return {
      hour,
      minute,
      nyTimeStr: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      tzLabel: 'EST',
      uzbOffsetHours: 10,
    };
  }
};

export const getNyToUzbOffsetHours = (dateStr: string): number => {
  return convertUzbToNyTime(dateStr, '19:50').uzbOffsetHours;
};

export const formatMacroUzbRange = (dateStr: string, def: MacroDefinition): string => {
  const offsetMin = getNyToUzbOffsetHours(dateStr) * 60;
  return `${formatMinutes(def.nyStartMin + offsetMin)}–${formatMinutes(def.nyEndMin + offsetMin)} UZB`;
};

/**
 * Automatically detects the exact ICT Macro or Session from Uzbekistan local time (UTC+5).
 */
export const detectMacroFromUzbTime = (
  dateStr: string,
  uzbTimeStr: string
): { sessionValue: string; nyInfo: NyTimeInfo; uzbRange: string; isMacro: boolean } => {
  const nyInfo = convertUzbToNyTime(dateStr, uzbTimeStr);
  const nyMin = nyInfo.hour * 60 + nyInfo.minute;
  const offsetMin = nyInfo.uzbOffsetHours * 60;

  // Check exact ICT Macros first (highest priority over broad sessions)
  for (const def of MACRO_DEFINITIONS) {
    if (!def.shortLabel.includes('Macro') && def.shortLabel !== '9:30 Open') continue;
    if (nyMin >= def.nyStartMin && nyMin <= def.nyEndMin) {
      return {
        sessionValue: def.value,
        nyInfo,
        uzbRange: `${formatMinutes(def.nyStartMin + offsetMin)}–${formatMinutes(def.nyEndMin + offsetMin)} UZB`,
        isMacro: true,
      };
    }
  }

  // Broad trading sessions fallback
  if (nyMin >= 8 * 60 + 30 && nyMin < 9 * 60 + 30) {
    const def = MACRO_DEFINITIONS.find((d) => d.value === 'Pre-Market (08:30 - 09:30)')!;
    return { sessionValue: def.value, nyInfo, uzbRange: formatMacroUzbRange(dateStr, def), isMacro: false };
  }
  if (nyMin >= 9 * 60 + 30 && nyMin < 11 * 60 + 30) {
    const def = MACRO_DEFINITIONS.find((d) => d.value === 'New York AM (09:30 - 11:30)')!;
    return { sessionValue: def.value, nyInfo, uzbRange: formatMacroUzbRange(dateStr, def), isMacro: false };
  }
  if (nyMin >= 11 * 60 + 30 && nyMin <= 16 * 60) {
    const def = MACRO_DEFINITIONS.find((d) => d.value === 'New York PM (13:30 - 16:00)')!;
    return { sessionValue: def.value, nyInfo, uzbRange: formatMacroUzbRange(dateStr, def), isMacro: false };
  }
  if (nyMin >= 3 * 60 && nyMin < 8 * 60 + 30) {
    const def = MACRO_DEFINITIONS.find((d) => d.value === 'London sessiyasi (London Open)')!;
    return { sessionValue: def.value, nyInfo, uzbRange: formatMacroUzbRange(dateStr, def), isMacro: false };
  }

  const asiaDef = MACRO_DEFINITIONS.find((d) => d.value === 'Asia / Osiyo sessiyasi')!;
  return {
    sessionValue: asiaDef.value,
    nyInfo,
    uzbRange: formatMacroUzbRange(dateStr, asiaDef),
    isMacro: false,
  };
};

/**
 * Given a selected Macro or custom typed session/time text, computes the corresponding UZB time
 * if current UZB time is not already inside that macro window.
 */
export const resolveUzbTimeForSessionSelection = (
  dateStr: string,
  sessionValue: string,
  currentUzbTime?: string
): { uzbTime: string; resolvedSession: string } | null => {
  const matchedDef = MACRO_DEFINITIONS.find((d) => d.value === sessionValue);
  const offsetMin = getNyToUzbOffsetHours(dateStr) * 60;

  if (matchedDef) {
    if (currentUzbTime) {
      const currNy = convertUzbToNyTime(dateStr, currentUzbTime);
      const currNyMin = currNy.hour * 60 + currNy.minute;
      const inWindow =
        matchedDef.nyEndMin > 1440
          ? currNyMin >= matchedDef.nyStartMin || currNyMin <= matchedDef.nyEndMin - 1440
          : currNyMin >= matchedDef.nyStartMin && currNyMin <= matchedDef.nyEndMin;
      if (inWindow) {
        return { uzbTime: currentUzbTime, resolvedSession: matchedDef.value };
      }
    }
    return {
      uzbTime: formatMinutes(matchedDef.defaultNyPickMin + offsetMin),
      resolvedSession: matchedDef.value,
    };
  }

  // Also support manual text like "19:50", "19:50-20:10", "20:00 UZB", etc.
  const customTimeMatch = sessionValue.match(/(\d{1,2})[:.](\d{2})/);
  if (customTimeMatch) {
    const h = Number(customTimeMatch[1]);
    const m = Number(customTimeMatch[2]);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      const uzbCandidate = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const detected = detectMacroFromUzbTime(dateStr, uzbCandidate);
      return {
        uzbTime: uzbCandidate,
        resolvedSession: detected.sessionValue,
      };
    }
  }

  return null;
};
