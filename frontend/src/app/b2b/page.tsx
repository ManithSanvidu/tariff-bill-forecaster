"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Plus,
  Download,
  AlertTriangle,
  ArrowLeft,
  Gauge,
  RefreshCw,
} from "lucide-react";
import {
  b2bApi,
  B2BOrganizationSummary,
  TenantStatement,
} from "../lib/api";
import { useLanguage } from "../lib/useLanguage";

export default function B2BPortalPage() {
  useLanguage();
  const [orgId, setOrgId] = useState<number | null>(null);
  const [orgIdInput, setOrgIdInput] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgType, setOrgType] = useState("landlord");

  const [summary, setSummary] = useState<B2BOrganizationSummary | null>(null);
  const [statements, setStatements] = useState<TenantStatement[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add Property form
  const [propName, setPropName] = useState("");
  const [propAddress, setPropAddress] = useState("");

  // Add Meter form
  const [selectedPropId, setSelectedPropId] = useState<number | "">("");
  const [meterUtility, setMeterUtility] = useState<"electricity" | "water">("electricity");
  const [meterNumber, setMeterNumber] = useState("");
  const [tenantName, setTenantName] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("tariffiq_b2b_org_id");
    if (saved) {
      const parsed = Number(saved);
      if (!Number.isNaN(parsed) && parsed > 0) {
        setOrgId(parsed);
      }
    }
  }, []);

  const loadOrgData = async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, stmtRes] = await Promise.all([
        b2bApi.getSummary(id),
        b2bApi.getTenantStatements(id),
      ]);
      setSummary(sumRes);
      setStatements(stmtRes.statements || []);
      if (sumRes.properties.length > 0 && selectedPropId === "") {
        setSelectedPropId(sumRes.properties[0].property_id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load organization");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orgId) {
      loadOrgData(orgId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId]);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const created = await b2bApi.createOrganization(orgName.trim(), orgType);
      localStorage.setItem("tariffiq_b2b_org_id", String(created.id));
      setOrgId(created.id);
      setOrgName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create organization");
    } finally {
      setLoading(false);
    }
  };

  const handleLoadById = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(orgIdInput);
    if (!Number.isNaN(parsed) && parsed > 0) {
      localStorage.setItem("tariffiq_b2b_org_id", String(parsed));
      setOrgId(parsed);
      setOrgIdInput("");
    }
  };

  const handleAddProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !propName.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await b2bApi.addProperty(orgId, propName.trim(), propAddress.trim());
      setPropName("");
      setPropAddress("");
      await loadOrgData(orgId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add property");
    } finally {
      setLoading(false);
    }
  };

  const handleAddMeter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPropId || !meterNumber.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await b2bApi.addMeter(Number(selectedPropId), {
        utility: meterUtility,
        meter_number: meterNumber.trim(),
        tenant_name: tenantName.trim() || undefined,
      });
      setMeterNumber("");
      setTenantName("");
      if (orgId) await loadOrgData(orgId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add meter");
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = () => {
    if (statements.length === 0) return;
    const headers = [
      "Property",
      "Tenant",
      "Utility",
      "Consumption",
      "Unit",
      "Estimated Bill (LKR)",
      "Slab",
      "High Slab",
    ];
    const rows = statements.map((s) => [
      s.property_name,
      s.tenant_name,
      s.utility,
      s.consumption,
      s.unit,
      s.estimated_bill_lkr,
      s.slab_label,
      s.high_slab ? "YES" : "NO",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tenant-statements-org-${orgId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
            <Building2 className="w-5 h-5 text-teal-700" />
            <h1 className="text-xl font-bold text-slate-900">
              B2B Multi-Property & Tenant Portal
            </h1>
          </div>
        </div>
        {orgId && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono bg-slate-100 px-2.5 py-1 rounded text-slate-700">
              Org #{orgId}
            </span>
            <button
              onClick={() => loadOrgData(orgId)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        )}
      </header>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {!orgId ? (
        <div className="grid md:grid-cols-2 gap-6">
          <form
            onSubmit={handleCreateOrg}
            className="p-5 rounded-xl border border-slate-200 bg-white shadow-sm space-y-4"
          >
            <h2 className="font-semibold text-slate-900">Create Organization</h2>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Organization Name
              </label>
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="e.g. Colombo Heights Apartments"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Type
              </label>
              <select
                value={orgType}
                onChange={(e) => setOrgType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="landlord">Landlord / Apartments</option>
                <option value="sme">SME / Co-Working</option>
                <option value="boarding">Boarding House</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800"
            >
              <Plus className="w-4 h-4" />
              Create Organization
            </button>
          </form>

          <form
            onSubmit={handleLoadById}
            className="p-5 rounded-xl border border-slate-200 bg-white shadow-sm space-y-4"
          >
            <h2 className="font-semibold text-slate-900">Load Existing Organization</h2>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Organization ID
              </label>
              <input
                type="number"
                min={1}
                required
                value={orgIdInput}
                onChange={(e) => setOrgIdInput(e.target.value)}
                placeholder="e.g. 1"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg border border-slate-300 bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
            >
              Load Organization
            </button>
          </form>
        </div>
      ) : (
        <>
          {/* KPIs */}
          {summary && (
            <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-white">
                <p className="text-xs text-slate-500">Properties</p>
                <p className="text-2xl font-bold tabular-nums text-slate-900">
                  {summary.total_properties}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-white">
                <p className="text-xs text-slate-500">Active Meters</p>
                <p className="text-2xl font-bold tabular-nums text-slate-900">
                  {summary.total_meters}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-white">
                <p className="text-xs text-slate-500">Aggregate Bill (LKR)</p>
                <p className="text-2xl font-bold tabular-nums text-teal-700">
                  {summary.total_estimated_bill_lkr.toLocaleString()}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-white">
                <p className="text-xs text-slate-500">High-Slab Alerts</p>
                <p className="text-2xl font-bold tabular-nums text-amber-600 flex items-center gap-1.5">
                  <AlertTriangle className="w-5 h-5" />
                  {summary.high_slab_alerts}
                </p>
              </div>
            </section>
          )}

          {/* Add Property & Meter */}
          <section className="grid md:grid-cols-2 gap-6">
            <form
              onSubmit={handleAddProperty}
              className="p-5 rounded-xl border border-slate-200 bg-white space-y-3"
            >
              <h2 className="font-semibold text-slate-900 text-sm">Add Property</h2>
              <input
                type="text"
                required
                value={propName}
                onChange={(e) => setPropName(e.target.value)}
                placeholder="Property Name (e.g. Block A)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={propAddress}
                onChange={(e) => setPropAddress(e.target.value)}
                placeholder="Address (optional)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Property
              </button>
            </form>

            <form
              onSubmit={handleAddMeter}
              className="p-5 rounded-xl border border-slate-200 bg-white space-y-3"
            >
              <h2 className="font-semibold text-slate-900 text-sm">Add Sub-Meter</h2>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={selectedPropId}
                  onChange={(e) => setSelectedPropId(Number(e.target.value))}
                  required
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Select Property</option>
                  {summary?.properties.map((p) => (
                    <option key={p.property_id} value={p.property_id}>
                      {p.property_name}
                    </option>
                  ))}
                </select>
                <select
                  value={meterUtility}
                  onChange={(e) =>
                    setMeterUtility(e.target.value as "electricity" | "water")
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="electricity">Electricity</option>
                  <option value="water">Water</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={meterNumber}
                  onChange={(e) => setMeterNumber(e.target.value)}
                  placeholder="Meter # (e.g. CEB-102)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={tenantName}
                  onChange={(e) => setTenantName(e.target.value)}
                  placeholder="Tenant Name"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !selectedPropId}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-50"
              >
                <Gauge className="w-3.5 h-3.5" />
                Register Meter
              </button>
            </form>
          </section>

          {/* Tenant Statements */}
          <section className="p-5 rounded-xl border border-slate-200 bg-white space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-slate-900">Tenant Utility Statements</h2>
              <button
                onClick={handleExportCsv}
                disabled={statements.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="py-2 pr-4">Property</th>
                    <th className="py-2 pr-4">Tenant</th>
                    <th className="py-2 pr-4">Utility</th>
                    <th className="py-2 pr-4 text-right">Usage</th>
                    <th className="py-2 pr-4 text-right">Est. Bill (LKR)</th>
                    <th className="py-2">Slab</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {statements.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-500 text-xs">
                        No tenant statements yet. Add a property and meter above.
                      </td>
                    </tr>
                  ) : (
                    statements.map((s) => (
                      <tr key={s.meter_id}>
                        <td className="py-2.5 pr-4 font-medium">{s.property_name}</td>
                        <td className="py-2.5 pr-4">{s.tenant_name || "—"}</td>
                        <td className="py-2.5 pr-4 capitalize">{s.utility}</td>
                        <td className="py-2.5 pr-4 text-right tabular-nums">
                          {s.consumption} {s.unit}
                        </td>
                        <td className="py-2.5 pr-4 text-right tabular-nums font-semibold">
                          {s.estimated_bill_lkr.toLocaleString()}
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              s.high_slab
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {s.slab_label}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
