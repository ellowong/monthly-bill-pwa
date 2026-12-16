import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    invite_token?: string;
    bill_id?: string;
    billing_month?: string;
    amount_paid?: number;
    note?: string;
  };

  const token = body.invite_token?.trim();
  const billId = body.bill_id?.trim();
  const billingMonth = body.billing_month?.trim();
  const amountPaid = Number(body.amount_paid);
  const note = body.note?.trim() ?? "";

  if (
    !token ||
    !billId ||
    !billingMonth ||
    !/^\d{4}-\d{2}$/.test(billingMonth) ||
    Number.isNaN(amountPaid) ||
    amountPaid < 0
  ) {
    return NextResponse.json({ error: "Invalid payment payload" }, { status: 400 });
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

  const { data: payment, error } = await supabase
    .from("payment_records")
    .upsert(
      {
        bill_id: billId,
        household_id: household.id,
        billing_month: billingMonth,
        amount_paid: Math.round(amountPaid * 100) / 100,
        note,
        paid_at: new Date().toISOString(),
      },
      { onConflict: "bill_id,billing_month" }
    )
    .select("*")
    .single();

  if (error || !payment) {
    return NextResponse.json({ error: "Failed to save payment" }, { status: 500 });
  }

  return NextResponse.json({ payment }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const paymentId = req.nextUrl.searchParams.get("id")?.trim();
  const token = req.nextUrl.searchParams.get("code")?.trim();

  if (!paymentId || !token) {
    return NextResponse.json({ error: "Missing payment id or invite code" }, { status: 400 });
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
    .from("payment_records")
    .delete()
    .eq("id", paymentId)
    .eq("household_id", household.id);

  if (error) {
    return NextResponse.json({ error: "Failed to undo payment" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
