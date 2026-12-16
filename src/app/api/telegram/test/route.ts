import { NextRequest, NextResponse } from "next/server";
import { sendTelegramMessage } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    bot_token?: string;
    chat_id?: string;
    lang?: string;
  };

  const botToken = body.bot_token?.trim();
  const chatId = body.chat_id?.trim();

  if (!botToken || !chatId) {
    return NextResponse.json({ error: "Missing Telegram bot_token or chat_id" }, { status: 400 });
  }

  const message =
    body.lang === "zh-TW"
      ? "✅ 每月繳費提醒 PWA 測試成功！當有帳單到期或逾期時，您的家人將會在這裡收到通知。"
      : "✅ Monthly Bills Reminder PWA connected! Your families will receive overdue bill alerts here.";

  const ok = await sendTelegramMessage(botToken, chatId, message);
  if (!ok) {
    return NextResponse.json({ error: "Telegram API returned an error" }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
