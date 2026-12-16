import type { Language } from "./types";

export interface Dictionary {
  appTitle: string;
  familySynced: string;
  localMode: string;
  langToggle: string;
  monthAtGlance: string;
  tasksPaid: string;
  alreadyPaid: string;
  unpaidBadge: (n: number) => string;
  allPaidBadge: string;
  addBill: string;
  speakBill: string;
  toPayTab: (n: number) => string;
  paidTab: (n: number) => string;
  overdueBadge: string;
  dueTodayBadge: string;
  dueSoonBadge: string;
  upcomingBadge: string;
  paidBadge: string;
  dueDayText: (day: number) => string;
  markPaid: string;
  deleteAria: string;
  noDueBillsTitle: string;
  noDueBillsDesc: string;
  noPaidBillsTitle: string;
  noPaidBillsDesc: string;
  // Mark Paid modal
  payModalTitle: string;
  payModalPrompt: string;
  payAmountError: string;
  payNoteLabel: string;
  payNotePlaceholder: string;
  cancel: string;
  confirmPaid: string;
  // Add / Voice modal
  addModalTitle: string;
  editModalTitle: string;
  voicePromptIdle: string;
  voiceListening: string;
  voiceUnsupported: string;
  voiceBtnStart: string;
  voiceBtnStop: string;
  voiceHint: string;
  quickPresetsLabel: string;
  presets: string[];
  billNameLabel: string;
  billNamePlaceholder: string;
  billNameRequired: string;
  dueDayLabel: string;
  leadDaysLabel: string;
  saveBill: string;
  // Delete modal
  deleteModalTitle: string;
  deleteWarning: string;
  keepIt: string;
  yesDelete: string;
  // Toast / Undo
  paidToast: (name: string, formattedAmount: string) => string;
  deletedToast: (name: string) => string;
  undo: string;
  notePrefix: string;
  // Onboarding
  welcomeTitle: string;
  welcomeDesc: string;
  createFamilyBtn: string;
  orJoinTitle: string;
  joinCodePlaceholder: string;
  joinFamilyBtn: string;
  invalidCode: string;
  // Settings
  settingsTitle: string;
  inviteLinkLabel: string;
  copyLink: string;
  copied: string;
  regenerateLink: string;
  currencyLabel: string;
  timezoneLabel: string;
  pushSectionTitle: string;
  pushEnableBtn: string;
  pushEnabledText: string;
  pushIosHint: string;
  roleLabel: string;
  roleElderly: string;
  roleFamily: string;
  telegramTitle: string;
  telegramBotLabel: string;
  telegramChatLabel: string;
  telegramTestBtn: string;
  telegramTestSent: string;
  saveSettings: string;
  close: string;
}

export const DICTIONARY: Record<Language, Dictionary> = {
  en: {
    appTitle: "Monthly Bills",
    familySynced: "Family Synced",
    localMode: "Local Device Mode",
    langToggle: "繁中",
    monthAtGlance: "Month at a Glance",
    tasksPaid: "Tasks Paid",
    alreadyPaid: "Already Paid",
    unpaidBadge: (n) => `${n} unpaid`,
    allPaidBadge: "All paid!",
    addBill: "Add Bill",
    speakBill: "Speak Bill",
    toPayTab: (n) => `To Pay (${n})`,
    paidTab: (n) => `Paid (${n})`,
    overdueBadge: "🔴 OVERDUE",
    dueTodayBadge: "🟠 DUE TODAY",
    dueSoonBadge: "🟡 DUE SOON",
    upcomingBadge: "📅 UPCOMING",
    paidBadge: "✅ PAID",
    dueDayText: (day) => `Due every month on day ${day}`,
    markPaid: "✓ Mark Paid",
    deleteAria: "Delete bill",
    noDueBillsTitle: "Everything is paid this month!",
    noDueBillsDesc: "Tap + Add Bill or Speak Bill to add a monthly payment reminder.",
    noPaidBillsTitle: "No bills marked paid yet",
    noPaidBillsDesc: "Tap Mark Paid on any bill when you finish paying it.",
    payModalTitle: "Enter Amount Paid",
    payModalPrompt: "How much was this bill this month?",
    payAmountError: "Please enter the amount paid (0 or more).",
    payNoteLabel: "Optional Note (e.g. Paid at 7-Eleven)",
    payNotePlaceholder: "Bank transfer, cash, counter...",
    cancel: "Cancel",
    confirmPaid: "✓ Confirm Paid",
    addModalTitle: "Add Payment Reminder",
    editModalTitle: "Edit Payment Reminder",
    voicePromptIdle: "Tap microphone and say e.g. \"Electricity due 18th\"",
    voiceListening: "Listening... speak now",
    voiceUnsupported: "Voice input is not supported in this browser. Please type below.",
    voiceBtnStart: "Start Voice",
    voiceBtnStop: "Stop",
    voiceHint: "Detected voice fills Bill Name & Due Day below.",
    quickPresetsLabel: "Quick Choices",
    presets: ["Electricity", "Water", "Internet", "Phone", "Gas", "Rent"],
    billNameLabel: "Bill Name",
    billNamePlaceholder: "e.g. Electricity Bill",
    billNameRequired: "Please enter a bill name.",
    dueDayLabel: "Monthly Due Day (1–31)",
    leadDaysLabel: "Remind Days Before Due Date",
    saveBill: "Save Bill",
    deleteModalTitle: "Delete Reminder",
    deleteWarning: "Remove this reminder permanently? Your families will stop receiving alerts for it.",
    keepIt: "Keep It",
    yesDelete: "Yes, Delete",
    paidToast: (name, amt) => `Paid "${name}" (${amt})`,
    deletedToast: (name) => `Deleted "${name}"`,
    undo: "UNDO",
    notePrefix: "Note:",
    welcomeTitle: "Monthly Bills Reminder",
    welcomeDesc: "Easy-to-read monthly bill reminders shared with your family. Create a list to get a shareable family invite link.",
    createFamilyBtn: "Create Family Bill List",
    orJoinTitle: "Have a family invite code or link?",
    joinCodePlaceholder: "Paste invite code",
    joinFamilyBtn: "Join Family List",
    invalidCode: "Invite code not found. Please check and try again.",
    settingsTitle: "Settings & Family Sync",
    inviteLinkLabel: "Family Invite Link (share with your families)",
    copyLink: "Copy Link",
    copied: "Copied!",
    regenerateLink: "New Link",
    currencyLabel: "Currency Symbol",
    timezoneLabel: "Timezone (Reminder Clock)",
    pushSectionTitle: "Phone Push Notifications",
    pushEnableBtn: "Enable Alerts on This Phone",
    pushEnabledText: "Alerts enabled on this phone",
    pushIosHint: "iPhone tip: Open in Safari, tap Share -> Add to Home Screen first to receive notifications.",
    roleLabel: "This phone belongs to:",
    roleElderly: "Elderly User",
    roleFamily: "Family Member",
    telegramTitle: "Optional Telegram Family Alerts",
    telegramBotLabel: "Telegram Bot Token",
    telegramChatLabel: "Telegram Chat ID",
    telegramTestBtn: "Send Test Alert",
    telegramTestSent: "Test alert sent!",
    saveSettings: "Save Settings",
    close: "Close",
  },
  "zh-TW": {
    appTitle: "每月繳費提醒",
    familySynced: "家人同步中",
    localMode: "本機離線模式",
    langToggle: "EN",
    monthAtGlance: "本月總覽",
    tasksPaid: "已繳項目",
    alreadyPaid: "本月已繳金額",
    unpaidBadge: (n) => `尚有 ${n} 筆未繳`,
    allPaidBadge: "全部已繳清！",
    addBill: "新增帳單",
    speakBill: "語音新增",
    toPayTab: (n) => `待繳費 (${n})`,
    paidTab: (n) => `已繳費 (${n})`,
    overdueBadge: "🔴 已逾期",
    dueTodayBadge: "🟠 今日到期",
    dueSoonBadge: "🟡 即將到期",
    upcomingBadge: "📅 尚未到期",
    paidBadge: "✅ 已繳清",
    dueDayText: (day) => `每月到期日：${day} 號`,
    markPaid: "✓ 標記已繳",
    deleteAria: "刪除帳單",
    noDueBillsTitle: "本月帳單已全數繳清！",
    noDueBillsDesc: "點擊「新增帳單」或「語音新增」來建立每月提醒。",
    noPaidBillsTitle: "本月尚無已繳帳單",
    noPaidBillsDesc: "繳費完成後，點擊卡片上的「標記已繳」即可記錄。",
    payModalTitle: "請輸入本月實付金額",
    payModalPrompt: "這次帳單繳了多少錢？",
    payAmountError: "請輸入實付金額（0 或以上）。",
    payNoteLabel: "備註（選填，如：超商繳費）",
    payNotePlaceholder: "銀行轉帳、超商現金、自動扣款...",
    cancel: "取消",
    confirmPaid: "✓ 確認已繳",
    addModalTitle: "新增繳費提醒",
    editModalTitle: "編輯繳費提醒",
    voicePromptIdle: "點擊麥克風並說出例如：「電費 每月18號」",
    voiceListening: "正在聆聽中...請說話",
    voiceUnsupported: "此瀏覽器不支援語音輸入，請直接打字填寫。",
    voiceBtnStart: "開始語音",
    voiceBtnStop: "停止",
    voiceHint: "辨識到的內容會自動填入下方帳單名稱與到期日。",
    quickPresetsLabel: "常用項目",
    presets: ["電費", "水費", "網路費", "手機費", "瓦斯費", "房租"],
    billNameLabel: "帳單名稱",
    billNamePlaceholder: "例如：電費",
    billNameRequired: "請輸入帳單名稱。",
    dueDayLabel: "每月到期日（1–31）",
    leadDaysLabel: "提前幾天提醒",
    saveBill: "儲存帳單",
    deleteModalTitle: "刪除繳費提醒",
    deleteWarning: "確定要永久刪除此提醒嗎？刪除後您的家人也不會再收到此帳單的逾期通知。",
    keepIt: "保留",
    yesDelete: "確定刪除",
    paidToast: (name, amt) => `已繳清「${name}」（${amt}）`,
    deletedToast: (name) => `已刪除「${name}」`,
    undo: "復原",
    notePrefix: "備註：",
    welcomeTitle: "每月繳費提醒",
    welcomeDesc: "大字體、簡單好讀的每月繳費清單，可透過連結與家人即時同步。建立清單即可取得家人邀請連結。",
    createFamilyBtn: "建立家庭帳單清單",
    orJoinTitle: "已有家人邀請碼或連結？",
    joinCodePlaceholder: "貼上邀請碼",
    joinFamilyBtn: "加入家庭清單",
    invalidCode: "找不到此邀請碼，請確認後再試。",
    settingsTitle: "設定與家人同步",
    inviteLinkLabel: "家人邀請連結（分享給您的家人即可同步）",
    copyLink: "複製連結",
    copied: "已複製！",
    regenerateLink: "更換連結",
    currencyLabel: "貨幣符號",
    timezoneLabel: "時區（提醒時間依據）",
    pushSectionTitle: "手機推播通知",
    pushEnableBtn: "在此手機開啟提醒通知",
    pushEnabledText: "已開啟此手機的提醒通知",
    pushIosHint: "iPhone 提醒：請先用 Safari 點擊「分享 → 加入主畫面」，再回來開啟通知。",
    roleLabel: "這支手機的使用者：",
    roleElderly: "長輩本人",
    roleFamily: "家人",
    telegramTitle: "Telegram 家人提醒（選填）",
    telegramBotLabel: "Telegram Bot Token",
    telegramChatLabel: "Telegram Chat ID",
    telegramTestBtn: "發送測試通知",
    telegramTestSent: "已發送測試通知！",
    saveSettings: "儲存設定",
    close: "關閉",
  },
};
