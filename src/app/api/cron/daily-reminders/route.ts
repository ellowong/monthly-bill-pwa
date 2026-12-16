import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { evaluateDailyAlert, getZonedDateParts } from "@/lib/date-rules";
import {
  buildReminderCopy,
  sendTelegramMessage,
  sendWebPushNotification,
} from "@/lib/notifications";
import type { Bill, Household, Language } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseAdminClient();
  const now = new Date();

  const { data: households, error: hErr } = await supabase.from("households").select("*");
  if (hErr) {
    return NextResponse.json({ error: "Failed to query households" }, { status: 500 });
  }

  let notificationsSent = 0;

  for (const household of (households ?? []) as Household[]) {
    const today = getZonedDateParts(now, household.timezone || "Asia/Taipei");

    const [{ data: bills }, { data: payments }, { data: subs }] = await Promise.all([
      supabase
        .from("bills")
        .select("*")
        .eq("household_id", household.id)
        .eq("is_active", true),
      supabase
        .from("payment_records")
        .select("bill_id, billing_month")
        .eq("household_id", household.id),
      supabase
        .from("push_subscriptions")
        .select("*")
        .eq("household_id", household.id),
    ]);

    const paidMonthsByBill = new Map<string, Set<string>>();
    for (const p of payments ?? []) {
      if (!paidMonthsByBill.has(p.bill_id)) {
        paidMonthsByBill.set(p.bill_id, new Set());
      }
      paidMonthsByBill.get(p.bill_id)!.add(p.billing_month);
    }

    for (const bill of (bills ?? []) as Bill[]) {
      const paidMonths = paidMonthsByBill.get(bill.id) ?? new Set<string>();
      const candidate = evaluateDailyAlert(bill, paidMonths, today);
      if (!candidate) continue;

      // Deduplicate via alert_logs unique constraint
      const { error: logErr } = await supabase.from("alert_logs").insert({
        bill_id: bill.id,
        billing_month: candidate.billingMonth,
        alert_type: candidate.alertType,
      });
      if (logErr) continue;

      // Send Web Push to registered phones
      for (const sub of subs ?? []) {
        // For overdue (+1 day), notify family members + elderly; for upcoming/due_today notify all subscribed
        const lang: Language = sub.lang === "zh-TW" ? "zh-TW" : "en";
        const copy = buildReminderCopy(
          bill.name,
          candidate.effectiveDueDay,
          candidate.alertType,
          lang
        );
        const result = await sendWebPushNotification(sub, {
          title: copy.title,
          body: copy.body,
          url: `/?code=${encodeURIComponent(household.invite_token)}`,
          tag: `${bill.id}-${candidate.billingMonth}-${candidate.alertType}`,
        });
        if (result.ok) {
          notificationsSent += 1;
        } else if (result.statusCode === 410 || result.statusCode === 404) {
          await supabase.from("push_subscriptions").delete().eq("id", sub.id);
        }
      }

      // Send optional Telegram Bot alert for due_today and +1 day overdue
      if (
        household.telegram_bot_token &&
        household.telegram_chat_id &&
        (candidate.alertType === "overdue" || candidate.alertType === "due_today")
      ) {
        const enCopy = buildReminderCopy(
          bill.name,
          candidate.effectiveDueDay,
          candidate.alertType,
          "en"
        );
        const zhCopy = buildReminderCopy(
          bill.name,
          candidate.effectiveDueDay,
          candidate.alertType,
          "zh-TW"
        );
        const sent = await sendTelegramMessage(
          household.telegram_bot_token,
          household.telegram_chat_id,
          `${enCopy.title}\n${enCopy.body}\n\n${zhCopy.title}\n${zhCopy.body}`
        );
        if (sent) notificationsSent += 1;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    checkedHouseholds: households?.length ?? 0,
    notificationsSent,
  });
}
