"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Zap,
  TrendingDown,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  Calendar,
  Sliders,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  FadeInUp,
  StaggerContainer,
  StaggerItem,
  AnimatedProgressBar,
  AnimatedCounter,
} from "@/components/MotionPrimitives";

export default function AntiSlabPage() {
  const [selectedThreshold, setSelectedThreshold] = useState<30 | 60 | 90>(60);
  const [projectedUnits, setProjectedUnits] = useState<number>(64);
  const [daysLeft, setDaysLeft] = useState<number>(16);

  const getSlabDetails = (threshold: number) => {
    if (threshold === 30) {
      return {
        name: "30-Unit Lifeline Block",
        cliffCost: 420,
        safeBill: 540,
        crossedBill: 1180,
      };
    }
    if (threshold === 60) {
      return {
        name: "60-Unit Tier-1 Boundary",
        cliffCost: 1850,
        safeBill: 2150,
        crossedBill: 4120,
      };
    }
    return {
      name: "90-Unit High-Tariff Cliff",
      cliffCost: 3400,
      safeBill: 4850,
      crossedBill: 8450,
    };
  };

  const slab = getSlabDetails(selectedThreshold);
  const unitsOver = Math.max(0, projectedUnits - selectedThreshold);
  const isCrossing = projectedUnits > selectedThreshold;
  const dailyBudget =
    daysLeft > 0 ? Math.max(0, (selectedThreshold - Math.max(0, projectedUnits - daysLeft * 1.5)) / daysLeft) : 0;
  const progressPercent = Math.min(100, Math.round((projectedUnits / selectedThreshold) * 100));

  return (
    <div className="min-h-screen bg-[#F6F6F3] text-[#151515]">
      <Navbar />

      <main className="px-4 pt-12 pb-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          {/* Header */}
          <FadeInUp className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E4DE] bg-white px-4 py-1.5 text-xs font-medium text-[#151515]">
              <ShieldAlert className="h-3.5 w-3.5 text-[#E7A62B]" />
              <span>Anti-Slab Protection Engine</span>
            </div>
            <h1 className="tq-hero-title mt-6">
              Stop crossing tariff cliffs by surprise
              <span className="text-[#19B89A]">.</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[#777873] sm:text-lg">
              Sri Lankan domestic electricity bills jump sharply when you cross
              30, 60, or 90 kWh. Simulate your projected usage below to see how
              TariffQ calculates your daily unit budget.
            </p>
          </FadeInUp>

          {/* Interactive Simulator */}
          <FadeInUp delay={0.12} className="mt-14">
            <div className="tq-card p-6 sm:p-10">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                {/* Controls */}
                <div className="lg:col-span-5 space-y-7">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#151515]">
                    <Sliders className="h-4 w-4 text-[#19B89A]" />
                    <span>Interactive Slab Simulator</span>
                  </div>

                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#777873]">
                      Target Tariff Boundary
                    </label>
                    <div className="mt-3 grid grid-cols-3 gap-2.5">
                      {([30, 60, 90] as const).map((th) => (
                        <button
                          key={th}
                          type="button"
                          onClick={() => {
                            setSelectedThreshold(th);
                            setProjectedUnits(th + 4);
                          }}
                          className={`rounded-2xl border py-3 text-sm font-semibold transition-all ${
                            selectedThreshold === th
                              ? "border-[#102C24] bg-[#102C24] text-white shadow-sm"
                              : "border-[#E5E4DE] bg-[#F6F6F3] text-[#151515] hover:border-[#D2D0C8]"
                          }`}
                        >
                          {th} kWh
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-[#777873]">
                        Projected End-of-Cycle Units
                      </span>
                      <span className="font-bold tabular-nums text-[#151515]">
                        {projectedUnits} kWh
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={130}
                      value={projectedUnits}
                      onChange={(e) => setProjectedUnits(Number(e.target.value))}
                      className="mt-3 w-full accent-[#102C24]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-[#777873]">
                        Days Remaining in Cycle
                      </span>
                      <span className="font-bold tabular-nums text-[#151515]">
                        {daysLeft} days
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={28}
                      value={daysLeft}
                      onChange={(e) => setDaysLeft(Number(e.target.value))}
                      className="mt-3 w-full accent-[#102C24]"
                    />
                  </div>
                </div>

                {/* Live Output */}
                <div className="lg:col-span-7">
                  <div className="rounded-3xl border border-[#E5E4DE] bg-[#F6F6F3] p-6 sm:p-8 h-full flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#777873]">
                          {slab.name}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                            isCrossing
                              ? "bg-[#D94C45]/15 text-[#D94C45]"
                              : "bg-[#19B89A]/15 text-[#102C24]"
                          }`}
                        >
                          {isCrossing ? (
                            <>
                              <AlertTriangle className="h-3.5 w-3.5" />
                              <span>Exceeding by {unitsOver} units</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#19B89A]" />
                              <span>Safely within slab</span>
                            </>
                          )}
                        </span>
                      </div>

                      <div className="mt-6 flex items-baseline justify-between">
                        <div>
                          <p className="text-4xl font-extrabold tabular-nums text-[#151515]">
                            <AnimatedCounter value={projectedUnits} />{" "}
                            <span className="text-base font-medium text-[#777873]">
                              / {selectedThreshold} kWh
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-[#777873]">Est. Bill</p>
                          <p className="text-xl font-bold tabular-nums text-[#102C24]">
                            LKR{" "}
                            {(isCrossing
                              ? slab.crossedBill
                              : slab.safeBill
                            ).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <AnimatedProgressBar
                          percent={progressPercent}
                          colorClass={
                            isCrossing ? "bg-[#D94C45]" : "bg-[#19B89A]"
                          }
                          heightClass="h-3"
                        />
                      </div>
                    </div>

                    <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-2xl border border-[#E5E4DE] bg-white p-4">
                        <div className="flex items-center gap-1.5 text-xs text-[#777873]">
                          <TrendingDown className="h-3.5 w-3.5 text-[#D94C45]" />
                          <span>Potential Saving</span>
                        </div>
                        <p className="mt-1.5 text-lg font-bold tabular-nums text-[#151515]">
                          LKR {isCrossing ? slab.cliffCost.toLocaleString() : "0"}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[#E5E4DE] bg-white p-4">
                        <div className="flex items-center gap-1.5 text-xs text-[#777873]">
                          <Zap className="h-3.5 w-3.5 text-[#19B89A]" />
                          <span>Daily Cap</span>
                        </div>
                        <p className="mt-1.5 text-lg font-bold tabular-nums text-[#151515]">
                          {dailyBudget.toFixed(1)} kWh/d
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[#E5E4DE] bg-white p-4">
                        <div className="flex items-center gap-1.5 text-xs text-[#777873]">
                          <Calendar className="h-3.5 w-3.5 text-[#102C24]" />
                          <span>Window</span>
                        </div>
                        <p className="mt-1.5 text-lg font-bold tabular-nums text-[#151515]">
                          {daysLeft} days
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </FadeInUp>

          {/* CTA */}
          <StaggerContainer className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            <StaggerItem>
              <div className="tq-card p-8 flex flex-col justify-between h-full">
                <div>
                  <h3 className="text-xl font-bold text-[#151515]">
                    Track your real meter readings
                  </h3>
                  <p className="mt-2 text-sm text-[#777873]">
                    Connect your household profile to get live Anti-Slab Alerts
                    based on your actual CEB, LECO, or NWSDB readings.
                  </p>
                </div>
                <Link
                  href="/dashboard"
                  className="tq-btn-primary mt-6 inline-flex w-fit items-center gap-2 px-6 py-3 text-sm"
                >
                  <span>Open Live Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="tq-card p-8 flex flex-col justify-between h-full bg-[#102C24] text-white border-[#102C24]">
                <div>
                  <h3 className="text-xl font-bold">
                    How our prediction engine works
                  </h3>
                  <p className="mt-2 text-sm text-white/75">
                    Learn how sparse weekend readings and weather disaggregation
                    produce reliable 80% confidence ranges.
                  </p>
                </div>
                <Link
                  href="/how-it-works"
                  className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-[#19B89A] px-6 py-3 text-sm font-semibold text-[#102C24]"
                >
                  <span>Explore Methodology</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </main>

      <Footer />
    </div>
  );
}
