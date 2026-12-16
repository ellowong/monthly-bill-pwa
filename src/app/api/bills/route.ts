import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    invite_token?: string;
    name?: string;
    due_day?: number;
    lead_days?: number;
  };

  const token = body.invite_token?.trim();
  const name = body.name?.trim();
  const dueDay = Number(body.due_day);
  const leadDays = body.lead_days !== undefined ? Number(body.lead_days) : 3;

  if (!token || !name || Number.isNaN(dueDay) || dueDay < 1 || dueDay > 31) {
    return NextResponse.json({ error: "Invalid bill payload" }, { status: 400 });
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

  const { data: bill, error } = await supabase
    .from("bills")
    .insert({
      household_id: household.id,
      name,
      due_day: Math.trunc(dueDay),
      lead_days: Math.min(14, Math.max(0, Math.trunc(leadDays) || 0)),
      is_active: true,
    })
    .select("*")
    .single();

  if (error || !bill) {
    return NextResponse.json({ error: "Failed to create bill" }, { status: 500 });
  }

  return NextResponse.json({ bill }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const billId = req.nextUrl.searchParams.get("id")?.trim();
  const token = req.nextUrl.searchParams.get("code")?.trim();

  if (!billId || !token) {
    return NextResponse.json({ error: "Missing bill id or invite code" }, { status: 400 });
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

  const { error } = await supabase
    .from("bills")
    .delete()
    .eq("id", billId)
    .eq("household_id", household.id);

  if (error) {
    return NextResponse.json({ error: "Failed to delete bill" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
