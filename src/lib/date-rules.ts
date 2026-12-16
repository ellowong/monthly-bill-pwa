import type { AlertType, Bill, BillStatus } from "./types";

export interface ZonedDateParts {
  year: number;
  month: number;
  day: number;
  billingMonth: string;
}

/**
 * Extracts calendar year, month, day, and YYYY-MM string in the given IANA timezone.
 */
export function getZonedDateParts(
  date: Date = new Date(),
  timeZone: string = "Asia/Taipei"
): ZonedDateParts {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const year = Number(parts.find((p) => p.type === "year")?.value ?? date.getUTCFullYear());
  const month = Number(parts.find((p) => p.type === "month")?.value ?? date.getUTCMonth() + 1);
  const day = Number(parts.find((p) => p.type === "day")?.value ?? date.getUTCDate());
  const billingMonth = `${year}-${String(month).padStart(2, "0")}`;
  return { year, month, day, billingMonth };
}

/**
 * Returns number of calendar days in the given month (1-indexed month).
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Clamps a recurring due_day (1..31) to the actual length of the target month.
 */
export function getEffectiveDueDay(dueDay: number, year: number, month: number): number {
  const maxDay = getDaysInMonth(year, month);
  return Math.min(Math.max(1, Math.trunc(dueDay)), maxDay);
}

/**
 * Computes the UI status for a bill in the active billing month.
 */
export function computeBillStatus(
  bill: Pick<Bill, "due_day" | "lead_days">,
  isPaid: boolean,
  today: ZonedDateParts
): { status: BillStatus; effectiveDueDay: number } {
  const effectiveDueDay = getEffectiveDueDay(bill.due_day, today.year, today.month);
  if (isPaid) {
    return { status: "paid", effectiveDueDay };
  }
  if (today.day > effectiveDueDay) {
    return { status: "overdue", effectiveDueDay };
  }
  if (today.day === effectiveDueDay) {
    return { status: "due_today", effectiveDueDay };
  }
  if (effectiveDueDay - today.day <= bill.lead_days) {
    return { status: "due_soon", effectiveDueDay };
  }
  return { status: "upcoming", effectiveDueDay };
}

/**
 * Returns the previous calendar month's year, month, and YYYY-MM string.
 */
export function getPreviousMonth(year: number, month: number): {
  year: number;
  month: number;
  billingMonth: string;
} {
  if (month === 1) {
    return { year: year - 1, month: 12, billingMonth: `${year - 1}-12` };
  }
  const prevMonth = month - 1;
  return {
    year,
    month: prevMonth,
    billingMonth: `${year}-${String(prevMonth).padStart(2, "0")}`,
  };
}

export interface AlertCandidate {
  billingMonth: string;
  alertType: AlertType;
  effectiveDueDay: number;
}

/**
 * Evaluates whether a bill should trigger a daily reminder or +1 day overdue alert today.
 * Also handles bills due on the last day of the prior month when today is the 1st.
 */
export function evaluateDailyAlert(
  bill: Pick<Bill, "due_day" | "lead_days" | "is_active">,
  paidMonths: Set<string>,
  today: ZonedDateParts
): AlertCandidate | null {
  if (!bill.is_active) return null;

  // Check if yesterday was the last day of the previous month and that month's bill is overdue (+1 day)
  if (today.day === 1) {
    const prev = getPreviousMonth(today.year, today.month);
    const prevLastDay = getDaysInMonth(prev.year, prev.month);
    const prevEffectiveDue = getEffectiveDueDay(bill.due_day, prev.year, prev.month);
    if (prevEffectiveDue === prevLastDay && !paidMonths.has(prev.billingMonth)) {
      return {
        billingMonth: prev.billingMonth,
        alertType: "overdue",
        effectiveDueDay: prevEffectiveDue,
      };
    }
  }

  if (paidMonths.has(today.billingMonth)) {
    return null;
  }

  const effectiveDueDay = getEffectiveDueDay(bill.due_day, today.year, today.month);
  if (today.day === effectiveDueDay + 1) {
    return {
      billingMonth: today.billingMonth,
      alertType: "overdue",
      effectiveDueDay,
    };
  }
  if (today.day === effectiveDueDay) {
    return {
      billingMonth: today.billingMonth,
      alertType: "due_today",
      effectiveDueDay,
    };
  }
  if (bill.lead_days > 0 && effectiveDueDay - today.day === bill.lead_days) {
    return {
      billingMonth: today.billingMonth,
      alertType: "upcoming",
      effectiveDueDay,
    };
  }
  return null;
}
