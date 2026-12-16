import { describe, expect, it } from "vitest";
import {
  computeBillStatus,
  evaluateDailyAlert,
  getEffectiveDueDay,
  getZonedDateParts,
} from "@/lib/date-rules";

describe("date-rules", () => {
  it("clamps due_day 31 for short months and leap years", () => {
    expect(getEffectiveDueDay(31, 2026, 2)).toBe(28);
    expect(getEffectiveDueDay(31, 2024, 2)).toBe(29);
    expect(getEffectiveDueDay(31, 2026, 4)).toBe(30);
    expect(getEffectiveDueDay(15, 2026, 12)).toBe(15);
  });

  it("extracts Asia/Taipei calendar date accurately", () => {
    // 2026-12-16 17:00 UTC is 2026-12-17 01:00 in Asia/Taipei (UTC+8)
    const parts = getZonedDateParts(new Date("2026-12-16T17:00:00Z"), "Asia/Taipei");
    expect(parts).toEqual({
      year: 2026,
      month: 12,
      day: 17,
      billingMonth: "2026-12",
    });
  });

  it("computes bill statuses cleanly", () => {
    const today = { year: 2026, month: 12, day: 16, billingMonth: "2026-12" };
    expect(computeBillStatus({ due_day: 10, lead_days: 3 }, true, today).status).toBe("paid");
    expect(computeBillStatus({ due_day: 15, lead_days: 3 }, false, today).status).toBe("overdue");
    expect(computeBillStatus({ due_day: 16, lead_days: 3 }, false, today).status).toBe("due_today");
    expect(computeBillStatus({ due_day: 18, lead_days: 3 }, false, today).status).toBe("due_soon");
    expect(computeBillStatus({ due_day: 25, lead_days: 3 }, false, today).status).toBe("upcoming");
  });

  it("evaluates daily alerts including +1 day overdue across month boundary", () => {
    const bill = { due_day: 31, lead_days: 3, is_active: true };
    // On Feb 1, Jan 31 unpaid bill should trigger overdue for 2026-01
    const feb1 = { year: 2026, month: 2, day: 1, billingMonth: "2026-02" };
    expect(evaluateDailyAlert(bill, new Set(), feb1)).toEqual({
      billingMonth: "2026-01",
      alertType: "overdue",
      effectiveDueDay: 31,
    });

    // Once 2026-01 is paid, Feb 1 should not trigger Jan's overdue alert
    expect(evaluateDailyAlert(bill, new Set(["2026-01"]), feb1)).toBeNull();

    // Upcoming reminder 3 days before Feb 28 (Feb 25)
    const feb25 = { year: 2026, month: 2, day: 25, billingMonth: "2026-02" };
    expect(evaluateDailyAlert(bill, new Set(["2026-01"]), feb25)).toEqual({
      billingMonth: "2026-02",
      alertType: "upcoming",
      effectiveDueDay: 28,
    });
  });
});
