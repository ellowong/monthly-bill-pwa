export interface ParsedVoiceBill {
  name: string;
  dueDay: number | null;
}

const ZH_DIGITS: Record<string, number> = {
  零: 0,
  一: 1,
  二: 2,
  兩: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};

function parseChineseDayToken(token: string): number | null {
  const trimmed = token.trim();
  if (/^\d{1,2}$/.test(trimmed)) {
    const val = Number(trimmed);
    return val >= 1 && val <= 31 ? val : null;
  }
  if (trimmed === "十") return 10;
  if (trimmed.length === 1 && ZH_DIGITS[trimmed] !== undefined) {
    const val = ZH_DIGITS[trimmed];
    return val >= 1 ? val : null;
  }
  if (trimmed.startsWith("十")) {
    const ones = ZH_DIGITS[trimmed.slice(1)] ?? 0;
    const val = 10 + ones;
    return val >= 1 && val <= 31 ? val : null;
  }
  if (trimmed.includes("十")) {
    const [tensPart, onesPart] = trimmed.split("十");
    const tens = ZH_DIGITS[tensPart];
    if (tens === undefined) return null;
    const ones = onesPart ? ZH_DIGITS[onesPart] ?? 0 : 0;
    const val = tens * 10 + ones;
    return val >= 1 && val <= 31 ? val : null;
  }
  return null;
}

/**
 * Extracts a bill name and monthly due day (1-31) from English or Traditional Mandarin speech.
 */
export function parseVoiceBillInput(rawTranscript: string): ParsedVoiceBill {
  const cleaned = rawTranscript.trim().replace(/\s+/g, " ");
  if (!cleaned) {
    return { name: "", dueDay: null };
  }

  let dueDay: number | null = null;
  let working = cleaned;

  // 1. Traditional Mandarin day expressions: e.g., "每月18號", "18日到期", "二十二號"
  const zhPattern =
    /(?:每(?:個)?月\s*)?([0-9]{1,2}|[一二兩三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九])\s*(?:號|日)(?:\s*(?:到期|繳費|提醒))?/;
  const zhMatch = working.match(zhPattern);
  if (zhMatch) {
    const parsed = parseChineseDayToken(zhMatch[1]);
    if (parsed !== null) {
      dueDay = parsed;
      working = working.replace(zhMatch[0], " ");
    }
  }

  // 2. English day expressions: e.g., "due on the 18th", "due 5", "every 22nd", "18th"
  if (dueDay === null) {
    const enPattern =
      /\b(?:due\s+(?:on\s+(?:the\s+)?)?|every\s+(?:month\s+on\s+(?:the\s+)?)?|on\s+(?:the\s+)?)?(\d{1,2})(?:st|nd|rd|th)?\b/i;
    const enMatch = working.match(enPattern);
    if (enMatch) {
      const val = Number(enMatch[1]);
      if (val >= 1 && val <= 31) {
        dueDay = val;
        working = working.replace(enMatch[0], " ");
      }
    }
  }

  // Clean trailing filler words such as "due", "every month", "到期", "繳費"
  const name = working
    .replace(/\b(due|on|the|every|month|monthly|bill\s+reminder)\b/gi, " ")
    .replace(/(每月|每個月|到期|繳費|提醒|的)/g, " ")
    .replace(/[,，。!！?？]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return { name: name || cleaned, dueDay };
}
