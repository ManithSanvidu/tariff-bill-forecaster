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
  const { t } = useLanguage();
  const [monthlyKwh, setMonthlyKwh] = useState(220);
  const [systemKwp, setSystemKwp] = useState(3);
  const [installCostLkr, setInstallCostLkr] = useState(950000);
  const [horizonYears, setHorizonYears] = useState<5 | 10 | 15 | 20 | 25>(15);
  const [roi, setRoi] = useState<SolarROIResponse | null>(null);

  useEffect(() => {
    const hid =
      typeof window !== "undefined" ? localStorage.getItem("household_id") : null;
    const targetId = hid && hid.trim().length > 0 ? hid.trim() : "preview";
    fetchSolarROI(targetId, monthlyKwh, systemKwp, installCostLkr, horizonYears).then(setRoi);
  }, [monthlyKwh, systemKwp, installCostLkr, horizonYears]);

  return (
    <main className="min-h-screen px-4 py-6 sm:px-8 max-w-6xl mx-auto space-y-6">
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
            <Sun className="w-5 h-5 text-amber-500" />
            <h1 className="text-xl font-bold text-slate-900">
              {t.solarTitle}
            </h1>
          </div>
        </div>
        {roi?.is_fallback && (
          <span className="inline-flex items-center gap-1 text-xs bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full">
            <AlertCircle className="w-3.5 h-3.5" />
            {t.solarPreviewBadge}
          </span>
        )}
      </header>

      {/* Inputs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-xl border border-slate-200 bg-white">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            {t.solarMonthlyUsage}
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
            {t.solarSystemSize}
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
            {t.solarInstallCost}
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
        <section className="p-5 rounded-xl border border-slate-200 bg-white space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold text-slate-900">
              {horizonYears}-Year {t.solarCashFlowTitle}
            </h2>
            <div className="flex items-center gap-1.5">
              {([5, 10, 15, 20, 25] as const).map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setHorizonYears(yr)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                    horizonYears === yr
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {yr}y
                </button>
              ))}
            </div>
          </div>
          {roi.is_fallback && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Fallback assumptions: 125 kWh/kWp/month generation, LKR 27/kWh Net Accounting export rate, LKR 31/kWh Net Plus feed-in tariff.
            </p>
          )}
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
