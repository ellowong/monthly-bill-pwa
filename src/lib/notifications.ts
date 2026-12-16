import webpush from "web-push";
import type { AlertType, Language } from "./types";

export interface NotificationCopy {
  title: string;
  body: string;
}

/**
 * Builds bilingual push/Telegram alert copy for upcoming, due-today, and +1 day overdue bills.
 */
export function buildReminderCopy(
  billName: string,
  dueDay: number,
  alertType: AlertType,
  lang: Language
): NotificationCopy {
  if (lang === "zh-TW") {
    if (alertType === "overdue") {
      return {
        title: `⚠️ 逾期提醒：${billName}`,
        body: `「${billName}」（每月 ${dueDay} 號到期）尚未標記已繳，請協助確認！`,
      };
    }
    if (alertType === "due_today") {
      return {
        title: `🟠 今日到期：${billName}`,
        body: `「${billName}」今天（${dueDay} 號）到期，繳費後請記得點「標記已繳」。`,
      };
    }
    return {
      title: `🟡 即將到期：${billName}`,
      body: `「${billName}」將於本月 ${dueDay} 號到期，提前提醒您。`,
    };
  }

  if (alertType === "overdue") {
    return {
      title: `⚠️ Missed Bill Alert: ${billName}`,
      body: `"${billName}" (due day ${dueDay}) is still unpaid. Please check in!`,
    };
  }
  if (alertType === "due_today") {
    return {
      title: `🟠 Due Today: ${billName}`,
      body: `"${billName}" is due today (day ${dueDay}). Tap Mark Paid once completed.`,
    };
  }
  return {
    title: `🟡 Upcoming Bill: ${billName}`,
    body: `"${billName}" is due on day ${dueDay} this month.`,
  };
}

let vapidConfigured = false;

function ensureVapidConfigured(): boolean {
  if (vapidConfigured) return true;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@example.com";
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  vapidConfigured = true;
  return true;
}

export async function sendWebPushNotification(
  subscription: { endpoint: string; p256dh: string; auth: string },
  payload: { title: string; body: string; url?: string; tag?: string }
): Promise<{ ok: boolean; statusCode?: number }> {
  if (!ensureVapidConfigured()) {
    return { ok: false };
  }
  try {
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      },
      JSON.stringify(payload)
    );
    return { ok: true };
  } catch (err: unknown) {
    const statusCode =
      typeof err === "object" && err !== null && "statusCode" in err
        ? Number((err as { statusCode?: number }).statusCode)
        : undefined;
    return { ok: false, statusCode };
  }
}

export async function sendTelegramMessage(
  botToken: string,
  chatId: string,
  text: string
): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
