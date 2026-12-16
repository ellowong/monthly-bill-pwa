"use client";

import type { Bill, Household, PaymentRecord } from "./types";

const LOCAL_DATA_KEY = "billcare_local_state_v1";

export interface LocalHouseholdState {
  household: Household;
  bills: Bill[];
  payments: PaymentRecord[];
}

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function loadLocalHouseholdState(inviteToken?: string): LocalHouseholdState {
  if (typeof window !== "undefined") {
    const raw = window.localStorage.getItem(LOCAL_DATA_KEY);
    if (raw) {
      try {
        return JSON.parse(raw) as LocalHouseholdState;
      } catch {
        // Fall through to default initialization
      }
    }
  }

  const householdId = createId();
  const initial: LocalHouseholdState = {
    household: {
      id: householdId,
      invite_token: inviteToken || createId().slice(0, 10),
      name: "Family Bills",
      currency_symbol: "$",
      timezone: "Asia/Taipei",
      telegram_bot_token: null,
      telegram_chat_id: null,
      created_at: new Date().toISOString(),
    },
    bills: [],
    payments: [],
  };
  saveLocalHouseholdState(initial);
  return initial;
}

export function saveLocalHouseholdState(state: LocalHouseholdState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(state));
}
