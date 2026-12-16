"use client";

import { useEffect, useState } from "react";
import { X, Check } from "lucide-react";
import type { BillWithStatus } from "@/lib/types";
import type { Dictionary } from "@/lib/i18n";

interface MarkPaidModalProps {
  bill: BillWithStatus | null;
  currencySymbol: string;
  t: Dictionary;
  onClose: () => void;
  onConfirm: (bill: BillWithStatus, amountPaid: number, note: string) => Promise<void>;
}

export function MarkPaidModal({
  bill,
  currencySymbol,
  t,
  onClose,
  onConfirm,
}: MarkPaidModalProps) {
  const [amountInput, setAmountInput] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isConfirmedGreen, setIsConfirmedGreen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (bill) {
      setAmountInput("");
      setNoteInput("");
      setError(null);
      setIsConfirmedGreen(false);
      setSubmitting(false);
    }
  }, [bill]);

  if (!bill) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!bill || submitting) return;

    const trimmed = amountInput.trim();
    const parsed = Number(trimmed);
    if (trimmed === "" || Number.isNaN(parsed) || parsed < 0) {
      setError(t.payAmountError);
      return;
    }

    setError(null);
    setSubmitting(true);
    setIsConfirmedGreen(true);

    try {
      await onConfirm(bill, Math.round(parsed * 100) / 100, noteInput.trim());
    } catch {
      setIsConfirmedGreen(false);
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mark-paid-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border-2 border-[#CBD5E1] bg-white p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="mark-paid-title" className="text-2xl font-extrabold text-[#111827]">
              {t.payModalTitle}
            </h2>
            <p className="text-lg font-bold text-[#1D4ED8] mt-0.5">{bill.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#CBD5E1] flex items-center justify-center text-[#111827] hover:bg-slate-100"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-2">
          <label htmlFor="paid-amount-field" className="block text-lg font-bold text-[#111827]">
            {t.payModalPrompt}
          </label>
          <div className="flex items-center rounded-2xl border-2 border-[#1D4ED8] bg-[#FFFDF9] px-4 py-2 focus-within:ring-4 focus-within:ring-blue-200">
            <span className="text-2xl font-extrabold text-[#4B5563] mr-2 select-none">
              {currencySymbol}
            </span>
            <input
              id="paid-amount-field"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              autoFocus
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="0"
              className="w-full bg-transparent py-2 text-3xl font-extrabold tabular-nums text-[#111827] focus:outline-none"
            />
          </div>
          {error && <p className="text-base font-bold text-[#B91C1C]">{error}</p>}
        </div>

        <div className="space-y-2">
          <label htmlFor="paid-note-field" className="block text-base font-bold text-[#111827]">
            {t.payNoteLabel}
          </label>
          <input
            id="paid-note-field"
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder={t.payNotePlaceholder}
            className="w-full rounded-2xl border-2 border-[#CBD5E1] bg-[#FFFDF9] px-4 py-3 text-lg text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[56px] rounded-2xl border-2 border-[#CBD5E1] bg-white font-bold text-lg text-[#111827] active:scale-[0.98] transition"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={`min-h-[56px] rounded-2xl font-extrabold text-lg text-white flex items-center justify-center gap-2 transition-colors duration-300 active:scale-[0.98] ${
              isConfirmedGreen ? "bg-[#15803D]" : "bg-[#1D4ED8] hover:bg-[#1E40AF]"
            }`}
          >
            <Check className="w-5 h-5" />
            <span>{t.confirmPaid}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
