"use client";

import { useState } from "react";
import { Trash2, X } from "lucide-react";
import type { BillWithStatus } from "@/lib/types";
import type { Dictionary } from "@/lib/i18n";

interface DeleteBillModalProps {
  bill: BillWithStatus | null;
  currencySymbol: string;
  t: Dictionary;
  onClose: () => void;
  onConfirmDelete: (bill: BillWithStatus) => Promise<void>;
}

export function DeleteBillModal({
  bill,
  currencySymbol,
  t,
  onClose,
  onConfirmDelete,
}: DeleteBillModalProps) {
  const [deleting, setDeleting] = useState(false);

  if (!bill) return null;

  async function handleDelete() {
    if (!bill || deleting) return;
    setDeleting(true);
    try {
      await onConfirmDelete(bill);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-bill-title"
    >
      <div className="w-full max-w-md rounded-3xl border-2 border-[#B91C1C] bg-white p-5 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-xl bg-red-50 text-[#B91C1C]">
              <Trash2 className="w-6 h-6" />
            </span>
            <div>
              <h2 id="delete-bill-title" className="text-xl font-extrabold text-[#111827]">
                {bill.name}
              </h2>
              <p className="text-base font-medium text-[#4B5563]">
                {t.dueDayText(bill.due_day)}
                {bill.payment ? ` · ${currencySymbol}${bill.payment.amount_paid}` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#CBD5E1] flex items-center justify-center text-[#111827]"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-4">
          <p className="text-lg font-bold text-[#991B1B] leading-snug">{t.deleteWarning}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[56px] rounded-2xl border-2 border-[#CBD5E1] bg-white font-bold text-lg text-[#111827] active:scale-[0.98] transition"
          >
            {t.keepIt}
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="min-h-[56px] rounded-2xl bg-[#B91C1C] hover:bg-red-800 font-extrabold text-lg text-white active:scale-[0.98] transition"
          >
            {t.yesDelete}
          </button>
        </div>
      </div>
    </div>
  );
}
