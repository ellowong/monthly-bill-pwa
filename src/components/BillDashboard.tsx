"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Mic, Plus, Settings, Trash2 } from "lucide-react";
import type { Bill, BillWithStatus, Household, Language, PaymentRecord } from "@/lib/types";
import { DICTIONARY } from "@/lib/i18n";
import { computeBillStatus, getZonedDateParts } from "@/lib/date-rules";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { loadLocalHouseholdState, saveLocalHouseholdState } from "@/lib/local-store";
import { registerServiceWorker } from "@/lib/push-utils";
import { MarkPaidModal } from "./MarkPaidModal";
import { AddEditBillModal } from "./AddEditBillModal";
import { DeleteBillModal } from "./DeleteBillModal";
import { SettingsModal } from "./SettingsModal";

const FONT_STEPS = [17, 20, 23, 26];
const INVITE_STORAGE_KEY = "billcare_invite_token";
const LANG_STORAGE_KEY = "billcare_language";
const FONT_STORAGE_KEY = "billcare_font_idx";

interface UndoAction {
  message: string;
  restore: () => Promise<void>;
}

interface BillDashboardProps {
  cloudEnabled: boolean;
}

export function BillDashboard({ cloudEnabled }: BillDashboardProps) {
  const [language, setLanguage] = useState<Language>("en");
  const [fontIdx, setFontIdx] = useState<number>(1);
  const [tab, setTab] = useState<"due" | "paid">("due");
  const [loading, setLoading] = useState(true);

  const [household, setHousehold] = useState<Household | null>(null);
  const [bills, setBills] = useState<Bill[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addWithVoice, setAddWithVoice] = useState(false);
  const [payingBill, setPayingBill] = useState<BillWithStatus | null>(null);
  const [deletingBill, setDeletingBill] = useState<BillWithStatus | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [justPaidId, setJustPaidId] = useState<string | null>(null);

  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const t = DICTIONARY[language];
  const timezone = household?.timezone || "Asia/Taipei";
  const todayParts = useMemo(() => getZonedDateParts(new Date(), timezone), [timezone]);

  useEffect(() => {
    registerServiceWorker();
    const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (savedLang === "en" || savedLang === "zh-TW") {
      setLanguage(savedLang);
    }
    const savedFont = Number(window.localStorage.getItem(FONT_STORAGE_KEY));
    if (!Number.isNaN(savedFont) && savedFont >= 0 && savedFont < FONT_STEPS.length) {
      setFontIdx(savedFont);
    }
  }, []);

  const showUndoToast = useCallback((message: string, restore: () => Promise<void>) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoAction({ message, restore });
    undoTimerRef.current = setTimeout(() => {
      setUndoAction(null);
    }, 8000);
  }, []);

  const fetchCloudHousehold = useCallback(async (token: string) => {
    const res = await fetch(
      `/api/households?code=${encodeURIComponent(token)}&month=${encodeURIComponent(
        getZonedDateParts(new Date()).billingMonth
      )}`
    );
    if (!res.ok) return false;
    const payload = (await res.json()) as {
      household: Household;
      bills: Bill[];
      payments: PaymentRecord[];
    };
    setHousehold(payload.household);
    setBills(payload.bills);
    setPayments(payload.payments);
    window.localStorage.setItem(INVITE_STORAGE_KEY, payload.household.invite_token);
    return true;
  }, []);

  useEffect(() => {
    async function init() {
      setLoading(true);
      const urlParams = new URLSearchParams(window.location.search);
      const codeFromUrl = urlParams.get("code")?.trim();
      const storedCode = window.localStorage.getItem(INVITE_STORAGE_KEY)?.trim();
      const targetCode = codeFromUrl || storedCode || "";

      if (!cloudEnabled) {
        const local = loadLocalHouseholdState(targetCode || undefined);
        setHousehold(local.household);
        setBills(local.bills);
        setPayments(local.payments);
        setLoading(false);
        return;
      }

      if (targetCode) {
        const ok = await fetchCloudHousehold(targetCode);
        if (!ok && codeFromUrl) {
          setJoinError(t.invalidCode);
        }
      }
      setLoading(false);
    }
    init();
  }, [cloudEnabled, fetchCloudHousehold, t.invalidCode]);

  // Real-time family sync via Supabase Realtime when in cloud mode
  useEffect(() => {
    if (!cloudEnabled || !household) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`household-${household.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bills", filter: `household_id=eq.${household.id}` },
        () => {
          fetchCloudHousehold(household.invite_token);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "payment_records",
          filter: `household_id=eq.${household.id}`,
        },
        () => {
          fetchCloudHousehold(household.invite_token);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [cloudEnabled, household, fetchCloudHousehold]);

  const billsWithStatus: BillWithStatus[] = useMemo(() => {
    const paymentByBill = new Map<string, PaymentRecord>();
    for (const p of payments) {
      if (p.billing_month === todayParts.billingMonth) {
        paymentByBill.set(p.bill_id, p);
      }
    }
    return bills
      .filter((b) => b.is_active)
      .map((bill) => {
        const payment = paymentByBill.get(bill.id) ?? null;
        const { status, effectiveDueDay } = computeBillStatus(bill, payment !== null, todayParts);
        return { ...bill, status, effectiveDueDay, payment };
      })
      .sort((a, b) => a.effectiveDueDay - b.effectiveDueDay);
  }, [bills, payments, todayParts]);

  const dueBills = useMemo(
    () => billsWithStatus.filter((b) => b.status !== "paid" || b.id === justPaidId),
    [billsWithStatus, justPaidId]
  );
  const paidBills = useMemo(
    () => billsWithStatus.filter((b) => b.status === "paid"),
    [billsWithStatus]
  );

  const totalPaidAmount = useMemo(
    () => paidBills.reduce((sum, b) => sum + Number(b.payment?.amount_paid ?? 0), 0),
    [paidBills]
  );

  function toggleLanguage() {
    const next: Language = language === "en" ? "zh-TW" : "en";
    setLanguage(next);
    window.localStorage.setItem(LANG_STORAGE_KEY, next);
  }

  function stepFont(delta: number) {
    const next = Math.min(FONT_STEPS.length - 1, Math.max(0, fontIdx + delta));
    setFontIdx(next);
    window.localStorage.setItem(FONT_STORAGE_KEY, String(next));
  }

  async function handleCreateHousehold() {
    const res = await fetch("/api/households", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ timezone: "Asia/Taipei", currency_symbol: "$" }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { household: Household };
    window.localStorage.setItem(INVITE_STORAGE_KEY, data.household.invite_token);
    await fetchCloudHousehold(data.household.invite_token);
  }

  async function handleJoinHousehold(e: React.FormEvent) {
    e.preventDefault();
    setJoinError(null);
    let token = joinCode.trim();
    if (token.includes("code=")) {
      try {
        const parsedUrl = new URL(token);
        token = parsedUrl.searchParams.get("code")?.trim() || token;
      } catch {
        // Fallback to raw code
      }
    }
    if (!token) return;
    const ok = await fetchCloudHousehold(token);
    if (!ok) {
      setJoinError(t.invalidCode);
    }
  }

  async function handleAddBill(data: { name: string; due_day: number; lead_days: number }) {
    if (!household) return;

    if (!cloudEnabled) {
      const newBill: Bill = {
        id: crypto.randomUUID(),
        household_id: household.id,
        name: data.name,
        due_day: data.due_day,
        lead_days: data.lead_days,
        is_active: true,
        created_at: new Date().toISOString(),
      };
      const nextBills = [...bills, newBill];
      setBills(nextBills);
      saveLocalHouseholdState({ household, bills: nextBills, payments });
      setTab("due");
      return;
    }

    const res = await fetch("/api/bills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invite_token: household.invite_token, ...data }),
    });
    if (res.ok) {
      const { bill } = (await res.json()) as { bill: Bill };
      setBills((prev) => [...prev, bill]);
      setTab("due");
    }
  }

  async function handleConfirmPaid(bill: BillWithStatus, amountPaid: number, note: string) {
    if (!household) return;
    const currency = household.currency_symbol;

    if (!cloudEnabled) {
      const record: PaymentRecord = {
        id: crypto.randomUUID(),
        bill_id: bill.id,
        household_id: household.id,
        billing_month: todayParts.billingMonth,
        amount_paid: amountPaid,
        note,
        paid_at: new Date().toISOString(),
      };
      setPayingBill(null);
      setJustPaidId(bill.id);
      const prevPayments = payments;
      const nextPayments = [
        ...payments.filter(
          (p) => !(p.bill_id === bill.id && p.billing_month === todayParts.billingMonth)
        ),
        record,
      ];
      setPayments(nextPayments);
      saveLocalHouseholdState({ household, bills, payments: nextPayments });

      setTimeout(() => setJustPaidId(null), 500);
      showUndoToast(t.paidToast(bill.name, `${currency}${amountPaid}`), async () => {
        setPayments(prevPayments);
        saveLocalHouseholdState({ household, bills, payments: prevPayments });
      });
      return;
    }

    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invite_token: household.invite_token,
        bill_id: bill.id,
        billing_month: todayParts.billingMonth,
        amount_paid: amountPaid,
        note,
      }),
    });
    if (!res.ok) throw new Error("Failed to save payment");
    const { payment } = (await res.json()) as { payment: PaymentRecord };

    setPayingBill(null);
    setJustPaidId(bill.id);
    setPayments((prev) => [
      ...prev.filter(
        (p) => !(p.bill_id === bill.id && p.billing_month === todayParts.billingMonth)
      ),
      payment,
    ]);

    setTimeout(() => setJustPaidId(null), 500);
    showUndoToast(t.paidToast(bill.name, `${currency}${amountPaid}`), async () => {
      await fetch(
        `/api/payments?id=${encodeURIComponent(payment.id)}&code=${encodeURIComponent(
          household.invite_token
        )}`,
        { method: "DELETE" }
      );
      setPayments((prev) => prev.filter((p) => p.id !== payment.id));
    });
  }

  async function handleConfirmDelete(bill: BillWithStatus) {
    if (!household) return;

    if (!cloudEnabled) {
      const prevBills = bills;
      const prevPayments = payments;
      const nextBills = bills.filter((b) => b.id !== bill.id);
      const nextPayments = payments.filter((p) => p.bill_id !== bill.id);
      setBills(nextBills);
      setPayments(nextPayments);
      saveLocalHouseholdState({ household, bills: nextBills, payments: nextPayments });
      setDeletingBill(null);

      showUndoToast(t.deletedToast(bill.name), async () => {
        setBills(prevBills);
        setPayments(prevPayments);
        saveLocalHouseholdState({ household, bills: prevBills, payments: prevPayments });
      });
      return;
    }

    const res = await fetch(
      `/api/bills?id=${encodeURIComponent(bill.id)}&code=${encodeURIComponent(
        household.invite_token
      )}`,
      { method: "DELETE" }
    );
    if (!res.ok) return;

    const deletedPayment = bill.payment;
    setBills((prev) => prev.filter((b) => b.id !== bill.id));
    setPayments((prev) => prev.filter((p) => p.bill_id !== bill.id));
    setDeletingBill(null);

    showUndoToast(t.deletedToast(bill.name), async () => {
      const restoreRes = await fetch("/api/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invite_token: household.invite_token,
          name: bill.name,
          due_day: bill.due_day,
          lead_days: bill.lead_days,
        }),
      });
      if (restoreRes.ok) {
        const { bill: restoredBill } = (await restoreRes.json()) as { bill: Bill };
        setBills((prev) => [...prev, restoredBill]);
        if (deletedPayment) {
          const payRes = await fetch("/api/payments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              invite_token: household.invite_token,
              bill_id: restoredBill.id,
              billing_month: deletedPayment.billing_month,
              amount_paid: deletedPayment.amount_paid,
              note: deletedPayment.note,
            }),
          });
          if (payRes.ok) {
            const { payment: restoredPayment } = (await payRes.json()) as {
              payment: PaymentRecord;
            };
            setPayments((prev) => [...prev, restoredPayment]);
          }
        }
      }
    });
  }

  async function handleSaveSettings(updates: {
    currency_symbol: string;
    timezone: string;
    telegram_bot_token: string | null;
    telegram_chat_id: string | null;
  }) {
    if (!household) return;
    if (!cloudEnabled) {
      const nextHousehold = { ...household, ...updates };
      setHousehold(nextHousehold);
      saveLocalHouseholdState({ household: nextHousehold, bills, payments });
      return;
    }

    const res = await fetch("/api/households", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invite_token: household.invite_token, ...updates }),
    });
    if (res.ok) {
      const { household: updated } = (await res.json()) as { household: Household };
      setHousehold(updated);
    }
  }

  async function handleRegenerateInvite() {
    if (!household || !cloudEnabled) return;
    const res = await fetch("/api/households", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invite_token: household.invite_token, regenerate_invite: true }),
    });
    if (res.ok) {
      const { household: updated } = (await res.json()) as { household: Household };
      setHousehold(updated);
      window.localStorage.setItem(INVITE_STORAGE_KEY, updated.invite_token);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-xl font-bold text-[#4B5563]">
        ...
      </div>
    );
  }

  // Cloud onboarding screen when no invite link has been linked yet
  if (!household && cloudEnabled) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border-2 border-[#CBD5E1] bg-white p-6 space-y-6 shadow-lg">
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="px-4 py-2 rounded-xl bg-[#1D4ED8] text-white font-bold text-base"
            >
              {t.langToggle}
            </button>
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold text-[#111827]">{t.welcomeTitle}</h1>
            <p className="text-lg text-[#4B5563] leading-relaxed">{t.welcomeDesc}</p>
          </div>
          <button
            type="button"
            onClick={handleCreateHousehold}
            className="w-full min-h-[58px] rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-extrabold text-xl active:scale-[0.98] transition"
          >
            {t.createFamilyBtn}
          </button>
          <form onSubmit={handleJoinHousehold} className="space-y-3 pt-2 border-t border-[#CBD5E1]">
            <label className="block text-base font-bold text-[#111827]">{t.orJoinTitle}</label>
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder={t.joinCodePlaceholder}
              className="w-full rounded-2xl border-2 border-[#CBD5E1] bg-[#FFFDF9] px-4 py-3 text-lg"
            />
            {joinError && <p className="text-base font-bold text-[#B91C1C]">{joinError}</p>}
            <button
              type="submit"
              className="w-full min-h-[54px] rounded-2xl border-2 border-[#1D4ED8] text-[#1D4ED8] font-extrabold text-lg bg-white"
            >
              {t.joinFamilyBtn}
            </button>
          </form>
        </div>
      </main>
    );
  }

  if (!household) return null;

  const totalCount = billsWithStatus.length;
  const paidCount = paidBills.length;
  const unpaidCount = totalCount - paidCount;
  const visibleBills = tab === "due" ? dueBills : paidBills;

  function renderStatusBadge(bill: BillWithStatus) {
    if (bill.status === "paid") {
      return (
        <span className="px-3 py-1 rounded-full border-2 border-[#15803D] bg-green-50 text-[#15803D] font-extrabold text-[0.78em]">
          {t.paidBadge}
        </span>
      );
    }
    if (bill.status === "overdue") {
      return (
        <span className="px-3 py-1 rounded-full border-2 border-[#B91C1C] bg-red-50 text-[#B91C1C] font-extrabold text-[0.78em]">
          {t.overdueBadge}
        </span>
      );
    }
    if (bill.status === "due_today") {
      return (
        <span className="px-3 py-1 rounded-full border-2 border-[#C2410C] bg-orange-50 text-[#C2410C] font-extrabold text-[0.78em]">
          {t.dueTodayBadge}
        </span>
      );
    }
    if (bill.status === "due_soon") {
      return (
        <span className="px-3 py-1 rounded-full border-2 border-[#B45309] bg-amber-50 text-[#B45309] font-extrabold text-[0.78em]">
          {t.dueSoonBadge}
        </span>
      );
    }
    return (
      <span className="px-3 py-1 rounded-full border-2 border-[#4B5563] bg-slate-50 text-[#374151] font-extrabold text-[0.78em]">
        {t.upcomingBadge}
      </span>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <div className="max-w-lg mx-auto bg-white sm:my-4 sm:rounded-3xl sm:border-2 sm:border-[#CBD5E1] sm:shadow-lg overflow-hidden">
        {/* Top Header */}
        <header className="px-4 py-3.5 border-b-2 border-[#E2E8F0] flex items-center justify-between gap-2 bg-white sticky top-0 z-20">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#111827] truncate">
              {t.appTitle}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-[#4B5563] truncate">
              {cloudEnabled ? `🔗 ${t.familySynced}` : `📱 ${t.localMode}`} · {todayParts.billingMonth}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => stepFont(-1)}
              disabled={fontIdx === 0}
              aria-label="Decrease text size"
              className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl border-2 border-[#CBD5E1] font-extrabold text-sm text-[#111827] disabled:opacity-35 active:scale-95 transition"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => stepFont(1)}
              disabled={fontIdx === FONT_STEPS.length - 1}
              aria-label="Increase text size"
              className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl border-2 border-[#CBD5E1] font-extrabold text-sm text-[#111827] disabled:opacity-35 active:scale-95 transition"
            >
              A+
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              className="min-h-[44px] px-3 rounded-xl bg-[#1D4ED8] text-white font-extrabold text-sm active:scale-95 transition"
            >
              {t.langToggle}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={t.settingsTitle}
              className="min-w-[44px] min-h-[44px] rounded-xl border-2 border-[#CBD5E1] flex items-center justify-center text-[#111827] active:scale-95 transition"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Main Scalable Body */}
        <main className="p-4 space-y-4" style={{ fontSize: `${FONT_STEPS[fontIdx]}px` }}>
          {/* #7 Month at a Glance */}
          <section className="rounded-2xl border-2 border-[#CBD5E1] bg-[#FFFDF9] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold uppercase tracking-wide text-[#4B5563] text-[0.76em]">
                {t.monthAtGlance}
              </span>
              <span
                className={`text-sm px-3 py-1 rounded-full border font-bold ${
                  totalCount > 0 && unpaidCount === 0
                    ? "border-[#15803D] bg-green-50 text-[#15803D]"
                    : "border-[#CBD5E1] bg-white text-[#111827]"
                }`}
              >
                {totalCount > 0 && unpaidCount === 0 ? t.allPaidBadge : t.unpaidBadge(unpaidCount)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border-2 border-[#E2E8F0] bg-white p-3">
                <div className="font-bold text-[#4B5563] text-[0.78em]">{t.tasksPaid}</div>
                <div
                  className={`font-extrabold tabular-nums text-[1.5em] ${
                    totalCount > 0 && unpaidCount === 0 ? "text-[#15803D]" : "text-[#B45309]"
                  }`}
                >
                  {paidCount}/{totalCount}
                </div>
              </div>
              <div className="rounded-xl border-2 border-[#E2E8F0] bg-white p-3">
                <div className="font-bold text-[#4B5563] text-[0.78em]">{t.alreadyPaid}</div>
                <div className="font-extrabold tabular-nums text-[#15803D] text-[1.5em]">
                  {household.currency_symbol}
                  {totalPaidAmount % 1 === 0 ? totalPaidAmount : totalPaidAmount.toFixed(2)}
                </div>
              </div>
            </div>
          </section>

          {/* Add & Voice Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setAddWithVoice(false);
                setAddOpen(true);
              }}
              className="min-h-[56px] rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-extrabold px-3 py-3 flex items-center justify-center gap-2 text-[0.95em] active:scale-[0.98] transition"
            >
              <Plus className="w-6 h-6 shrink-0" />
              <span>{t.addBill}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAddWithVoice(true);
                setAddOpen(true);
              }}
              className="min-h-[56px] rounded-2xl border-2 border-[#1D4ED8] bg-white text-[#1D4ED8] font-extrabold px-3 py-3 flex items-center justify-center gap-2 text-[0.95em] active:scale-[0.98] transition"
            >
              <Mic className="w-6 h-6 shrink-0" />
              <span>{t.speakBill}</span>
            </button>
          </div>

          {/* To Pay / Paid Tabs */}
          <div className="grid grid-cols-2 rounded-2xl border-2 border-[#CBD5E1] bg-[#FFFDF9] p-1 gap-1">
            <button
              type="button"
              onClick={() => setTab("due")}
              className={`min-h-[48px] rounded-xl font-extrabold text-[0.92em] transition ${
                tab === "due"
                  ? "bg-white text-[#111827] shadow border border-[#CBD5E1]"
                  : "text-[#4B5563]"
              }`}
            >
              {t.toPayTab(dueBills.length)}
            </button>
            <button
              type="button"
              onClick={() => setTab("paid")}
              className={`min-h-[48px] rounded-xl font-extrabold text-[0.92em] transition ${
                tab === "paid"
                  ? "bg-white text-[#111827] shadow border border-[#CBD5E1]"
                  : "text-[#4B5563]"
              }`}
            >
              {t.paidTab(paidBills.length)}
            </button>
          </div>

          {/* Bill Cards */}
          <div className="space-y-3">
            {visibleBills.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-[#FFFDF9] p-6 text-center space-y-1.5">
                <p className="font-extrabold text-[#111827] text-[1.05em]">
                  {tab === "due" ? t.noDueBillsTitle : t.noPaidBillsTitle}
                </p>
                <p className="text-[#4B5563] text-[0.85em]">
                  {tab === "due" ? t.noDueBillsDesc : t.noPaidBillsDesc}
                </p>
              </div>
            ) : (
              visibleBills.map((bill) => {
                const isJustPaid = bill.id === justPaidId;
                const isPaidCard = bill.status === "paid" && !isJustPaid;
                return (
                  <article
                    key={bill.id}
                    className={`rounded-2xl border-2 p-4 space-y-3 transition-colors duration-300 ${
                      isJustPaid
                        ? "border-[#15803D] bg-green-50/40"
                        : "border-[#CBD5E1] bg-[#FFFDF9]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      {renderStatusBadge(bill)}
                      <div className="flex items-center gap-2">
                        {isPaidCard && bill.payment && (
                          <span className="font-extrabold tabular-nums text-[#15803D] text-[1.25em]">
                            {household.currency_symbol}
                            {bill.payment.amount_paid}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeletingBill(bill)}
                          aria-label={t.deleteAria}
                          title={t.deleteAria}
                          className="min-w-[44px] min-h-[44px] rounded-xl border-2 border-red-200 bg-white text-[#B91C1C] flex items-center justify-center hover:bg-red-50 active:scale-95 transition"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <h2 className="font-extrabold text-[#111827] leading-snug text-[1.18em]">
                        {bill.name}
                      </h2>
                      <p className="font-semibold text-[#4B5563] mt-0.5 text-[0.85em]">
                        {t.dueDayText(bill.effectiveDueDay)}
                      </p>
                      {bill.payment?.note && (
                        <p className="mt-1.5 text-[#374151] font-medium text-[0.82em]">
                          📝 {t.notePrefix} {bill.payment.note}
                        </p>
                      )}
                    </div>

                    {(!isPaidCard || isJustPaid) && (
                      <button
                        type="button"
                        onClick={() => !isJustPaid && setPayingBill(bill)}
                        className={`w-full min-h-[56px] rounded-2xl font-extrabold px-4 py-3 flex items-center justify-center gap-2 text-[1em] transition-all duration-300 active:scale-[0.98] ${
                          isJustPaid
                            ? "bg-[#15803D] text-white scale-[1.01]"
                            : "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                        }`}
                      >
                        <Check className="w-6 h-6 shrink-0" />
                        <span>{isJustPaid ? t.paidBadge : t.markPaid}</span>
                      </button>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <MarkPaidModal
        bill={payingBill}
        currencySymbol={household.currency_symbol}
        t={t}
        onClose={() => setPayingBill(null)}
        onConfirm={handleConfirmPaid}
      />

      <AddEditBillModal
        open={addOpen}
        startWithVoice={addWithVoice}
        language={language}
        t={t}
        onClose={() => setAddOpen(false)}
        onSave={handleAddBill}
      />

      <DeleteBillModal
        bill={deletingBill}
        currencySymbol={household.currency_symbol}
        t={t}
        onClose={() => setDeletingBill(null)}
        onConfirmDelete={handleConfirmDelete}
      />

      <SettingsModal
        open={settingsOpen}
        household={household}
        cloudEnabled={cloudEnabled}
        language={language}
        t={t}
        onClose={() => setSettingsOpen(false)}
        onSaveSettings={handleSaveSettings}
        onRegenerateInvite={handleRegenerateInvite}
      />

      {/* #3 Instant Undo Toast */}
      {undoAction && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md rounded-2xl bg-[#111827] text-white px-4 py-3.5 shadow-2xl flex items-center justify-between gap-3">
          <span className="font-bold text-base">{undoAction.message}</span>
          <button
            type="button"
            onClick={async () => {
              const fn = undoAction.restore;
              setUndoAction(null);
              if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
              await fn();
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#3B82F6] text-white font-extrabold text-sm shrink-0"
          >
            {t.undo}
          </button>
        </div>
      )}
    </div>
  );
}
