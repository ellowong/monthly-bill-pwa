export type Language = "en" | "zh-TW";

export type BillStatus = "paid" | "overdue" | "due_today" | "due_soon" | "upcoming";

export type AlertType = "upcoming" | "due_today" | "overdue";

export interface Household {
  id: string;
  invite_token: string;
  name: string;
  currency_symbol: string;
  timezone: string;
  telegram_bot_token: string | null;
  telegram_chat_id: string | null;
  created_at: string;
}

export interface Bill {
  id: string;
  household_id: string;
  name: string;
  due_day: number;
  lead_days: number;
  is_active: boolean;
  created_at: string;
}

export interface PaymentRecord {
  id: string;
  bill_id: string;
  household_id: string;
  billing_month: string;
  amount_paid: number;
  note: string;
  paid_at: string;
}

export interface BillWithStatus extends Bill {
  status: BillStatus;
  effectiveDueDay: number;
  payment: PaymentRecord | null;
}
