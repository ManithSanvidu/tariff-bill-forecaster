"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Zap,
  ArrowRight,
  Cpu,
  Sliders,
  BarChart3,
  CloudSun,
  ShieldAlert,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  FadeInUp,
  StaggerContainer,
  StaggerItem,
  AnimatedProgressBar,
} from "@/components/MotionPrimitives";

export default function HowItWorksPage() {
  const [dayElapsed, setDayElapsed] = useState<number>(14);
  const [unitsUsed, setUnitsUsed] = useState<number>(32);
  const [targetSlab, setTargetSlab] = useState<number>(60);

  const cycleDays = 30;
  const remainingDays = Math.max(1, cycleDays - dayElapsed);
  const dailyRate = dayElapsed > 0 ? unitsUsed / dayElapsed : 0;
  const projectedTotal = Math.round(dailyRate * cycleDays);
  const lowRange = Math.max(unitsUsed, Math.round(projectedTotal * 0.92));
  const highRange = Math.round(projectedTotal * 1.09);
  const safeDailyBudget = Math.max(0, (targetSlab - unitsUsed) / remainingDays);

  return (
    <div className="min-h-screen bg-[#F6F6F3] text-[#151515]">
      <Navbar />

      <main className="px-4 pt-12 pb-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <FadeInUp className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E4DE] bg-white px-4 py-1.5 text-xs font-medium text-[#151515]">
              <Cpu className="h-3.5 w-3.5 text-[#19B89A]" />
              <span>Methodology &amp; Forecasting Engine</span>
            </div>
            <h1 className="tq-hero-title mt-6">
              Sparse readings in.
              <br />
              Clear bill forecasts out
              <span className="text-[#19B89A]">.</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[#777873] sm:text-lg">
              You don&apos;t need smart meters or daily logging. TariffQ turns
              occasional manual readings into likely consumption ranges,
              weather-adjusted baselines, and actionable daily budgets.
            </p>
          </FadeInUp>

          {/* 3-Step Architecture */}
          <StaggerContainer className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
            <StaggerItem>
              <div className="tq-card h-full p-8">
                <span className="text-4xl font-extrabold text-[#19B89A]">
                  01
                </span>
                <h3 className="mt-5 text-xl font-bold text-[#151515]">
                  Record Your Meter
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#777873]">
                  Log your electricity or water meter reading whenever it&apos;s
                  convenient—even offline. Use manual entry or camera OCR.
                </p>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="tq-card h-full p-8">
                <span className="text-4xl font-extrabold text-[#19B89A]">
                  02
                </span>
                <h3 className="mt-5 text-xl font-bold text-[#151515]">
                  Disaggregate &amp; Project
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#777873]">
                  Our engine separates baseline appliance load from
                  weather-driven cooling, computing an 80% confidence range.
                </p>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="tq-card h-full p-8">
                <span className="text-4xl font-extrabold text-[#19B89A]">
                  03
                </span>
                <h3 className="mt-5 text-xl font-bold text-[#151515]">
                  Stay Under Your Slab
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#777873]">
                  If your projected range approaches a CEB, LECO, or NWSDB
                  tariff cliff, TariffQ alerts you with a daily unit cap.
                </p>
              </div>
            </StaggerItem>
          </StaggerContainer>

          {/* Interactive Run-Rate Simulator */}
          <FadeInUp delay={0.12} className="mt-14">
            <div className="tq-card p-6 sm:p-10">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                <div className="lg:col-span-5 space-y-6">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#151515]">
                    <Sliders className="h-4 w-4 text-[#19B89A]" />
                    <span>Live Run-Rate Simulator</span>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[#777873]">Days Elapsed</span>
                      <span className="font-bold tabular-nums">
                        Day {dayElapsed} of 30
                      </span>
                    </div>
                    <input
                      type="range"
                      min={3}
                      max={27}
                      value={dayElapsed}
                      onChange={(e) => setDayElapsed(Number(e.target.value))}
                      className="mt-2.5 w-full accent-[#102C24]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[#777873]">Units Used So Far</span>
                      <span className="font-bold tabular-nums">
                        {unitsUsed} kWh
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={110}
                      value={unitsUsed}
                      onChange={(e) => setUnitsUsed(Number(e.target.value))}
                      className="mt-2.5 w-full accent-[#102C24]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[#777873]">Target Slab Cap</span>
                      <span className="font-bold tabular-nums">
                        {targetSlab} kWh
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                      {[30, 60, 90].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setTargetSlab(s)}
                          className={`rounded-xl border py-2 text-xs font-semibold ${
                            targetSlab === s
                              ? "border-[#102C24] bg-[#102C24] text-white"
                              : "border-[#E5E4DE] bg-[#F6F6F3] text-[#151515]"
                          }`}
                        >
                          {s} kWh
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="rounded-3xl border border-[#E5E4DE] bg-[#F6F6F3] p-6 sm:p-8 h-full flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#777873]">
                        Projected End-of-Cycle Range
                      </p>
                      <p className="mt-2 text-4xl font-extrabold tabular-nums text-[#151515]">
                        {lowRange}–{highRange}{" "}
                        <span className="text-base font-medium text-[#777873]">
                          kWh
                        </span>
                      </p>
                      <p className="mt-1 text-sm text-[#777873]">
                        Current burn rate: {dailyRate.toFixed(2)} kWh/day
                      </p>

                      <div className="mt-5">
                        <AnimatedProgressBar
                          percent={Math.min(100, (projectedTotal / targetSlab) * 100)}
                          colorClass={
                            projectedTotal > targetSlab
                              ? "bg-[#E7A62B]"
                              : "bg-[#19B89A]"
                          }
                          heightClass="h-3"
                        />
                      </div>
                    </div>

                    <div className="mt-8 grid grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-[#E5E4DE] bg-white p-4">
                        <div className="flex items-center gap-1.5 text-xs text-[#777873]">
                          <CloudSun className="h-3.5 w-3.5 text-[#19B89A]" />
                          <span>Safe Daily Budget</span>
                        </div>
                        <p className="mt-1 text-lg font-bold tabular-nums text-[#102C24]">
                          {safeDailyBudget.toFixed(2)} kWh/day
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[#E5E4DE] bg-white p-4">
                        <div className="flex items-center gap-1.5 text-xs text-[#777873]">
                          <ShieldAlert className="h-3.5 w-3.5 text-[#E7A62B]" />
                          <span>Slab Status</span>
                        </div>
                        <p className="mt-1 text-lg font-bold text-[#151515]">
                          {projectedTotal > targetSlab
                            ? "Approaching Cliff"
                            : "On Track"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </FadeInUp>

          {/* Bottom CTA */}
          <FadeInUp className="mt-12 text-center">
            <Link
              href="/dashboard"
              className="tq-btn-primary inline-flex items-center gap-2 px-7 py-3.5 text-sm"
            >
              <Zap className="h-4 w-4 text-[#19B89A]" />
              <span>Try It With Your Own Readings</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </FadeInUp>
        </div>
      </main>

      <Footer />
    </div>
  );
}
