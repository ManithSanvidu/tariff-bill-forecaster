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
  Copy,
  Check,
} from "lucide-react";
import {
  b2bApi,
  B2BOrganization,
  B2BOrganizationSummary,
  TenantStatement,
} from "../lib/api";
import { useLanguage } from "../lib/useLanguage";

export default function B2BPortalPage() {
  const { t } = useLanguage();
  const [orgId, setOrgId] = useState<string | null>(null);
  const [activeUtility, setActiveUtility] = useState<"electricity" | "water">("electricity");
  const [copiedId, setCopiedId] = useState(false);
  const [orgIdInput, setOrgIdInput] = useState("");
  const [orgSearch, setOrgSearch] = useState("");
  const [discoveredOrgs, setDiscoveredOrgs] = useState<B2BOrganization[]>([]);
  const [orgName, setOrgName] = useState("");
  const [orgType, setOrgType] = useState("landlord");

  const [summary, setSummary] = useState<B2BOrganizationSummary | null>(null);
  const [statements, setStatements] = useState<TenantStatement[]>([]);
  const [knownProperties, setKnownProperties] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Add Property form
  const [propName, setPropName] = useState("");
  const [propAddress, setPropAddress] = useState("");

  // Add Meter form
  const [selectedPropId, setSelectedPropId] = useState<string>("");
  const [unitLabel, setUnitLabel] = useState("");
  const [electricityProvider, setElectricityProvider] = useState("CEB");
  const [targetSlab, setTargetSlab] = useState(60);

  useEffect(() => {
    const saved = localStorage.getItem("tariffiq_b2b_org_id");
    if (saved && saved.trim().length > 0) {
      setOrgId(saved.trim());
    }
  }, []);

  const loadOrgData = async (
    id: string,
    utility: "electricity" | "water" = activeUtility
  ) => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, stmtRes] = await Promise.all([
        b2bApi.getSummary(id, utility),
        b2bApi.getTenantStatements(id, utility),
      ]);
      setSummary(sumRes);
      const stmts = stmtRes.statements || [];
      setStatements(stmts);
      const fromSummary = (sumRes.properties || []).map((p) => ({
        id: p.id,
        name: p.name,
      }));
      const fromStmts = stmts.map((s) => ({
        id: s.property_id,
        name: s.property_name,
      }));
      const merged = new Map<string, { id: string; name: string }>();
      fromSummary.forEach((p) => merged.set(p.id, p));
      fromStmts.forEach((p) => merged.set(p.id, p));
      const nextProps = Array.from(merged.values());
      setKnownProperties(nextProps);
      if (nextProps.length > 0 && selectedPropId === "") {
        setSelectedPropId(nextProps[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load organization");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orgId) {
      loadOrgData(orgId, activeUtility);
    } else {
      b2bApi
        .listOrganizations()
        .then((res) => setDiscoveredOrgs(res.organizations || []))
        .catch((err) => {
          setDiscoveredOrgs([]);
          setError(err instanceof Error ? err.message : "Failed to load organizations");
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, activeUtility]);

  const handleSearchOrgs = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await b2bApi.listOrganizations(orgSearch);
      setDiscoveredOrgs(res.organizations || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to search organizations");
    } finally {
      setLoading(false);
    }
  };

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
    const trimmed = orgIdInput.trim();
    if (trimmed.length > 0) {
      localStorage.setItem("tariffiq_b2b_org_id", trimmed);
      setOrgId(trimmed);
      setOrgIdInput("");
    }
  };

  const handleAddProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !propName.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const createdProp = await b2bApi.addProperty(orgId, propName.trim(), propAddress.trim());
      setKnownProperties((prev) => [...prev, { id: createdProp.id, name: createdProp.name }]);
      setSelectedPropId(createdProp.id);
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
    if (!selectedPropId || !unitLabel.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await b2bApi.addMeter(selectedPropId, {
        unit_label: unitLabel.trim(),
        electricity_provider: electricityProvider,
        water_provider: "NWSDB",
        target_slab_electricity: targetSlab,
      });
      setUnitLabel("");
      if (orgId) await loadOrgData(orgId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add meter");
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchOrg = () => {
    localStorage.removeItem("tariffiq_b2b_org_id");
    setOrgId(null);
    setSummary(null);
    setStatements([]);
    setKnownProperties([]);
    setSelectedPropId("");
    setError(null);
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
      s.unit_label,
      s.utility_type,
      s.units_consumed,
      s.utility_type === "water" ? "m3" : "kWh",
      s.total_bill_lkr,
      s.tariff_version_id || "—",
      s.units_consumed > 120 ? "YES" : "NO",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tenant-statements-${orgId}-${activeUtility}.csv`;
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
            {t.backToDashboard}
          </Link>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-teal-700" />
            <h1 className="text-xl font-bold text-slate-900">
              {t.b2bPortalTitle}
            </h1>
          </div>
        </div>
        {orgId && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="mr-2">
              <p className="text-sm font-bold text-slate-900">
                {summary?.organization_name || "Organization"}
              </p>
              <div className="flex items-center gap-1.5 text-xs font-mono text-slate-500">
                <span>{orgId}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(orgId);
                    setCopiedId(true);
                    setTimeout(() => setCopiedId(false), 1500);
                  }}
                  title="Copy Organization ID"
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  {copiedId ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copiedId ? "Copied" : "Copy ID"}</span>
                </button>
              </div>
            </div>
            <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5">
              {(["electricity", "water"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setActiveUtility(u)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition ${
                    activeUtility === u
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
            <button
              onClick={() => loadOrgData(orgId, activeUtility)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleSwitchOrg}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              {t.switchOrg}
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
                type="text"
                required
                value={orgIdInput}
                onChange={(e) => setOrgIdInput(e.target.value)}
                placeholder="e.g. d22def28-e066-42d6-..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg border border-slate-300 bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
            >
              Load Organization
            </button>
          </form>

          <div className="md:col-span-2 p-5 rounded-xl border border-slate-200 bg-white shadow-sm space-y-4">
            <h2 className="font-semibold text-slate-900">Find Your Organizations</h2>
            <form onSubmit={handleSearchOrgs} className="flex gap-2">
              <input
                type="text"
                value={orgSearch}
                onChange={(e) => setOrgSearch(e.target.value)}
                placeholder="Search by organization name..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800"
              >
                Search
              </button>
            </form>
            {discoveredOrgs.length === 0 ? (
              <p className="text-xs text-slate-500">
                No matching organizations found for your account.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {discoveredOrgs.map((org) => (
                  <div
                    key={org.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{org.name}</p>
                      <p className="text-xs text-slate-500 font-mono">
                        {org.id} · {org.plan_tier || org.org_type || "b2b"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        localStorage.setItem("tariffiq_b2b_org_id", org.id);
                        setOrgId(org.id);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
                    >
                      Load
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* KPIs */}
          {summary && (
            <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-white">
                <p className="text-xs text-slate-500">Properties</p>
                <p className="text-2xl font-bold tabular-nums text-slate-900">
                  {typeof summary.property_count === "number" ? summary.property_count : "—"}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-white">
                <p className="text-xs text-slate-500">Active Meters</p>
                <p className="text-2xl font-bold tabular-nums text-slate-900">
                  {typeof summary.meter_count === "number" ? summary.meter_count : "—"}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-white">
                <p className="text-xs text-slate-500">Aggregate Bill (LKR)</p>
                <p className="text-2xl font-bold tabular-nums text-teal-700">
                  {typeof summary.total_bill_lkr === "number"
                    ? summary.total_bill_lkr.toLocaleString()
                    : "—"}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-white">
                <p className="text-xs text-slate-500">Total Units</p>
                <p className="text-2xl font-bold tabular-nums text-amber-600 flex items-center gap-1.5">
                  <AlertTriangle className="w-5 h-5" />
                  {typeof summary.total_units === "number"
                    ? summary.total_units.toLocaleString()
                    : "—"}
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
                  onChange={(e) => setSelectedPropId(e.target.value)}
                  required
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Select Property</option>
                  {knownProperties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  value={electricityProvider}
                  onChange={(e) => setElectricityProvider(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="CEB">CEB</option>
                  <option value="LECO">LECO</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={unitLabel}
                  onChange={(e) => setUnitLabel(e.target.value)}
                  placeholder="Unit Label (e.g. Unit 1A)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  min={30}
                  step={30}
                  value={targetSlab}
                  onChange={(e) => setTargetSlab(Number(e.target.value) || 60)}
                  placeholder="Target Slab (kWh)"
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
                      <tr key={s.household_id}>
                        <td className="py-2.5 pr-4 font-medium">{s.property_name}</td>
                        <td className="py-2.5 pr-4">{s.unit_label || "—"}</td>
                        <td className="py-2.5 pr-4 capitalize">{s.utility_type}</td>
                        <td className="py-2.5 pr-4 text-right tabular-nums">
                          {typeof s.units_consumed === "number" ? s.units_consumed : "—"}{" "}
                          {s.utility_type === "water" ? "m³" : "kWh"}
                        </td>
                        <td className="py-2.5 pr-4 text-right tabular-nums font-semibold">
                          {typeof s.total_bill_lkr === "number"
                            ? s.total_bill_lkr.toLocaleString()
                            : "—"}
                        </td>
                        <td className="py-2.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              s.units_consumed === 0
                                ? "bg-slate-100 text-slate-600"
                                : s.units_consumed > 120
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {s.units_consumed === 0
                              ? "No readings yet"
                              : s.units_consumed > 120
                              ? "High Slab"
                              : "Normal"}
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
