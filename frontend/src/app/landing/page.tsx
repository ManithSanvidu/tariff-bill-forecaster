"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap,
  Droplets,
  ArrowRight,
  AlertTriangle,
  TrendingUp,
  CloudSun,
  CalendarCheck,
  BellRing,
  BarChart3,
  Sparkles,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  FadeInUp,
  StaggerContainer,
  StaggerItem,
  FloatingElement,
  AnimatedProgressBar,
  AnimatedCounter,
} from "@/components/MotionPrimitives";

const FEATURES = [
  {
    icon: TrendingUp,
    title: "Likely Range Projections",
    description:
      "Predict monthly consumption using sparse meter readings. Display realistic 80% confidence ranges instead of brittle single-number guesses.",
    tag: "Forecasting",
  },
  {
    icon: CloudSun,
    title: "Weather Disaggregation",
    description:
      "Separate your household baseline load from weather-driven cooling and fan usage during warm Sri Lankan afternoons.",
    tag: "Intelligence",
  },
  {
    icon: CalendarCheck,
    title: "Sparse Weekend Logging",
    description:
      "Record meter readings whenever convenient—once a week or on weekends—without requiring daily manual tracking or smart meters.",
    tag: "Zero Hardware",
  },
  {
    icon: BellRing,
    title: "Anti-Slab Alerts",
    description:
      "Receive timely early warnings days before crossing expensive CEB, LECO, or NWSDB tariff slab boundaries.",
    tag: "Core Protection",
  },
  {
    icon: Zap,
    title: "Electricity Bill Forecasting",
    description:
      "Model projected electricity expenses accurately using official CEB and LECO domestic tiered tariff blocks and fixed charges.",
    tag: "CEB · LECO",
  },
  {
    icon: Droplets,
    title: "Water Bill Forecasting",
    description:
      "Predict domestic water bills using NWSDB volumetric slab structures so you spot leaks and high-usage weeks early.",
    tag: "NWSDB",
  },
  {
    icon: BarChart3,
    title: "Consumption Analytics",
    description:
      "Visualize historical consumption, daily burn rates, and seasonal usage patterns in a clean financial-grade ledger.",
    tag: "Analytics",
  },
  {
    icon: Sparkles,
    title: "Household Intelligence",
    description:
      "Get actionable daily unit budgets and appliance-level recommendations to stay comfortably inside your target tariff slab.",
    tag: "Actionable",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Record Your Meter",
    description:
      "Enter your electricity or water meter reading manually—or scan it with your phone camera. No smart meter hardware required.",
  },
  {
    num: "02",
    title: "TariffQ Analyzes Your Usage",
    description:
      "Our prediction engine calculates your daily run-rate, separates weather-driven load, and maps your trajectory against Sri Lankan tariff slabs.",
  },
  {
    num: "03",
    title: "Stay Ahead of Your Bill",
    description:
      "Receive likely end-of-month bill ranges, daily unit budgets, and Anti-Slab Alerts before you cross a costly billing cliff.",
  },
];

const FAQS = [
  {
    q: "Do I need a smart meter to use TariffQ?",
    a: "No. TariffQ is built specifically for standard analog and digital meters in Sri Lankan homes. Just log a reading every few days or on weekends.",
  },
  {
    q: "Which utility providers are supported?",
    a: "TariffQ models domestic tiered tariff structures for Ceylon Electricity Board (CEB), Lanka Electricity Company (LECO), and the National Water Supply & Drainage Board (NWSDB).",
  },
  {
    q: "How do Anti-Slab Alerts work?",
    a: "Because Sri Lankan utility bills jump sharply when you cross unit thresholds (like 60, 90, or 120 kWh), TariffQ projects your end-of-cycle total and warns you days in advance with a recommended daily unit budget.",
  },
  {
    q: "Does TariffQ work offline?",
    a: "Yes. You can log meter readings offline; they are queued locally and synced automatically once your connection returns.",
  },
];

export default function LandingPage() {
  const [currentUser, setCurrentUser] = useState<{ name?: string } | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const userStr = localStorage.getItem("user_info");
    if (userStr) {
      try {
        setCurrentUser(JSON.parse(userStr));
      } catch {
        // ignore invalid json
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#F6F6F3] text-[#151515]">
      <Navbar />

      <main>
        {/* HERO SECTION - Matching Uploaded Reference Composition */}
        <section className="relative overflow-hidden bg-[#F6F6F3] pt-6 pb-0">
          {/* Background Hero Image blended seamlessly on the right */}
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="relative min-h-[540px] lg:min-h-[600px] flex items-center">
              {/* Right-aligned blended architectural meter image */}
              <div className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[62%] overflow-hidden rounded-3xl lg:rounded-none">
                <Image
                  src="/images/hero-meters.png"
                  alt="Sri Lankan modern home with digital electricity and water meters"
                  fill
                  priority
                  className="object-cover object-right opacity-25 lg:opacity-100"
                />
                {/* Soft left-to-right gradient mask so text on left is 100% crisp */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#F6F6F3] via-[#F6F6F3]/85 to-transparent lg:via-[#F6F6F3]/40" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#F6F6F3] via-transparent to-[#F6F6F3]/30" />
              </div>

              {/* Left Editorial Copy */}
              <div className="relative z-10 max-w-xl py-12 lg:py-16">
                <FadeInUp delay={0.04}>
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E4DE] bg-white/95 px-4 py-1.5 text-xs font-medium text-[#151515] shadow-sm">
                    <span className="h-2 w-2 rounded-full bg-[#19B89A]" />
                    <span>Built for Sri Lankan Households · CEB · LECO · NWSDB</span>
                  </div>
                </FadeInUp>

                <FadeInUp delay={0.1}>
                  <h1 className="tq-hero-title mt-7">
                    A useful predictor
                    <br />
                    for tiered bills
                    <span className="text-[#19B89A]">.</span>
                  </h1>
                </FadeInUp>

                <FadeInUp delay={0.18}>
                  <p className="mt-6 max-w-lg text-base leading-relaxed text-[#777873] sm:text-lg">
                    TariffQ brings sparse meter tracking, forward-looking
                    run-rate forecasts, weather disaggregation, and timely
                    Anti-Slab Alerts right before expensive billing cycle cliffs.
                  </p>
                </FadeInUp>

                <FadeInUp delay={0.24}>
                  <div className="mt-8 flex flex-wrap items-center gap-3.5">
                    <Link
                      href={currentUser ? "/dashboard" : "/register"}
                      className="tq-btn-primary inline-flex items-center gap-2.5 px-7 py-3.5 text-sm sm:text-base"
                    >
                      <Zap className="h-4 w-4 text-[#19B89A]" />
                      <span>Protect Your Household Bill</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/dashboard"
                      className="tq-btn-secondary inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base"
                    >
                      <BarChart3 className="h-4 w-4 text-[#102C24]" />
                      <span>Explore Live Dashboard</span>
                    </Link>
                  </div>
                </FadeInUp>
              </div>
            </div>
          </div>

          {/* Bottom 8-Item Feature Strip anchored to Hero */}
          <div className="relative z-10 border-t border-b border-[#E5E4DE] bg-white/80 backdrop-blur-md">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E4DE]">
                {FEATURES.map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <a
                      key={feat.title}
                      href="#features"
                      className="group flex flex-col items-center justify-center px-3 py-5 text-center transition-colors hover:bg-[#F6F6F3]/80"
                    >
                      <Icon className="h-5 w-5 text-[#151515] transition-transform duration-200 group-hover:scale-110 group-hover:text-[#102C24]" />
                      <span className="mt-2.5 text-xs font-medium leading-tight text-[#151515]">
                        {feat.title}
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ANTI-SLAB ALERT SHOWCASE */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <FadeInUp>
              <div className="tq-card overflow-hidden p-8 sm:p-12">
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                  <div className="lg:col-span-6">
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#E7A62B]/15 px-3.5 py-1 text-xs font-semibold text-[#B4780C]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>Anti-Slab Alert · Illustrative Preview</span>
                    </div>
                    <h2 className="tq-section-title mt-5">
                      You&apos;re approaching your next electricity tariff slab.
                    </h2>
                    <p className="mt-4 text-base leading-relaxed text-[#777873]">
                      Crossing from 60 to 61 units triggers a higher per-unit
                      rate and fixed charge. TariffQ spots the trajectory early
                      and gives you a clear daily unit budget.
                    </p>
                    <div className="mt-7 flex flex-wrap gap-3">
                      <Link
                        href="/anti-slab"
                        className="tq-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm"
                      >
                        <span>Simulate Your Slab Risk</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <div className="rounded-3xl border border-[#E5E4DE] bg-[#F6F6F3] p-6 sm:p-8">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#777873]">
                          Cycle Progress
                        </span>
                        <span className="rounded-full bg-[#E7A62B]/20 px-3 py-1 text-xs font-semibold text-[#9A6507]">
                          16 days remaining
                        </span>
                      </div>

                      <div className="mt-5 flex items-baseline justify-between">
                        <div>
                          <span className="text-4xl font-extrabold tabular-nums text-[#151515]">
                            <AnimatedCounter value={58} />
                          </span>
                          <span className="ml-2 text-sm text-[#777873]">
                            / 60 units boundary
                          </span>
                        </div>
                        <span className="text-sm font-semibold text-[#D94C45]">
                          Proj: 64–71 units
                        </span>
                      </div>

                      <div className="mt-4">
                        <AnimatedProgressBar
                          percent={88}
                          colorClass="bg-[#E7A62B]"
                          heightClass="h-3"
                        />
                      </div>

                      <div className="mt-6 grid grid-cols-2 gap-3">
                        <div className="rounded-2xl bg-white p-4 border border-[#E5E4DE]">
                          <p className="text-xs text-[#777873]">
                            Est. Slab Jump Impact
                          </p>
                          <p className="mt-1 text-lg font-bold tabular-nums text-[#D94C45]">
                            +LKR 1,850
                          </p>
                        </div>
                        <div className="rounded-2xl bg-white p-4 border border-[#E5E4DE]">
                          <p className="text-xs text-[#777873]">
                            Recommended Daily Cap
                          </p>
                          <p className="mt-1 text-lg font-bold tabular-nums text-[#102C24]">
                            1.1 kWh / day
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </FadeInUp>
          </div>
        </section>

        {/* ESSENTIAL FEATURES SECTION */}
        <section id="features" className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <FadeInUp className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#19B89A]">
                Capabilities
              </p>
              <h2 className="tq-section-title mt-3">
                Designed for Sri Lankan households.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#777873] sm:text-lg">
                Everything you need to stop surprise utility bills before the
                billing cycle closes.
              </p>
            </FadeInUp>

            <StaggerContainer className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <StaggerItem key={feat.title}>
                    <div className="tq-card flex h-full flex-col justify-between p-6 transition-transform duration-200 hover:-translate-y-1">
                      <div>
                        <div className="flex items-center justify-between">
                          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#102C24] text-[#19B89A]">
                            <Icon className="h-5 w-5" />
                          </div>
                          <span className="rounded-full bg-[#F6F6F3] px-2.5 py-1 text-[11px] font-medium text-[#777873]">
                            {feat.tag}
                          </span>
                        </div>
                        <h3 className="mt-5 text-lg font-bold tracking-tight text-[#151515]">
                          {feat.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#777873]">
                          {feat.description}
                        </p>
                      </div>
                    </div>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <FadeInUp className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#19B89A]">
                  Workflow
                </p>
                <h2 className="tq-section-title mt-3">
                  Three steps to bill clarity.
                </h2>
              </div>
              <Link
                href="/how-it-works"
                className="tq-btn-secondary inline-flex w-fit items-center gap-2 px-5 py-2.5 text-sm"
              >
                <span>See Detailed Methodology</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </FadeInUp>

            <StaggerContainer className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {STEPS.map((step) => (
                <StaggerItem key={step.num}>
                  <div className="tq-card h-full p-8">
                    <span className="text-4xl font-extrabold tracking-tight text-[#19B89A]">
                      {step.num}
                    </span>
                    <h3 className="mt-5 text-xl font-bold text-[#151515]">
                      {step.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#777873]">
                      {step.description}
                    </p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <FadeInUp className="text-center">
              <h2 className="tq-section-title">Frequently asked questions</h2>
              <p className="mt-3 text-base text-[#777873]">
                Clear answers about TariffQ, Sri Lankan tariff slabs, and
                offline logging.
              </p>
            </FadeInUp>

            <div className="mt-10 space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl border border-[#E5E4DE] bg-white px-6 py-4"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between text-left"
                    >
                      <span className="text-base font-semibold text-[#151515]">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#777873] transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="overflow-hidden"
                        >
                          <p className="pt-3 text-sm leading-relaxed text-[#777873]">
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <FadeInUp>
              <div className="rounded-[32px] bg-[#102C24] px-8 py-14 text-center text-white sm:px-14 sm:py-20">
                <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-[#19B89A]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Free for Sri Lankan Households</span>
                </div>
                <h2 className="mx-auto mt-6 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl">
                  Take control of your next utility bill.
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-base text-white/75">
                  Start logging sparse meter readings today and get early
                  warnings before crossing expensive tariff slabs.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-4">
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-2 rounded-full bg-[#19B89A] px-7 py-3.5 text-sm font-semibold text-[#102C24] transition-transform hover:-translate-y-0.5"
                  >
                    <span>Get Started Free</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                  >
                    <span>Open Dashboard</span>
                  </Link>
                </div>
              </div>
            </FadeInUp>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
