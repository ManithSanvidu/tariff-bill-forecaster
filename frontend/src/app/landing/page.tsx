"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Zap,
  ArrowRight,
  ShieldCheck,
  Camera,
  Layers,
  ChevronRight,
  LogOut,
  Sliders,
  CloudSun,
  Activity,
  Sparkles,
  Search,
  Wifi,
  Clock,
  Compass,
  AlertTriangle
} from "lucide-react";

import { useLanguage } from "../lib/useLanguage";

export default function LandingPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const { language, setLanguage, t } = useLanguage();

  useEffect(() => {
    const userStr = localStorage.getItem("user_info");
    if (userStr) {
      try {
        setCurrentUser(JSON.parse(userStr));
      } catch (e) {}
    }
  }, []);

  const handleLogout = () => {
    try {
      localStorage.removeItem("user_token");
      localStorage.removeItem("user_info");
      localStorage.removeItem("household_id");
    } catch (e) {}
    setCurrentUser(null);
    router.push("/login");
  };

  return (
    <div className="min-h-screen text-[#111111] selection:bg-black selection:text-white relative overflow-x-hidden hero-scenic-backdrop">
      {/* Top Floating Pill Navigation Bar */}
      <header className="pt-6 px-4 fixed top-0 left-0 right-0 z-50 flex justify-center">
        <nav className="apple-pill-nav px-3.5 py-2 flex items-center justify-between gap-6 sm:gap-8 max-w-3xl w-full">
          {/* Brand Logo & Name */}
          <Link href="/" className="flex items-center space-x-2.5 pl-1.5 group shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#0F2922] text-white flex items-center justify-center font-bold text-sm shadow-sm group-hover:scale-105 transition-transform">
              <Zap className="w-4 h-4 fill-white" />
            </div>
            <span className="font-bold text-sm tracking-tight text-[#0F2922]">
              Tariff<span className="text-[#0D9488]">IQ</span>
            </span>
          </Link>

          {/* Center Links */}
          <div className="hidden md:flex items-center space-x-6 text-[13px] font-medium text-[#5C6660]">
            <a href="#features" className="hover:text-[#0F2922] transition-colors">{t.navFeatures}</a>
            <Link href="/how-it-works" className="hover:text-[#0F2922] transition-colors">{t.navHowItWorks}</Link>
            <Link href="/anti-slab" className="hover:text-[#0F2922] transition-colors">{t.navAntiSlab}</Link>
            <a
              href="https://www.pucsl.gov.lk/electricity/tariff/domestic/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#0F2922] transition-colors"
            >
              {t.pucslSchedule}
            </a>
          </div>

          {/* Right Action Button */}
          <div className="flex items-center space-x-2">
            {/* Compact Language Switcher */}
            <div className="hidden sm:flex items-center bg-[#FAF9F5] border border-[#E4E2DA] rounded-lg p-0.5 text-[11px] font-mono font-bold">
              {(["en", "si", "ta"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`px-2 py-1 rounded-md uppercase transition ${
                    language === code
                      ? "bg-[#0F2922] text-white"
                      : "text-[#5C6660] hover:text-[#0F2922]"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
            {currentUser ? (
              <div className="flex items-center space-x-2">
                <Link
                  href="/dashboard"
                  className="apple-btn-black px-4 py-1.5 text-xs flex items-center space-x-1.5"
                >
                  <span>{t.navDashboard}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-8 h-8 rounded-lg border border-[#E4E2DA] bg-white hover:bg-[#FAF9F5] flex items-center justify-center text-[#5C6660] transition"
                  title={t.logoutBtn}
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  href="/login"
                  className="hidden sm:inline-block px-3 py-1.5 text-xs font-semibold text-[#5C6660] hover:text-[#0F2922] transition"
                >
                  {t.navSignIn}
                </Link>
                <Link
                  href="/register"
                  className="apple-btn-black px-4 py-1.5 text-xs flex items-center space-x-1.5"
                >
                  <Zap className="w-3.5 h-3.5 fill-white" />
                  <span>{t.navGetStarted}</span>
                </Link>
              </div>
            )}
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="pt-36 sm:pt-40 pb-16 px-4 max-w-4xl mx-auto text-center">
        {/* Kicker badge */}
        <div className="inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E4E2DA] shadow-sm text-[11px] sm:text-xs font-semibold text-[#0F2922] mb-6 max-w-full">
          <Compass className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
          <span className="truncate sm:whitespace-normal">{t.heroBadge}</span>
        </div>

        {/* Hero Title */}
        <h1 className="apple-hero-title max-w-3xl mx-auto mb-6">
          {t.heroTitleLine1} <br />
          {t.heroTitleLine2}
        </h1>

        {/* Hero Subtitle */}
        <p className="text-base sm:text-lg text-[#4A544E] max-w-xl mx-auto leading-relaxed mb-8">
          {t.heroSubtitle}
        </p>

        {/* Hero CTA Button */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-6">
          <Link
            href="/register"
            className="apple-btn-black px-7 py-3 text-sm flex items-center space-x-2 shadow-lg"
          >
            <Zap className="w-4 h-4 fill-white" />
            <span>{t.heroCtaPrimary}</span>
          </Link>
          <Link
            href="/dashboard"
            className="apple-btn-secondary px-6 py-3 text-sm font-semibold"
          >
            {t.heroCtaSecondary}
          </Link>
        </div>

        {/* Feature Pills under CTA */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-gray-500 font-medium">
          <span>Deterministic CEB tariffs</span>
          <span>•</span>
          <span>Sparse meter readings</span>
          <span>•</span>
          <span>Anti-Slab cliff mitigation</span>
          <span>•</span>
          <span>Sinhala, Tamil & English</span>
        </div>

        {/* Live Ledger Showcase */}
        <div className="mt-12 sm:mt-14 max-w-3xl mx-auto apple-dock-card overflow-hidden text-left relative">
          {/* Top Bar with Responsive Status Pill */}
          <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E2DA] bg-[#FAF9F5] relative">
            <div className="flex items-center space-x-2">
              <div className="w-5 h-5 rounded-md bg-[#0F2922] text-white flex items-center justify-center text-[10px] font-bold">
                <Zap className="w-3 h-3 fill-white" />
              </div>
              <span className="font-bold text-xs tracking-tight text-[#0F2922]">TariffIQ Live Ledger</span>
            </div>

            {/* Responsive Status Badge */}
            <div className="sm:absolute sm:left-1/2 sm:-translate-x-1/2 sm:top-0 px-3 sm:px-5 py-1 rounded-full sm:rounded-t-none sm:rounded-b-xl bg-[#0F2922] text-white text-[10px] font-medium flex items-center space-x-1.5 shadow-sm">
              <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
              <span>Slab Guard Active</span>
            </div>

            <div className="hidden sm:flex items-center space-x-3 text-gray-400 text-xs">
              <Search className="w-3.5 h-3.5 hover:text-[#0F2922] cursor-pointer transition" />
              <Wifi className="w-3.5 h-3.5 text-[#5C6660]" />
              <span className="text-[11px] font-mono font-semibold text-[#0F2922] tabular-nums">09:41</span>
            </div>
          </div>

          {/* Dock Widget Body */}
          <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-4 bg-white">
            {/* Widget 1: Anti-Slab Alert */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#0F2922] text-white md:col-span-2 flex flex-col justify-between shadow-md">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Anti-Slab Alert Triggered</span>
                  </span>
                  <span className="text-[11px] bg-white/10 px-2.5 py-0.5 rounded-full text-emerald-100 font-mono tabular-nums">
                    60-Unit Boundary
                  </span>
                </div>
                <h3 className="text-sm sm:text-lg font-bold leading-snug">
                  &ldquo;At your current pace you will probably use about 64 units, with a high chance of crossing the 60-unit slab.&rdquo;
                </h3>
                <p className="text-xs text-emerald-100/80 mt-2 leading-relaxed">
                  Using about <strong className="text-white font-mono tabular-nums">0.25 fewer units per day</strong> from today keeps you inside the lower block and saves about <strong className="text-emerald-300 font-mono tabular-nums">Rs. 1,422.00</strong>.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-emerald-200/70 font-mono tabular-nums">Days remaining: 16 days</span>
                <Link href="/anti-slab" className="text-amber-300 font-bold hover:underline inline-flex items-center gap-1">
                  <span>View Details</span>
                  <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {/* Widget 2: Month-End Range Preview */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF9F5] border border-[#E4E2DA] flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-semibold text-[#5C6660] uppercase tracking-wider block">
                  Projected Consumption
                </span>
                <div className="mt-2 text-xl sm:text-2xl font-extrabold text-[#0F2922] font-mono tabular-nums tracking-tight">
                  58 – 71 <span className="text-xs font-sans font-semibold text-[#5C6660]">units</span>
                </div>
                <div className="mt-1 text-sm font-bold font-mono tabular-nums text-[#163D33]">
                  Rs. 1,620 – Rs. 3,672
                </div>
                <p className="text-[11px] text-[#5C6660] mt-2 leading-normal">
                  Strictly deterministic calculation based on official PUCSL domestic tariffs.
                </p>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-[11px] font-medium text-[#5C6660] mb-1">
                  <span>Current 60-Slab Target</span>
                  <span className="font-bold font-mono tabular-nums text-amber-700">82%</span>
                </div>
                <div className="w-full bg-[#E4E2DA] rounded-full h-2 overflow-hidden">
                  <div className="bg-[#0F2922] h-2 rounded-full w-[82%]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Showcase Section */}
      <section id="features" className="py-20 px-4 max-w-4xl mx-auto border-t border-black/[0.06]">
        <div className="text-center mb-14">
          <div className="apple-kicker justify-center mb-2">
            <span>Essential Intelligence</span>
          </div>
          <h2 className="text-3xl font-extrabold text-black tracking-tight">
            Designed for Sri Lankan households.
          </h2>
          <p className="text-sm text-gray-500 mt-2 max-w-lg mx-auto">
            Everything you need to stop surprise utility bills before the billing cycle closes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Feature Card 1 */}
          <div className="apple-sub-card p-6 flex flex-col justify-between hover:shadow-lg transition">
            <div>
              <div className="w-10 h-10 rounded-2xl bg-black text-white flex items-center justify-center mb-4 shadow-sm">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-black">Likely Range Projections</h3>
              <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                Rather than giving you an unreliable single number, we calculate a transparent confidence range (e.g. 58 to 71 units) and compute both boundaries deterministically.
              </p>
            </div>
            <div className="mt-6 pt-3 border-t border-black/[0.06] text-xs font-semibold text-black flex items-center justify-between">
              <span>Unbiased ML engine</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Feature Card 2 */}
          <div className="apple-sub-card p-6 flex flex-col justify-between hover:shadow-lg transition">
            <div>
              <div className="w-10 h-10 rounded-2xl bg-black text-white flex items-center justify-center mb-4 shadow-sm">
                <CloudSun className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-black">Weather Disaggregation</h3>
              <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                Separates routine household baseline usage from weather-driven cooling loads (using local Cooling Degree Days), showing why your meter accelerated.
              </p>
            </div>
            <div className="mt-6 pt-3 border-t border-black/[0.06] text-xs font-semibold text-black flex items-center justify-between">
              <span>Open-Meteo CDD live feed</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Feature Card 3 */}
          <div className="apple-sub-card p-6 flex flex-col justify-between hover:shadow-lg transition">
            <div>
              <div className="w-10 h-10 rounded-2xl bg-black text-white flex items-center justify-center mb-4 shadow-sm">
                <Camera className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-black">Sparse Weekend Logging</h3>
              <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                Enter your meter reading just once a week or fortnight. Type it manually or use camera OCR assist with mandatory confirmation to ensure 100% accuracy.
              </p>
            </div>
            <div className="mt-6 pt-3 border-t border-black/[0.06] text-xs font-semibold text-black flex items-center justify-between">
              <span>Prompt on weekends</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-black/[0.06] py-10 px-4 text-center text-xs text-gray-500 max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 rounded-md bg-black text-white flex items-center justify-center text-[10px] font-bold">
              <Zap className="w-3 h-3 fill-white" />
            </div>
            <span className="font-bold text-[#0F2922]">TariffIQ LK</span>
            <span>• © 2026 Deterministic Utility Engine</span>
          </div>

          <div className="flex space-x-5 font-medium text-gray-600">
            <Link href="/how-it-works" className="hover:text-black transition">How It Works</Link>
            <Link href="/anti-slab" className="hover:text-black transition">Anti-Slab Alert</Link>
            <Link href="/login" className="hover:text-black transition">Sign In</Link>
            <Link href="/register" className="hover:text-black transition">Register</Link>
            <Link href="/dashboard" className="hover:text-black transition">Dashboard</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
