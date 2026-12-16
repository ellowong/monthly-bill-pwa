import { describe, expect, it } from "vitest";
import { buildReminderCopy } from "@/lib/notifications";

describe("buildReminderCopy", () => {
  it("builds English and Traditional Mandarin notification copy", () => {
    const enOverdue = buildReminderCopy("Electric Bill", 15, "overdue", "en");
    expect(enOverdue.title).toContain("Missed Bill Alert");
    expect(enOverdue.body).toContain("Electric Bill");

    const zhDueToday = buildReminderCopy("電費", 18, "due_today", "zh-TW");
    expect(zhDueToday.title).toContain("今日到期");
    expect(zhDueToday.body).toContain("18 號");
  });
});
