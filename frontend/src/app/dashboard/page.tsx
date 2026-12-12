"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import {
  Bell,
  Settings,
  RefreshCw,
  PlusCircle,
  Zap,
  Droplets,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  Calendar,
  CloudSun,
  ShieldAlert,
  Camera,
  X,
  ExternalLink,
  ChevronRight,
  Sliders,
  Check,
  Languages,
  LogOut,
  UserPlus
} from "lucide-react";
import {
  ComposedChart,
  Line,
  Area,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend
} from "recharts";
import { translations, Language } from "../lib/translations";
import { useLanguage } from "../lib/useLanguage";
import { API_BASE_URL } from "../lib/api";

interface ProjectionData {
  household_id: string;
  utility_type: string;
  has_readings?: boolean;
  readings_count?: number;
  days_elapsed: number;
  remaining_days: number;
  units_so_far: number;
  projection: {
    units_low: number;
    units_likely: number;
    units_high: number;
    bill_low_lkr: number;
    bill_likely_lkr: number;
    bill_high_lkr: number;
  };
  disaggregation: {
    baseline_units: number;
    weather_driven_units: number;
    run_rate_baseline: number;
  };
  slab_status: {
    current_slab: number;
    next_slab: number;
    progress_percent: number;
  };
  tariff_meta: {
    tariff_id: string;
    tariff_name: string;
    verified: boolean;
    warning: string | null;
  };
}

interface AlertData {
  alert_type: string;
  target_slab: number;
  projected_units: number;
  remaining_days: number;
  crossing_probability: number;
  units_to_cut_total: number;
  required_daily_reduction_units: number;
  potential_saving_lkr: number;
  projected_bill_lkr: number;
  target_bill_lkr: number;
  message: string;
  verified_tariff: boolean;
}

export default function Home() {
  const router = useRouter();
  const [householdId, setHouseholdId] = useState("HH-LK-CMB-001");
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [utility, setUtility] = useState<"electricity" | "water">("electricity");
  const [activeTab, setActiveTab] = useState<"dashboard" | "trends" | "settings">("dashboard");
  const [loading, setLoading] = useState(false);

  // Data states
  const [projection, setProjection] = useState<ProjectionData | null>(null);
  const [alerts, setAlerts] = useState<AlertData[]>([]);
  const [trends, setTrends] = useState<any[]>([]);
  const [trendPeriod, setTrendPeriod] = useState<"past_month" | "monthly">("past_month");

  // Add reading modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [readingInput, setReadingInput] = useState("");
  const [readingDate, setReadingDate] = useState(new Date().toISOString().split("T")[0]);
  const [isOcrMode, setIsOcrMode] = useState(false);
  const [ocrCandidate, setOcrCandidate] = useState<number | null>(null);
  const [userConfirmedOcr, setUserConfirmedOcr] = useState(false);
  const [addSuccessMessage, setAddSuccessMessage] = useState<string | null>(null);

  // Settings & Localization (saved in localStorage)
  const [weeklyReminder, setWeeklyReminder] = useState<boolean>(true);
  const { language, setLanguage, t } = useLanguage();
  const [notificationPermission, setNotificationPermission] = useState<string>("default");
  const [reminderToast, setReminderToast] = useState<string | null>(null);
  const [settingsFeedback, setSettingsFeedback] = useState<string | null>(null);
  const [isWeekendSimulated, setIsWeekendSimulated] = useState<boolean>(false);

  // Load preferences from localStorage on mount
  useEffect(() => {
    try {
      const storedReminder = localStorage.getItem("app_weekly_reminder");
      if (storedReminder !== null) {
        setWeeklyReminder(storedReminder === "true");
      }
      const storedHousehold = localStorage.getItem("household_id");
      if (storedHousehold) {
        setHouseholdId(storedHousehold);
      }
      const storedUser = localStorage.getItem("user_info");
      if (storedUser) {
        try {
          setCurrentUser(JSON.parse(storedUser));
        } catch (e) {}
      }
      if (typeof window !== "undefined" && "Notification" in window) {
        setNotificationPermission(Notification.permission);
      }
    } catch (e) {
      console.error("Failed to load saved preferences", e);
    }
  }, []);

  // Handle Logout: Clears all account authentication and household states
  const handleLogout = (redirectToRegister: boolean = false) => {
    try {
      localStorage.removeItem("user_token");
      localStorage.removeItem("user_info");
      localStorage.removeItem("household_id");
      localStorage.removeItem("reminder_dismissed_date");
      // Keep language & reminder preference intact for UX
    } catch (e) {}

    if (redirectToRegister) {
      router.push("/register");
    } else {
      router.push("/login");
    }
  };

  // Check for weekend reminder alert when weekly reminder is enabled
  useEffect(() => {
    const today = new Date().getDay(); // 0 is Sunday, 6 is Saturday
    const isWeekend = today === 0 || today === 6 || isWeekendSimulated;

    if (weeklyReminder && isWeekend) {
      // Check if user dismissed today's reminder
      const dismissedDate = localStorage.getItem("reminder_dismissed_date");
      const todayStr = new Date().toISOString().split("T")[0];
      if (dismissedDate !== todayStr) {
        setReminderToast(t.reminderPromptWeekend);
      }
    } else {
      setReminderToast(null);
    }
  }, [weeklyReminder, isWeekendSimulated, language, t.reminderPromptWeekend]);

  // Handle toggling weekly reminders
  const handleToggleWeeklyReminder = async () => {
    const nextVal = !weeklyReminder;
    setWeeklyReminder(nextVal);
    localStorage.setItem("app_weekly_reminder", String(nextVal));

    if (nextVal) {
      // Request browser notification permission if available
      if (typeof window !== "undefined" && "Notification" in window) {
        if (Notification.permission === "default") {
          try {
            const perm = await Notification.requestPermission();
            setNotificationPermission(perm);
          } catch (e) {}
        }
      }
      setSettingsFeedback(t.weeklyReminderStatusOn);
    } else {
      setSettingsFeedback(t.weeklyReminderStatusOff);
      setReminderToast(null);
    }

    setTimeout(() => {
      setSettingsFeedback(null);
    }, 3500);
  };

  // Handle language change
  const handleLanguageChange = (newLang: Language) => {
    setLanguage(newLang);
    setSettingsFeedback(translations[newLang].settingsSavedNotice);
    setTimeout(() => {
      setSettingsFeedback(null);
    }, 3000);
  };

  // Test notification trigger
  const handleSendTestNotification = () => {
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      new Notification(t.appName, {
        body: t.reminderPromptWeekend,
        icon: "/favicon.ico"
      });
      setSettingsFeedback("Test notification delivered via browser notification engine!");
    } else {
      // Fallback in-app banner preview
      setReminderToast(t.reminderPromptWeekend);
      setSettingsFeedback("Browser banner notification triggered successfully!");
    }
    setTimeout(() => {
      setSettingsFeedback(null);
    }, 4000);
  };

  // Dismiss weekend reminder
  const handleDismissReminder = () => {
    const todayStr = new Date().toISOString().split("T")[0];
    localStorage.setItem("reminder_dismissed_date", todayStr);
    setReminderToast(null);
  };

  // Fetch projection & alerts
  const fetchData = async () => {
    setLoading(true);
    try {
      const projRes = await fetch(`${API_BASE_URL}/households/${householdId}/projection?utility_type=${utility}`);
      if (projRes.ok) {
        const data = await projRes.json();
        setProjection(data);
      }

      const alertRes = await fetch(`${API_BASE_URL}/households/${householdId}/alerts?utility_type=${utility}`);
      if (alertRes.ok) {
        const aData = await alertRes.json();
        setAlerts(aData.alerts || []);
      }

      const trendRes = await fetch(
        `${API_BASE_URL}/households/${householdId}/trends?utility_type=${utility}&period=${trendPeriod}`
      );
      if (trendRes.ok) {
        const tData = await trendRes.json();
        setTrends(tData.trends || []);
      }
    } catch (err) {
      console.warn("Backend not reached directly, using local fallback state", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [householdId, utility, trendPeriod]);

  // Handle OCR extract from real camera / uploaded photo
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsOcrMode(true);
    setUserConfirmedOcr(false);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${API_BASE_URL}/ocr/extract`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setOcrCandidate(data.candidate_reading);
        setReadingInput(data.candidate_reading.toString());
      } else {
        // Fallback simulated candidate if backend OCR model is offline
        const fallback = 1548.5;
        setOcrCandidate(fallback);
        setReadingInput(fallback.toString());
      }
    } catch (err) {
      const fallback = 1548.5;
      setOcrCandidate(fallback);
      setReadingInput(fallback.toString());
    }
  };

  const handleScanMeter = () => {
    setIsOcrMode(true);
    const candidate = 1548.5;
    setOcrCandidate(candidate);
    setReadingInput(candidate.toString());
    setUserConfirmedOcr(false);
  };

  const handleSaveReading = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!readingInput) return;

    const todayStr = new Date().toISOString().split("T")[0];
    if (readingDate > todayStr) {
      alert("Reading date cannot be in the future.");
      return;
    }

    if (isOcrMode && !userConfirmedOcr) {
      alert("Please check and confirm the extracted meter reading before saving.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/readings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          household_id: householdId,
          utility_type: utility,
          cumulative_reading: parseFloat(readingInput),
          reading_date: readingDate,
          input_source: isOcrMode ? "ocr_assisted" : "manual",
          confirmed_by_user: true,
        }),
      });

      if (res.ok) {
        await fetchData();
        setAddSuccessMessage(t.readingSavedSuccess);
        setTimeout(() => {
          setAddSuccessMessage(null);
          setIsAddModalOpen(false);
          setReadingInput("");
          setIsOcrMode(false);
        }, 900);
      }
    } catch (err) {
      console.error("Failed to save reading:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F3] text-[#151515] font-sans">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col items-center">
        {/* Outer Ledger Frame */}
        <div className="w-full tq-card overflow-hidden relative">

        {/* Top Utility Bar */}
        <div className="bg-[#FAF9F5] px-4 sm:px-6 py-3.5 border-b border-[#E5E4DE] flex flex-wrap items-center justify-between gap-3 select-none">
          <div className="flex items-center space-x-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#102C24] text-white flex items-center justify-center text-xs font-bold shadow-xs">
              <Zap className="w-3.5 h-3.5 fill-white" />
            </div>
            <span className="text-xs font-extrabold text-[#102C24] tracking-tight uppercase">
              {t.utilityArbitrage}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {/* Utility Selector */}
            <div className="bg-[#EFECE4] p-0.5 rounded-xl border border-[#E5E4DE] flex text-xs font-medium">
              <button
                onClick={() => setUtility("electricity")}
                className={`px-3 py-1 rounded-lg flex items-center space-x-1 transition-all ${
                  utility === "electricity" ? "bg-white text-[#102C24] shadow-xs font-bold" : "text-[#5C6660] hover:text-[#102C24]"
                }`}
              >
                <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
                <span>{t.electricity}</span>
              </button>
              <button
                onClick={() => setUtility("water")}
                className={`px-3 py-1 rounded-lg flex items-center space-x-1 transition-all ${
                  utility === "water" ? "bg-white text-[#102C24] shadow-xs font-bold" : "text-[#5C6660] hover:text-[#102C24]"
                }`}
              >
                <Droplets className="w-3 h-3 text-[#0D9488]" />
                <span>{t.water}</span>
              </button>
            </div>

            <button
              onClick={() => setIsAddModalOpen(true)}
              className="tq-btn-primary px-3.5 py-1.5 text-xs flex items-center space-x-1.5"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{t.addReading}</span>
            </button>
          </div>
        </div>

        {/* User / Household Profile Header */}
        <div className="p-4 sm:p-6 bg-white border-b border-[#E5E4DE] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#102C24] text-white flex items-center justify-center font-mono font-bold text-sm shadow-xs shrink-0">
              LK
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold text-[#102C24] font-mono tabular-nums">
                  {t.household}: {householdId}
                </h1>
                <span className="text-[11px] font-semibold bg-[#FAF9F5] text-[#102C24] px-2.5 py-0.5 rounded-lg border border-[#E5E4DE]">
                  {currentUser?.district || "Colombo"} ({currentUser?.provider || "CEB"})
                </span>
                <span className="text-[11px] font-bold uppercase bg-[#102C24] text-white px-2.5 py-0.5 rounded-lg">
                  {language === "si" ? "සිංහල" : language === "ta" ? "தமிழ்" : "English"}
                </span>
              </div>
              <p className="text-xs text-[#5C6660] mt-0.5 font-mono tabular-nums">
                Pseudonymous Telemetry ID • Weather Location: 6.92°N, 79.86°E
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentUser && (
              <span className="hidden sm:inline-block text-xs font-semibold text-[#102C24] bg-[#FAF9F5] border border-[#E5E4DE] px-3 py-1.5 rounded-lg">
                {currentUser.name}
              </span>
            )}
            <Link
              href="/"
              className="px-3.5 py-1.5 rounded-lg border border-[#E5E4DE] bg-white hover:bg-[#FAF9F5] text-xs font-semibold text-[#102C24] transition"
            >
              {t.backToHome}
            </Link>
            <button
              onClick={fetchData}
              disabled={loading}
              className="px-3.5 py-1.5 rounded-lg border border-[#E5E4DE] bg-white hover:bg-[#FAF9F5] text-xs font-semibold text-[#102C24] flex items-center space-x-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#102C24] ${loading ? "animate-spin" : ""}`} />
              <span>{t.refresh}</span>
            </button>
            <button
              onClick={() => setActiveTab(activeTab === "settings" ? "dashboard" : "settings")}
              className={`p-2 rounded-lg border ${
                activeTab === "settings" ? "bg-[#102C24] text-white border-[#102C24]" : "border-[#E5E4DE] bg-white hover:bg-[#FAF9F5] text-[#102C24]"
              } transition`}
              title="Preferences & Localization"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleLogout(false)}
              className="px-3.5 py-1.5 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center space-x-1.5 transition"
              title={t.logoutBtn}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.logoutBtn}</span>
            </button>
          </div>
        </div>

        {/* Weekend Reading Reminder Banner */}
        {reminderToast && (
          <div className="bg-amber-50/90 border-b border-amber-200/80 px-6 py-3 flex items-center justify-between text-xs text-amber-950">
            <div className="flex items-center space-x-3">
              <div className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <Bell className="w-3.5 h-3.5 text-amber-300" />
              </div>
              <div>
                <span className="font-extrabold text-black block">{t.reminderNoticeActive}</span>
                <span className="text-gray-700">{reminderToast}</span>
              </div>
            </div>
            <div className="flex items-center space-x-2 ml-4">
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="tq-btn-primary px-3.5 py-1 text-xs"
              >
                {t.addReading}
              </button>
              <button
                onClick={handleDismissReminder}
                className="text-xs text-gray-500 hover:text-black px-2 py-1"
              >
                {t.dismissNotice}
              </button>
            </div>
          </div>
        )}

        {/* Unverified Tariff Limitation Banner */}
        {projection?.tariff_meta && !projection.tariff_meta.verified && (
          <div className="bg-gray-100/80 border-b border-black/[0.06] px-6 py-2.5 flex items-center justify-between text-xs text-gray-800">
            <div className="flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 text-black flex-shrink-0" />
              <span>{t.limitationNotice}</span>
            </div>
            <a
              href="https://www.pucsl.gov.lk/electricity/tariff/domestic/"
              target="_blank"
              rel="noreferrer"
              className="underline font-semibold flex items-center space-x-1 text-black hover:opacity-80 ml-2"
            >
              <span>{t.pucslSchedule}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}

        {/* Tab Navigation Bar */}
        <div className="px-4 sm:px-6 py-3 bg-[#FAF9F5] border-b border-[#E5E4DE] flex overflow-x-auto space-x-2 text-xs font-semibold">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`px-4 py-1.5 rounded-lg whitespace-nowrap transition ${
              activeTab === "dashboard"
                ? "bg-[#102C24] text-white shadow-xs"
                : "text-[#5C6660] hover:text-[#102C24] hover:bg-white/80"
            }`}
          >
            {t.tabForecaster}
          </button>
          <button
            onClick={() => setActiveTab("trends")}
            className={`px-4 py-1.5 rounded-lg whitespace-nowrap transition ${
              activeTab === "trends"
                ? "bg-[#102C24] text-white shadow-xs"
                : "text-[#5C6660] hover:text-[#102C24] hover:bg-white/80"
            }`}
          >
            {t.tabTrends}
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`px-4 py-1.5 rounded-lg whitespace-nowrap transition flex items-center space-x-1.5 ${
              activeTab === "settings"
                ? "bg-[#102C24] text-white shadow-xs"
                : "text-[#5C6660] hover:text-[#102C24] hover:bg-white/80"
            }`}
          >
            <span>{t.tabPreferences}</span>
            {weeklyReminder && <Bell className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
          </button>
        </div>

        {/* Main Body Content */}
        <div className="p-6 bg-white/40 space-y-6">

          {/* TAB 1: DASHBOARD */}
          {activeTab === "dashboard" && (
            <>
              {/* Fresh Account Empty State Card */}
              {projection?.has_readings === false && (
                <div className="bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border border-emerald-500/30 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
                  <div className="space-y-1">
                    <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-0.5 rounded-full uppercase tracking-wider mb-1">
                      <span>Fresh Account • Starting Fresh</span>
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">Welcome! Record your first meter reading</h3>
                    <p className="text-xs text-gray-600 max-w-xl leading-relaxed">
                      You are starting with a clean slate (0 units recorded). Enter your current physical meter dial reading to establish your baseline and begin tracking your billing cycle, anti-slab alerts, and bill projections.
                    </p>
                  </div>
                  <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="px-5 py-3 bg-black hover:bg-neutral-800 text-white rounded-2xl text-xs font-bold transition flex items-center space-x-2 shadow-md flex-shrink-0"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>{t.addReading}</span>
                  </button>
                </div>
              )}

              {/* Single Reading / Baseline Established State Card */}
              {projection?.has_readings && projection?.readings_count === 1 && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-3xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
                  <div className="space-y-1">
                    <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-amber-800 bg-amber-100 px-3 py-0.5 rounded-full uppercase tracking-wider mb-1">
                      <span>Baseline Reading Recorded</span>
                    </div>
                    <h3 className="text-base font-bold text-gray-900">Starting meter dial logged</h3>
                    <p className="text-xs text-gray-600 max-w-xl leading-relaxed">
                      Your starting dial reading is saved. Log your next reading in a few days (or next weekend) to establish your active daily burn rate and unlock live month-end predictions.
                    </p>
                  </div>
                  <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="px-4 py-2.5 bg-black hover:bg-neutral-800 text-white rounded-2xl text-xs font-bold transition flex items-center space-x-2 shadow-md flex-shrink-0"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Log Second Reading</span>
                  </button>
                </div>
              )}

              {/* Anti-Slab Alert Card */}
              {alerts && alerts.length > 0 && (
                <div className="bg-black text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
                  <div className="flex items-start space-x-4">
                    <div className="w-10 h-10 rounded-2xl bg-amber-400 text-black flex items-center justify-center font-bold flex-shrink-0 shadow-md">
                      <AlertTriangle className="w-5 h-5 fill-black" />
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 bg-white/10 px-3 py-0.5 rounded-full">
                          {t.antiSlabAlertTitle}: {alerts[0].target_slab} Units Boundary
                        </span>
                        <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-3 py-0.5 rounded-full">
                          {t.potentialSaving}: Rs. {alerts[0].potential_saving_lkr.toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm sm:text-base font-semibold text-white mt-2.5 leading-relaxed">
                        {alerts[0].message}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2 text-xs">
                        <span className="bg-white/10 px-3 py-1 rounded-full text-gray-200">
                          {t.remainingDays}: <strong className="text-white">{alerts[0].remaining_days} {t.days}</strong>
                        </span>
                        <span className="bg-white/10 px-3 py-1 rounded-full text-gray-200">
                          {t.dailyCutNeeded}: <strong className="text-white">{alerts[0].required_daily_reduction_units} units/day</strong>
                        </span>
                        <span className="bg-white/10 px-3 py-1 rounded-full text-gray-200">
                          {t.crossingConfidence}: <strong className="text-white">{(alerts[0].crossing_probability * 100).toFixed(0)}%</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Top Summary KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                {/* 1. Projected Month-End Units Card */}
                <div className="tq-card p-5 sm:p-6 flex flex-col justify-between border-t-2 border-t-[#102C24]">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="uppercase tracking-wider text-[11px] text-[#5C6660]">{t.projectedMonthEndUnits}</span>
                    <Zap className="w-4 h-4 text-[#102C24] fill-[#102C24]" />
                  </div>
                  <div className="mt-3 flex items-baseline space-x-2">
                    <span className="text-3xl font-extrabold font-mono tabular-nums text-[#102C24] tracking-tight">
                      {projection?.has_readings === false
                        ? "0"
                        : `${Math.round(projection?.projection.units_low ?? 0)} to ${Math.round(projection?.projection.units_high ?? 0)}`}
                    </span>
                    <span className="text-xs font-semibold text-[#5C6660]">{t.unitsKwh}</span>
                  </div>
                  <div className="mt-3 text-xs text-[#5C6660] bg-[#FAF9F5] border border-[#E5E4DE] p-2.5 rounded-xl flex items-center justify-between gap-2">
                    <span>
                      <span className="font-semibold">{t.likelyMedian}:</span>{" "}
                      <strong className="text-[#102C24] font-mono tabular-nums">
                        {projection?.has_readings === false ? "0.0 kWh" : `${projection?.projection.units_likely ?? "0.0"} kWh`}
                      </strong>
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#102C24] bg-white border border-[#E5E4DE] px-2 py-0.5 rounded-md">
                      {projection?.has_readings === false ? t.awaitingData : t.interval80}
                    </span>
                  </div>
                </div>

                {/* 2. Projected Month-End Bill Card (Deterministic Tariff Engine) */}
                <div className="tq-card p-5 sm:p-6 flex flex-col justify-between border-t-2 border-t-[#0D9488]">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="uppercase tracking-wider text-[11px] text-[#5C6660]">{t.projectedBill}</span>
                    <TrendingUp className="w-4 h-4 text-[#0D9488]" />
                  </div>
                  <div className="mt-3 flex items-baseline space-x-2">
                    <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#102C24] tracking-tight">
                      {projection?.has_readings === false
                        ? "Rs. 0"
                        : `Rs. ${Math.round(projection?.projection.bill_low_lkr ?? 0).toLocaleString()} – Rs. ${Math.round(projection?.projection.bill_high_lkr ?? 0).toLocaleString()}`}
                    </span>
                  </div>
                  <div className="mt-3 text-xs text-emerald-950 bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-200/80 flex items-center justify-between gap-2">
                    <span>
                      <span className="font-semibold">{t.likelyBill}:</span>{" "}
                      <strong className="font-mono tabular-nums">
                        {projection?.has_readings === false
                          ? `Rs. 0 (${t.noUsageYet})`
                          : `Rs. ${projection?.projection.bill_likely_lkr.toLocaleString() ?? "0"}`}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* 3. Cycle Progress & Run-rate */}
                <div className="tq-card p-5 sm:p-6 flex flex-col justify-between border-t-2 border-t-[#D97706]">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="uppercase tracking-wider text-[11px] text-[#5C6660]">{t.cycleElapsed}</span>
                    <Calendar className="w-4 h-4 text-[#D97706]" />
                  </div>
                  <div className="mt-3 flex items-baseline space-x-2">
                    <span className="text-3xl font-extrabold font-mono tabular-nums text-[#102C24] tracking-tight">
                      {projection?.days_elapsed ?? 0}
                    </span>
                    <span className="text-xs font-semibold text-[#5C6660] font-mono tabular-nums">
                      of 30 {t.days} ({Math.round(((projection?.days_elapsed ?? 0) / 30) * 100)}%) · {projection?.remaining_days ?? 30} {t.daysLeft}
                    </span>
                  </div>
                  <div className="mt-3 text-xs text-[#5C6660] bg-[#FAF9F5] border border-[#E5E4DE] p-2.5 rounded-xl">
                    <span className="font-semibold">{t.recordedToDate}:</span>{" "}
                    <strong className="text-[#102C24] font-mono tabular-nums">{projection?.units_so_far ?? 0} units</strong>
                  </div>
                </div>
              </div>

              {/* Progress to Next Slab Boundary */}
              <div className="tq-card p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 text-xs">
                  <span className="font-bold text-[#102C24] font-mono tabular-nums">
                    {t.tariffSlabLevel}: {projection?.slab_status.current_slab ?? 0} Units
                  </span>
                  <span className="font-semibold text-[#5C6660] font-mono tabular-nums">
                    {t.approachingThreshold}: {projection?.slab_status.next_slab ?? 30} Units
                  </span>
                </div>
                <div className="w-full bg-[#EFECE4] rounded-full h-3 overflow-hidden border border-[#E5E4DE]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      (projection?.slab_status.progress_percent ?? 0) > 75
                        ? "bg-[#D97706]"
                        : "bg-[#102C24]"
                    }`}
                    style={{ width: `${projection?.slab_status.progress_percent ?? 0}%` }}
                  />
                </div>
                <div className="flex justify-between items-center mt-2 text-[11px] text-[#5C6660] font-mono tabular-nums">
                  <span>0 Units</span>
                  <span className="font-semibold text-[#102C24]">
                    {projection?.slab_status.progress_percent ?? 0}% {t.ofCurrentBlockConsumed}
                  </span>
                  <span>180+ Units</span>
                </div>
              </div>

              {/* Disaggregation Card: Baseline vs Weather Driven */}
              <div className="tq-card p-6">
                <div className="flex items-center space-x-2 mb-4">
                  <CloudSun className="w-4 h-4 text-black" />
                  <h3 className="text-xs font-bold text-black uppercase tracking-wider">
                    {t.consumptionDisaggregation}
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 bg-black/5 rounded-2xl border border-black/[0.04]">
                    <span className="text-gray-500 block font-semibold">{t.baselineHouseholdLoad}</span>
                    <span className="text-2xl font-black text-black mt-1 block tracking-tight">
                      {projection?.disaggregation.baseline_units ?? 0.0} units
                    </span>
                    <span className="text-[11px] text-gray-500 mt-1.5 block leading-normal">
                      {t.baselineDescription}
                    </span>
                  </div>
                  <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-200">
                    <span className="text-amber-900 font-semibold block">{t.weatherDrivenLoad}</span>
                    <span className="text-2xl font-black text-amber-950 mt-1 block tracking-tight">
                      +{projection?.disaggregation.weather_driven_units ?? 0.0} units
                    </span>
                    <span className="text-[11px] text-amber-900 mt-1.5 block font-medium leading-normal">
                      {projection?.has_readings === false
                        ? "Weather sensitivity will activate once baseline readings are logged."
                        : `A hot week ahead is adding about ${projection?.disaggregation.weather_driven_units ?? 0.0} units (cooling & fans).`}
                    </span>
                    <span className="text-[10px] text-amber-700/80 block mt-1">
                      Disaggregated via Open-Meteo CDD (No appliance-level sensors needed).
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: TRENDS & WEATHER OVERLAY */}
          {activeTab === "trends" && (
            <div className="tq-card p-6 sm:p-8 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#102C24]">{t.historicalTrends}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {t.historicalSubtitle}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => setTrendPeriod("past_month")}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                        trendPeriod === "past_month"
                          ? "bg-[#102C24] text-white"
                          : "text-gray-600 hover:text-[#102C24]"
                      }`}
                    >
                      Past Month (30d)
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrendPeriod("monthly")}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                        trendPeriod === "monthly"
                          ? "bg-[#102C24] text-white"
                          : "text-gray-600 hover:text-[#102C24]"
                      }`}
                    >
                      Monthly Cycles
                    </button>
                  </div>
                  <span className="flex items-center space-x-1.5 text-[#102C24] font-semibold">
                    <TrendingUp className="w-3.5 h-3.5 text-[#102C24]" />
                    <span>{t.unitsLabel}</span>
                  </span>
                  <span className="flex items-center space-x-1.5 text-amber-600 font-semibold">
                    <CloudSun className="w-3.5 h-3.5 text-amber-500" />
                    <span>{t.tempLabel}</span>
                  </span>
                </div>
              </div>

              <div className="w-full pt-4" style={{ minHeight: 280 }}>
                {trends.length === 0 ? (
                  <div className="h-[280px] flex items-center justify-center text-sm text-gray-400 border border-dashed border-gray-200 rounded-2xl">
                    No trend data available yet. Log meter readings to see consumption vs weather.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <ComposedChart data={trends} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="unitsFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#102C24" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#102C24" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0edf5" />
                      <XAxis
                        dataKey="cycle"
                        stroke="#9ca3af"
                        fontSize={11}
                        tickLine={false}
                        minTickGap={16}
                      />
                      <YAxis
                        yAxisId="left"
                        stroke="#102C24"
                        fontSize={11}
                        tickLine={false}
                        domain={[0, "auto"]}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        stroke="#f59e0b"
                        fontSize={11}
                        tickLine={false}
                        domain={["dataMin - 2", "dataMax + 2"]}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#ffffff",
                          borderRadius: "16px",
                          border: "1px solid rgba(0,0,0,0.08)",
                          fontSize: "12px",
                          boxShadow: "0 10px 25px rgba(0,0,0,0.1)"
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                      <Bar
                        yAxisId="left"
                        dataKey="rainfall_mm"
                        fill="#93c5fd"
                        fillOpacity={0.45}
                        radius={[4, 4, 0, 0]}
                        barSize={trendPeriod === "past_month" ? 8 : 20}
                        name="Rainfall (mm)"
                      />
                      <Area
                        yAxisId="left"
                        type="monotone"
                        dataKey="units"
                        stroke="#102C24"
                        strokeWidth={2.5}
                        fill="url(#unitsFill)"
                        dot={{ r: 3, fill: "#102C24" }}
                        activeDot={{ r: 5 }}
                        connectNulls
                        name={trendPeriod === "past_month" ? "Daily Units (kWh)" : "Units (kWh)"}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="mean_temp"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={{ r: 2.5, fill: "#f59e0b" }}
                        name="Mean Temp (°C)"
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SETTINGS & I18N */}
          {activeTab === "settings" && (
            <div className="tq-card p-5 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E4DE] pb-4">
                <div>
                  <h3 className="text-base font-extrabold text-[#102C24]">{t.appPreferences}</h3>
                  <p className="text-xs text-[#5C6660] mt-0.5">
                    {t.appPreferencesSubtitle}
                  </p>
                </div>
                {settingsFeedback && (
                  <div className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center space-x-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0D9488]" />
                    <span>{settingsFeedback}</span>
                  </div>
                )}
              </div>

              {/* SETTING 1: WEEKLY REMINDER NOTIFICATIONS */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF9F5] border border-[#E5E4DE] border-l-4 border-l-[#D97706] space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#102C24] text-white flex items-center justify-center shrink-0">
                        <Bell className="w-4 h-4 text-amber-300" />
                      </div>
                      <h4 className="text-sm font-bold text-[#102C24]">{t.weeklyReminderTitle}</h4>
                    </div>
                    <p className="text-xs text-[#5C6660] max-w-lg mt-1">
                      {t.weeklyReminderDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={weeklyReminder}
                    onClick={handleToggleWeeklyReminder}
                    className={`w-12 h-6 rounded-full transition-colors relative flex items-center px-0.5 shrink-0 ${
                      weeklyReminder ? "bg-[#0D9488]" : "bg-[#D0CDC2]"
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform transform ${
                        weeklyReminder ? "translate-x-6" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>

                <div className="pt-3 border-t border-[#E5E4DE] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center space-x-2 text-[#5C6660]">
                    {weeklyReminder ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                    ) : (
                      <Bell className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    )}
                    <span>{weeklyReminder ? t.weeklyReminderStatusOn : t.weeklyReminderStatusOff}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsWeekendSimulated(!isWeekendSimulated)}
                      className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition ${
                        isWeekendSimulated
                          ? "bg-amber-100 text-amber-900 border-amber-300"
                          : "bg-white text-[#102C24] border-[#E5E4DE] hover:bg-[#EFECE4]"
                      }`}
                      title="Simulate weekend condition to test banner reminder"
                    >
                      {isWeekendSimulated ? t.weekendSimActive : t.simulateWeekend}
                    </button>

                    <button
                      type="button"
                      onClick={handleSendTestNotification}
                      className="tq-btn-secondary px-3.5 py-1.5 text-xs font-semibold"
                    >
                      {t.testNotificationBtn}
                    </button>
                  </div>
                </div>
              </div>

              {/* SETTING 2: LANGUAGE SELECTION (ENGLISH, SINHALA, TAMIL) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF9F5] border border-[#E5E4DE] border-l-4 border-l-[#0D9488] space-y-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#102C24] text-white flex items-center justify-center shrink-0">
                        <Languages className="w-4 h-4 text-emerald-300" />
                      </div>
                      <h4 className="text-sm font-bold text-[#102C24]">{t.languageTitle}</h4>
                    </div>
                    <p className="text-xs text-[#5C6660]">
                      {t.languageDesc}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {[
                    { code: "en", label: "English", sublabel: "Default Interface", badge: "EN" },
                    { code: "si", label: "සිංහල", sublabel: "Sinhala Localization", badge: "SI" },
                    { code: "ta", label: "தமிழ்", sublabel: "Tamil Localization", badge: "TA" },
                  ].map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => handleLanguageChange(item.code as Language)}
                      className={`p-4 rounded-xl border text-left transition-all ${
                        language === item.code
                          ? "bg-[#102C24] text-white border-[#102C24] shadow-md"
                          : "bg-white text-[#102C24] border-[#E5E4DE] hover:border-[#0D9488]/60 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-sm">{item.label}</span>
                        {language === item.code ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#FAF9F5] border border-[#E5E4DE] text-[#5C6660]">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <span className={`text-[11px] block mt-1.5 ${language === item.code ? "text-emerald-200/80" : "text-[#5C6660]"}`}>
                        {item.sublabel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* SETTING 3: ACCOUNT SESSION & SWITCH HOUSEHOLD */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF9F5] border border-[#E5E4DE] border-l-4 border-l-[#102C24] space-y-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
                        <LogOut className="w-4 h-4" />
                      </div>
                      <h4 className="text-sm font-bold text-[#102C24]">{t.accountSessionTitle}</h4>
                    </div>
                    <p className="text-xs text-gray-600">
                      Logged in as <strong>{currentUser ? currentUser.name : "Household Profile"}</strong> ({currentUser ? currentUser.email : householdId}).
                      Log out to sign in with another residence or register a new household profile.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleLogout(false)}
                    className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm flex items-center space-x-2 transition"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t.logoutBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLogout(true)}
                    className="tq-btn-secondary px-4 py-2 text-xs font-bold flex items-center space-x-2"
                  >
                    <UserPlus className="w-4 h-4 text-black" />
                    <span>{t.switchAccount}</span>
                  </button>
                </div>
              </div>

              {/* Quick Summary Note */}
              <div className="p-3.5 rounded-2xl bg-white border border-black/[0.06] text-xs text-gray-600 flex items-center justify-between">
                <span>All preferences persist across page reloads in your local browser profile.</span>
                <span className="font-bold text-black uppercase tracking-wider text-[11px]">Auto-Synced</span>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* Add Reading Modal (with Mandatory OCR Human Confirmation Step) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md tq-card shadow-2xl overflow-hidden transform transition-all">

            {/* Modal Title Bar */}
            <div className="bg-white/60 px-5 py-3.5 border-b border-black/[0.06] flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-5 h-5 rounded-md bg-black text-white flex items-center justify-center text-[10px] font-bold">
                  <Zap className="w-3 h-3 fill-white" />
                </div>
                <span className="text-xs font-bold text-black uppercase tracking-tight">
                  {t.recordMeterReading}
                </span>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="w-7 h-7 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center text-gray-500 hover:text-black transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveReading} className="p-6 space-y-4">

              {addSuccessMessage ? (
                <div className="p-5 bg-emerald-50 text-emerald-900 rounded-2xl text-center flex flex-col items-center border border-emerald-200">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mb-2" />
                  <p className="text-sm font-bold">{addSuccessMessage}</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between pb-3 border-b border-black/[0.06]">
                    <span className="text-xs text-gray-500 font-medium">{t.inputMethod}</span>
                    <div className="flex items-center space-x-2">
                      <label className="cursor-pointer text-xs font-semibold text-black hover:text-gray-700 flex items-center space-x-1.5 bg-black/5 hover:bg-black/10 px-3 py-1.5 rounded-full border border-black/10 transition">
                        <Camera className="w-3.5 h-3.5" />
                        <span>Photograph Meter</span>
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleScanMeter}
                        className="text-xs text-gray-500 hover:text-black underline"
                      >
                        Demo OCR
                      </button>
                    </div>
                  </div>

                  {/* OCR Confirmation Notification Step */}
                  {isOcrMode && (
                    <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-2xl text-xs text-amber-950 space-y-2">
                      <p className="font-bold flex items-center space-x-1.5">
                        <CheckCircle2 className="w-4 h-4 text-amber-600 flex-shrink-0" />
                        <span>{t.ocrCandidateExtracted}: {ocrCandidate}</span>
                      </p>
                      <p className="text-amber-900 text-[11px] leading-relaxed">
                        {t.ocrDialInspectPrompt}
                      </p>
                      <label className="flex items-center space-x-2 mt-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={userConfirmedOcr}
                          onChange={(e) => setUserConfirmedOcr(e.target.checked)}
                          className="rounded text-black accent-black"
                        />
                        <span className="text-xs font-bold text-black">
                          {t.ocrConfirmCheckbox}
                        </span>
                      </label>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-black mb-1.5">
                      {t.cumulativeDialReading} ({utility === "electricity" ? "kWh" : "m³"})
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      placeholder="e.g. 1548.5"
                      value={readingInput}
                      onChange={(e) => setReadingInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-black/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-black mb-1.5">
                      {t.readingDateLabel}
                    </label>
                    <input
                      type="date"
                      required
                      max={new Date().toISOString().split("T")[0]}
                      value={readingDate}
                      onChange={(e) => setReadingDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-black/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white"
                    />
                  </div>

                  <div className="pt-3 flex justify-end space-x-2">
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(false)}
                      className="px-4 py-2 rounded-full border border-black/10 text-xs font-semibold text-gray-600 hover:text-black hover:bg-black/5"
                    >
                      {t.cancelBtn}
                    </button>
                    <button
                      type="submit"
                      className="tq-btn-primary px-5 py-2 text-xs"
                    >
                      {t.confirmSaveBtn}
                    </button>
                  </div>
                </>
              )}
            </form>

          </div>
        </div>
      )}

      {/* Member 3: Analytics & Sustainability Suite */}
      <section className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl border border-black/10 bg-white/80 backdrop-blur-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900">
              {t.greenScoreTitle}
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
              Preview · Illustrative (Colombo)
            </span>
          </div>
          <p className="text-xs text-gray-600">
            Your household uses 14% less electricity than similar homes in your climate zone.
          </p>
          <div className="flex items-center justify-between text-xs pt-1">
            <span className="text-gray-500">Conservation Streak: 3 months</span>
            <span className="font-mono font-semibold text-teal-700">
              Est. 42.5 kg CO₂e saved
            </span>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-black/10 bg-white/80 backdrop-blur-sm flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-gray-900">
              Interactive Tools &amp; Monthly Carbon PDF
            </h3>
            <p className="text-xs text-gray-600">
              Simulate appliance savings, calculate Solar ROI, manage B2B properties, or export your monthly PDF report.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 no-print">
            <a
              href="/simulator"
              className="px-3 py-1.5 rounded-full bg-teal-700 text-white text-xs font-medium hover:bg-teal-800"
            >
              What-If Simulator
            </a>
            <a
              href="/solar"
              className="px-3 py-1.5 rounded-full bg-amber-600 text-white text-xs font-medium hover:bg-amber-700"
            >
              Solar ROI
            </a>
            <a
              href="/b2b"
              className="px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
            >
              B2B Portal
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-full border border-black/15 text-xs font-semibold text-gray-800 hover:bg-black/5"
            >
              {t.exportMonthlyPdf}
            </button>
          </div>
        </div>
      </section>
      </main>
    </div>
  );
}
