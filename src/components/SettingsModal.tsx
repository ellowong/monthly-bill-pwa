"use client";

import { useEffect, useState } from "react";
import { Bell, Copy, RefreshCw, Send, X } from "lucide-react";
import type { Household, Language } from "@/lib/types";
import type { Dictionary } from "@/lib/i18n";
import { subscribeBrowserToPush } from "@/lib/push-utils";

interface SettingsModalProps {
  open: boolean;
  household: Household;
  cloudEnabled: boolean;
  language: Language;
  t: Dictionary;
  onClose: () => void;
  onSaveSettings: (updates: {
    currency_symbol: string;
    timezone: string;
    telegram_bot_token: string | null;
    telegram_chat_id: string | null;
  }) => Promise<void>;
  onRegenerateInvite: () => Promise<void>;
}

const CURRENCY_OPTIONS = ["$", "NT$", "HK$", "RM", "S$", "€", "£", "¥"];
const TIMEZONE_OPTIONS = [
  "Asia/Taipei",
  "Asia/Singapore",
  "Asia/Kuala_Lumpur",
  "Asia/Hong_Kong",
  "Asia/Tokyo",
  "America/Los_Angeles",
  "America/New_York",
  "Europe/London",
];

export function SettingsModal({
  open,
  household,
  cloudEnabled,
  language,
  t,
  onClose,
  onSaveSettings,
  onRegenerateInvite,
}: SettingsModalProps) {
  const [currency, setCurrency] = useState(household.currency_symbol);
  const [timezone, setTimezone] = useState(household.timezone);
  const [botToken, setBotToken] = useState(household.telegram_bot_token || "");
  const [chatId, setChatId] = useState(household.telegram_chat_id || "");
  const [role, setRole] = useState<"elderly" | "family">("elderly");
  const [copied, setCopied] = useState(false);
  const [pushDone, setPushDone] = useState(false);
  const [testSent, setTestSent] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setCurrency(household.currency_symbol);
      setTimezone(household.timezone);
      setBotToken(household.telegram_bot_token || "");
      setChatId(household.telegram_chat_id || "");
      setCopied(false);
      setTestSent(false);
    }
  }, [open, household]);

  if (!open) return null;

  const inviteUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/?code=${encodeURIComponent(household.invite_token)}`
      : `/?code=${household.invite_token}`;

  async function handleCopy() {
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function handleEnablePush() {
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey) {
      alert("VAPID public key is not configured yet.");
      return;
    }
    const sub = await subscribeBrowserToPush(vapidKey);
    if (!sub || !sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) return;

    await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invite_token: household.invite_token,
        role,
        lang: language,
        subscription: sub,
      }),
    });
    setPushDone(true);
  }

  async function handleTestTelegram() {
    if (!botToken.trim() || !chatId.trim()) return;
    const res = await fetch("/api/telegram/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bot_token: botToken.trim(),
        chat_id: chatId.trim(),
        lang: language,
      }),
    });
    if (res.ok) {
      setTestSent(true);
      setTimeout(() => setTestSent(false), 3000);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        currency_symbol: currency,
        timezone,
        telegram_bot_token: botToken.trim() || null,
        telegram_chat_id: chatId.trim() || null,
      });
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
      aria-labelledby="settings-title"
    >
      <form
        onSubmit={handleSave}
        className="w-full max-w-md rounded-3xl border-2 border-[#CBD5E1] bg-white p-5 space-y-4 shadow-2xl my-auto max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="settings-title" className="text-2xl font-extrabold text-[#111827]">
            {t.settingsTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-w-[44px] min-h-[44px] rounded-xl border border-[#CBD5E1] flex items-center justify-center text-[#111827]"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Family Invite Link */}
        {cloudEnabled && (
          <div className="rounded-2xl border-2 border-[#CBD5E1] bg-[#FFFDF9] p-3.5 space-y-2.5">
            <div className="text-base font-bold text-[#111827]">{t.inviteLinkLabel}</div>
            <div className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-mono break-all text-[#374151]">
              {inviteUrl}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[46px] rounded-xl bg-[#1D4ED8] text-white font-bold text-sm flex items-center justify-center gap-1.5"
              >
                <Copy className="w-4 h-4" />
                <span>{copied ? t.copied : t.copyLink}</span>
              </button>
              <button
                type="button"
                onClick={onRegenerateInvite}
                className="min-h-[46px] rounded-xl border border-[#CBD5E1] bg-white text-[#111827] font-bold text-sm flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{t.regenerateLink}</span>
              </button>
            </div>
          </div>
        )}

        {/* Currency & Timezone */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-sm font-bold text-[#111827]">{t.currencyLabel}</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full rounded-xl border-2 border-[#CBD5E1] bg-[#FFFDF9] px-3 py-3 text-lg font-bold text-[#111827]"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-bold text-[#111827]">{t.timezoneLabel}</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full rounded-xl border-2 border-[#CBD5E1] bg-[#FFFDF9] px-3 py-3 text-base font-bold text-[#111827]"
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Web Push Setup */}
        {cloudEnabled && (
          <div className="rounded-2xl border-2 border-[#CBD5E1] bg-[#FFFDF9] p-3.5 space-y-2.5">
            <div className="text-base font-bold text-[#111827]">{t.pushSectionTitle}</div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[#4B5563]">{t.roleLabel}</span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as "elderly" | "family")}
                className="rounded-xl border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm font-bold"
              >
                <option value="elderly">{t.roleElderly}</option>
                <option value="family">{t.roleFamily}</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleEnablePush}
              className={`w-full min-h-[48px] rounded-xl font-bold text-base flex items-center justify-center gap-2 ${
                pushDone
                  ? "bg-[#15803D] text-white"
                  : "border-2 border-[#1D4ED8] text-[#1D4ED8] bg-white"
              }`}
            >
              <Bell className="w-5 h-5" />
              <span>{pushDone ? t.pushEnabledText : t.pushEnableBtn}</span>
            </button>
            <p className="text-xs text-[#4B5563] leading-relaxed">{t.pushIosHint}</p>
          </div>
        )}

        {/* Telegram Optional Alerts */}
        {cloudEnabled && (
          <div className="rounded-2xl border-2 border-[#CBD5E1] bg-[#FFFDF9] p-3.5 space-y-2.5">
            <div className="text-base font-bold text-[#111827]">{t.telegramTitle}</div>
            <input
              type="text"
              value={botToken}
              onChange={(e) => setBotToken(e.target.value)}
              placeholder={t.telegramBotLabel}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm font-mono"
            />
            <input
              type="text"
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
              placeholder={t.telegramChatLabel}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm font-mono"
            />
            {botToken.trim() && chatId.trim() && (
              <button
                type="button"
                onClick={handleTestTelegram}
                className="w-full min-h-[44px] rounded-xl border border-[#1D4ED8] text-[#1D4ED8] font-bold text-sm flex items-center justify-center gap-1.5 bg-white"
              >
                <Send className="w-4 h-4" />
                <span>{testSent ? t.telegramTestSent : t.telegramTestBtn}</span>
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[54px] rounded-2xl border-2 border-[#CBD5E1] bg-white font-bold text-lg text-[#111827]"
          >
            {t.close}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[54px] rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] font-extrabold text-lg text-white"
          >
            {t.saveSettings}
          </button>
        </div>
      </form>
    </div>
  );
}
