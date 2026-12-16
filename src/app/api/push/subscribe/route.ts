import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    invite_token?: string;
    role?: "elderly" | "family";
    lang?: "en" | "zh-TW";
    subscription?: {
      endpoint?: string;
      keys?: { p256dh?: string; auth?: string };
    };
  };

  const token = body.invite_token?.trim();
  const sub = body.subscription;
  if (!token || !sub?.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) {
    return NextResponse.json({ error: "Invalid subscription payload" }, { status: 400 });
  }

  const supabase = getSupabaseAdminClient();
  const { data: household } = await supabase
    .from("households")
    .select("id")
    .eq("invite_token", token)
    .single();

  if (!household) {
    return NextResponse.json({ error: "Household not found" }, { status: 404 });
  }

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      household_id: household.id,
      role: body.role === "elderly" ? "elderly" : "family",
      lang: body.lang === "zh-TW" ? "zh-TW" : "en",
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
    },
    { onConflict: "endpoint" }
  );

  if (error) {
    return NextResponse.json({ error: "Failed to save subscription" }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
