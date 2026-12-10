"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Sun, ArrowLeft, AlertCircle } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  ReferenceLine,
} from "recharts";
import { fetchSolarROI, SolarROIResponse } from "../lib/api";
import { useLanguage } from "../lib/useLanguage";

export default function SolarROIPage() {
  useLanguage();
  const [monthlyKwh, setMonthlyKwh] = useState(220);
  const [systemKwp, setSystemKwp] = useState(3);
  const [installCostLkr, setInstallCostLkr] = useState(950000);
  const [roi, setRoi] = useState<SolarROIResponse | null>(null);

  useEffect(() => {
    fetchSolarROI(1, monthlyKwh, systemKwp, installCostLkr).then(setRoi);
  }, [monthlyKwh, systemKwp, installCostLkr]);

  return (
    <main className="min-h-screen px-4 py-6 sm:px-8 max-w-6xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Link>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-2">
            <Sun className="w-5 h-5 text-amber-500" />
            <h1 className="text-xl font-bold text-slate-900">
              Solar ROI &amp; Payback Dashboard
            </h1>
          </div>
        </div>
        {roi?.is_fallback && (
          <span className="inline-flex items-center gap-1 text-xs bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full">
            <AlertCircle className="w-3.5 h-3.5" />
            Preview Mode (Awaiting Solar ROI API)
          </span>
        )}
      </header>

      {/* Inputs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-xl border border-slate-200 bg-white">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Monthly Usage (kWh)
          </label>
          <input
            type="number"
            min={30}
            max={2000}
            value={monthlyKwh}
            onChange={(e) => setMonthlyKwh(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            System Size (kWp)
          </label>
          <input
            type="number"
            min={1}
            max={20}
            step={0.5}
            value={systemKwp}
            onChange={(e) => setSystemKwp(Number(e.target.value) || 1)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Installation Cost (LKR)
          </label>
          <input
            type="number"
            min={100000}
            step={50000}
            value={installCostLkr}
            onChange={(e) => setInstallCostLkr(Number(e.target.value) || 100000)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
          />
        </div>
      </section>

      {/* Scheme Comparison Cards */}
      {roi && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {roi.schemes.map((s) => (
            <div
              key={s.scheme}
              className="p-5 rounded-xl border border-slate-200 bg-white space-y-2"
            >
              <h2 className="font-semibold text-slate-900">{s.scheme}</h2>
              <p className="text-2xl font-bold tabular-nums text-teal-700">
                LKR {s.monthly_savings_lkr.toLocaleString()}/mo
              </p>
              <div className="flex justify-between text-xs text-slate-600 pt-1">
                <span>Payback: {s.payback_years} yrs</span>
                <span>Annual ROI: {s.annual_roi_pct}%</span>
              </div>
              <p className="text-xs text-slate-500 pt-1">{s.summary}</p>
            </div>
          ))}
        </section>
      )}

      {/* Break-Even Chart */}
      {roi && (
        <section className="p-5 rounded-xl border border-slate-200 bg-white">
          <h2 className="font-semibold text-slate-900 mb-4">
            15-Year Cumulative Cash Flow (LKR)
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={roi.yearly_cashflow}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" />
                <YAxis />
                <Tooltip />
                <Legend />
                <ReferenceLine y={0} stroke="#64748b" strokeDasharray="3 3" />
                <Line
                  type="monotone"
                  dataKey="net_metering"
                  name="Net Metering"
                  stroke="#0f766e"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="net_accounting"
                  name="Net Accounting"
                  stroke="#0284c7"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="net_plus"
                  name="Net Plus"
                  stroke="#d97706"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </main>
  );
}
