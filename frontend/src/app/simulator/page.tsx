"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Sliders,
  ArrowLeft,
  Zap,
  TrendingDown,
  AlertCircle,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { DisaggregationResponse, fetchDisaggregation } from "../lib/api";
import { useLanguage } from "../lib/useLanguage";

function estimateCebBill(kwh: number): { bill: number; slab: string } {
  const units = Math.max(0, Math.round(kwh));
  if (units <= 30) {
    return { bill: Math.round(units * 12 + 180), slab: "Slab 1A (0–30 kWh)" };
  }
  if (units <= 60) {
    return {
      bill: Math.round(30 * 12 + (units - 30) * 30 + 360),
      slab: "Slab 1B (31–60 kWh)",
    };
  }
  if (units <= 90) {
    return {
      bill: Math.round(units * 42 + 480),
      slab: "Slab 2A (61–90 kWh)",
    };
  }
  if (units <= 120) {
    return {
      bill: Math.round(90 * 42 + (units - 90) * 50 + 1180),
      slab: "Slab 2B (91–120 kWh)",
    };
  }
  if (units <= 180) {
    return {
      bill: Math.round(90 * 42 + (units - 90) * 50 + 1720),
      slab: "Slab 2C (121–180 kWh)",
    };
  }
  return {
    bill: Math.round(90 * 42 + 90 * 50 + (units - 180) * 75 + 2150),
    slab: "Slab 2D (181+ kWh)",
  };
}

export default function SimulatorPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<DisaggregationResponse | null>(null);
  const [acReductionHrs, setAcReductionHrs] = useState(1);
  const [pumpReductionCycles, setPumpReductionCycles] = useState(1);
  const [ledSwapPct, setLedSwapPct] = useState(20);

  useEffect(() => {
    const hid =
      typeof window !== "undefined" ? localStorage.getItem("household_id") : null;
    if (hid && hid.trim().length > 0) {
      fetchDisaggregation(hid.trim()).then(setData);
    } else {
      fetchDisaggregation("preview").then(setData);
    }
  }, []);

  const baselineKwh = data?.total_kwh ?? 165;

  const simulation = useMemo(() => {
    const acSaved = acReductionHrs * 1.1 * 30; // ~1.1 kW AC * 30 days
    const pumpSaved = pumpReductionCycles * 0.45 * 30; // ~0.45 kWh/cycle * 30 days
    const lightingSaved = (ledSwapPct / 100) * 20;

    const simulatedKwh = Math.max(
      20,
      Math.round(baselineKwh - acSaved - pumpSaved - lightingSaved)
    );
    const base = estimateCebBill(baselineKwh);
    const sim = estimateCebBill(simulatedKwh);
    const savingsLkr = Math.max(0, base.bill - sim.bill);

    return {
      simulatedKwh,
      baseBill: base.bill,
      baseSlab: base.slab,
      simBill: sim.bill,
      simSlab: sim.slab,
      savingsLkr,
      chartData: [
        { name: "Current", kwh: baselineKwh, lkr: base.bill },
        { name: "Simulated", kwh: simulatedKwh, lkr: sim.bill },
      ],
    };
  }, [baselineKwh, acReductionHrs, pumpReductionCycles, ledSwapPct]);

  return (
    <main className="min-h-screen px-4 py-6 sm:px-8 max-w-5xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.backToDashboard}
          </Link>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-teal-700" />
            <h1 className="text-xl font-bold text-slate-900">
              {t.simulatorTitle}
            </h1>
          </div>
        </div>
        {data?.is_fallback && (
          <span className="inline-flex items-center gap-1 text-xs bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full">
            <AlertCircle className="w-3.5 h-3.5" />
            {t.simPreviewBadge}
          </span>
        )}
      </header>

      {/* Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 bg-white">
          <p className="text-xs text-slate-500">{t.simProjectedUsage}</p>
          <p className="text-2xl font-bold tabular-nums text-slate-900">
            {simulation.simulatedKwh} kWh
          </p>
          <p className="text-xs text-slate-500 mt-1">{simulation.simSlab}</p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 bg-white">
          <p className="text-xs text-slate-500">{t.simProjectedBill}</p>
          <p className="text-2xl font-bold tabular-nums text-teal-700">
            LKR {simulation.simBill.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            vs LKR {simulation.baseBill.toLocaleString()} current
          </p>
        </div>
        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50">
          <p className="text-xs text-emerald-700 font-medium flex items-center gap-1">
            <TrendingDown className="w-3.5 h-3.5" />
            {t.simEstSavings}
          </p>
          <p className="text-2xl font-bold tabular-nums text-emerald-800">
            LKR {simulation.savingsLkr.toLocaleString()}
          </p>
          <p className="text-xs text-emerald-700 mt-1">
            {baselineKwh - simulation.simulatedKwh} kWh reduced
          </p>
        </div>
      </section>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Sliders */}
        <section className="p-5 rounded-xl border border-slate-200 bg-white space-y-5">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2">
            <Zap className="w-4 h-4 text-teal-700" />
            {t.simAdjustHabits}
          </h2>

          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-slate-700">Reduce AC Usage (hrs/day)</span>
              <span className="font-mono font-semibold">{acReductionHrs} hrs</span>
            </div>
            <input
              type="range"
              min={0}
              max={6}
              step={0.5}
              value={acReductionHrs}
              onChange={(e) => setAcReductionHrs(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-slate-700">Cut Water Pump Cycles / day</span>
              <span className="font-mono font-semibold">
                {pumpReductionCycles} cycles
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={4}
              step={1}
              value={pumpReductionCycles}
              onChange={(e) => setPumpReductionCycles(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-slate-700">LED / Efficient Lighting Swap</span>
              <span className="font-mono font-semibold">{ledSwapPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={10}
              value={ledSwapPct}
              onChange={(e) => setLedSwapPct(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>
        </section>

        {/* Chart */}
        <section className="p-5 rounded-xl border border-slate-200 bg-white">
          <h2 className="font-semibold text-slate-900 mb-4">
            {t.simChartTitle}
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={simulation.chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="lkr" fill="#0f766e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </main>
  );
}
