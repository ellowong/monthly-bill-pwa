"use client";

import { useEffect, useState } from "react";
import { Mic, MicOff, X } from "lucide-react";
import type { Language } from "@/lib/types";
import type { Dictionary } from "@/lib/i18n";
import { parseVoiceBillInput } from "@/lib/voice-parser";
import { useVoiceInput } from "@/hooks/useVoiceInput";

interface AddEditBillModalProps {
  open: boolean;
  startWithVoice: boolean;
  language: Language;
  t: Dictionary;
  onClose: () => void;
  onSave: (data: { name: string; due_day: number; lead_days: number }) => Promise<void>;
}

export function AddEditBillModal({
  open,
  startWithVoice,
  language,
  t,
  onClose,
  onSave,
}: AddEditBillModalProps) {
  const [name, setName] = useState("");
  const [dueDay, setDueDay] = useState<number>(15);
  const [leadDays, setLeadDays] = useState<number>(3);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const voice = useVoiceInput(language, (spokenText) => {
    const parsed = parseVoiceBillInput(spokenText);
    if (parsed.name) setName(parsed.name);
    if (parsed.dueDay !== null) setDueDay(parsed.dueDay);
    setError(null);
  });

  useEffect(() => {
    if (open) {
      setName("");
      setDueDay(15);
      setLeadDays(3);
      setError(null);
      setSaving(false);
      if (startWithVoice) {
        voice.startListening();
      }
    } else {
      voice.stopListening();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, startWithVoice]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t.billNameRequired);
      return;
    }
    const clampedDay = Math.min(31, Math.max(1, Math.trunc(dueDay) || 1));
    const clampedLead = Math.min(14, Math.max(0, Math.trunc(leadDays) || 0));

    setSaving(true);
    try {
      await onSave({ name: trimmed, due_day: clampedDay, lead_days: clampedLead });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-3 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-bill-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border-2 border-[#CBD5E1] bg-white p-5 space-y-4 shadow-2xl my-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="add-bill-title" className="text-2xl font-extrabold text-[#111827]">
            {t.addModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#CBD5E1] flex items-center justify-center text-[#111827] hover:bg-slate-100"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Voice Input Box */}
        <div className="rounded-2xl border-2 border-[#1D4ED8] bg-[#EFF6FF] p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#1E3A8A]">
              {voice.isListening
                ? t.voiceListening
                : voice.isSupported
                ? t.voicePromptIdle
                : t.voiceUnsupported}
            </span>
            {voice.isSupported && (
              <button
                type="button"
                onClick={voice.isListening ? voice.stopListening : voice.startListening}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl font-bold text-sm flex items-center gap-1.5 shrink-0 transition ${
                  voice.isListening
                    ? "bg-[#B91C1C] text-white animate-pulse"
                    : "bg-[#1D4ED8] text-white"
                }`}
              >
                {voice.isListening ? (
                  <>
                    <MicOff className="w-4 h-4" />
                    <span>{t.voiceBtnStop}</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" />
                    <span>{t.voiceBtnStart}</span>
                  </>
                )}
              </button>
            )}
          </div>
          {voice.transcript && (
            <p className="text-sm font-semibold text-[#1E40AF]">
              &ldquo;{voice.transcript}&rdquo; — {t.voiceHint}
            </p>
          )}
        </div>

        {/* Quick Preset Chips */}
        <div className="space-y-1.5">
          <span className="block text-sm font-bold text-[#4B5563]">{t.quickPresetsLabel}</span>
          <div className="flex flex-wrap gap-2">
            {t.presets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setName(preset);
                  setError(null);
                }}
                className={`px-3.5 py-2 rounded-xl border-2 text-base font-bold transition ${
                  name === preset
                    ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                    : "border-[#CBD5E1] bg-[#FFFDF9] text-[#111827]"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="bill-name-input" className="block text-lg font-bold text-[#111827]">
            {t.billNameLabel}
          </label>
          <input
            id="bill-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder={t.billNamePlaceholder}
            className="w-full rounded-2xl border-2 border-[#CBD5E1] bg-[#FFFDF9] px-4 py-3 text-xl font-bold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
          />
          {error && <p className="text-base font-bold text-[#B91C1C]">{error}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="bill-day-input" className="block text-base font-bold text-[#111827]">
              {t.dueDayLabel}
            </label>
            <input
              id="bill-day-input"
              type="number"
              inputMode="numeric"
              min={1}
              max={31}
              value={dueDay}
              onChange={(e) => setDueDay(Number(e.target.value))}
              className="w-full rounded-2xl border-2 border-[#CBD5E1] bg-[#FFFDF9] px-4 py-3 text-2xl font-extrabold tabular-nums text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="bill-lead-input" className="block text-base font-bold text-[#111827]">
              {t.leadDaysLabel}
            </label>
            <input
              id="bill-lead-input"
              type="number"
              inputMode="numeric"
              min={0}
              max={14}
              value={leadDays}
              onChange={(e) => setLeadDays(Number(e.target.value))}
              className="w-full rounded-2xl border-2 border-[#CBD5E1] bg-[#FFFDF9] px-4 py-3 text-2xl font-extrabold tabular-nums text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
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
            disabled={saving}
            className="min-h-[56px] rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] font-extrabold text-lg text-white active:scale-[0.98] transition"
          >
            {t.saveBill}
          </button>
        </div>
      </form>
    </div>
  );
}
