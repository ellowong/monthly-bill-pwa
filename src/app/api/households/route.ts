import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { getZonedDateParts } from "@/lib/date-rules";

function generateInviteToken(): string {
  return randomBytes(8).toString("hex");
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code")?.trim();
  if (!code) {
    return NextResponse.json({ error: "Missing invite code" }, { status: 400 });
  }

  const supabase = getSupabaseAdminClient();
  const { data: household, error: hErr } = await supabase
    .from("households")
    .select("*")
    .eq("invite_token", code)
    .single();

  if (hErr || !household) {
    return NextResponse.json({ error: "Household not found" }, { status: 404 });
  }

  const billingMonth =
    req.nextUrl.searchParams.get("month")?.trim() ||
    getZonedDateParts(new Date(), household.timezone || "Asia/Taipei").billingMonth;

  const [{ data: bills }, { data: payments }] = await Promise.all([
    supabase
      .from("bills")
      .select("*")
      .eq("household_id", household.id)
      .eq("is_active", true)
      .order("due_day", { ascending: true }),
    supabase
      .from("payment_records")
      .select("*")
      .eq("household_id", household.id)
      .eq("billing_month", billingMonth),
  ]);

  return NextResponse.json({
    household,
    bills: bills ?? [],
    payments: payments ?? [],
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    currency_symbol?: string;
    timezone?: string;
    name?: string;
  };

  const supabase = getSupabaseAdminClient();
  const invite_token = generateInviteToken();

  const { data: household, error } = await supabase
    .from("households")
    .insert({
      invite_token,
      name: body.name?.trim() || "Family Bills",
      currency_symbol: body.currency_symbol?.trim() || "$",
      timezone: body.timezone?.trim() || "Asia/Taipei",
    })
    .select("*")
    .single();

  if (error || !household) {
    return NextResponse.json({ error: "Failed to create household" }, { status: 500 });
  }

  return NextResponse.json({ household }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    invite_token?: string;
    currency_symbol?: string;
    timezone?: string;
    telegram_bot_token?: string | null;
    telegram_chat_id?: string | null;
    regenerate_invite?: boolean;
  };

  const token = body.invite_token?.trim();
  if (!token) {
    return NextResponse.json({ error: "Missing invite_token" }, { status: 400 });
  }

  const supabase = getSupabaseAdminClient();
  const updates: Record<string, unknown> = {};
  if (body.currency_symbol !== undefined) updates.currency_symbol = body.currency_symbol;
  if (body.timezone !== undefined) updates.timezone = body.timezone;
  if (body.telegram_bot_token !== undefined) updates.telegram_bot_token = body.telegram_bot_token;
  if (body.telegram_chat_id !== undefined) updates.telegram_chat_id = body.telegram_chat_id;
  if (body.regenerate_invite) updates.invite_token = generateInviteToken();

  const { data: household, error } = await supabase
    .from("households")
    .update(updates)
    .eq("invite_token", token)
    .select("*")
    .single();

  if (error || !household) {
    return NextResponse.json({ error: "Failed to update household" }, { status: 404 });
  }

  return NextResponse.json({ household });
}
