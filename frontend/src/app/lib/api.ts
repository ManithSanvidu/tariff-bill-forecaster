export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("user_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

// ---------------------------------------------------------------------------
// B2B Multi-Property & Tenant Portal (Member 2 - Live)
// ---------------------------------------------------------------------------

export interface B2BOrganization {
  id: string;
  name: string;
  org_type?: string;
  owner_user_id?: string;
  plan_tier?: string;
  created_at?: string;
}

export interface B2BProperty {
  id: string;
  organization_id: string;
  name: string;
  address?: string;
}

export interface B2BMeter {
  id: string;
  property_id: string;
  utility: "electricity" | "water";
  meter_number: string;
  tenant_name?: string;
}

export interface B2BOrganizationSummary {
  organization_id: string;
  organization_name: string;
  utility_type?: string;
  property_count: number;
  meter_count: number;
  total_units: number;
  total_bill_lkr: number;
  properties?: Array<{
    id: string;
    name: string;
    address?: string;
  }>;
  meters: TenantStatement[];
}

export interface TenantStatement {
  property_id: string;
  property_name: string;
  household_id: string;
  unit_label: string;
  utility_type: string;
  period_start?: string;
  period_end?: string;
  units_consumed: number;
  total_bill_lkr: number;
  tariff_version_id?: string;
}

export const b2bApi = {
  listOrganizations: (q?: string) =>
    apiFetch<{ organizations: B2BOrganization[] }>(
      `/b2b/organizations${q && q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`
    ),

  createOrganization: (name: string, org_type = "landlord") =>
    apiFetch<B2BOrganization>("/b2b/organizations", {
      method: "POST",
      body: JSON.stringify({ name, org_type }),
    }),

  addProperty: (orgId: string, name: string, address = "") =>
    apiFetch<B2BProperty>(`/b2b/organizations/${orgId}/properties`, {
      method: "POST",
      body: JSON.stringify({ name, address }),
    }),

  addMeter: (
    propertyId: string,
    payload: {
      unit_label: string;
      electricity_provider?: string;
      water_provider?: string;
      target_slab_electricity?: number;
    }
  ) =>
    apiFetch<B2BMeter>(`/b2b/properties/${propertyId}/meters`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getSummary: (orgId: string, utilityType: "electricity" | "water" = "electricity") =>
    apiFetch<B2BOrganizationSummary>(
      `/b2b/organizations/${orgId}/summary?utility_type=${utilityType}`
    ),

  getTenantStatements: (
    orgId: string,
    utilityType: "electricity" | "water" = "electricity"
  ) =>
    apiFetch<{ statements: TenantStatement[] }>(
      `/b2b/organizations/${orgId}/tenant-statements?utility_type=${utilityType}`
    ),
};

// ---------------------------------------------------------------------------
// Member 1 Analytics (Contract-Ready with Deterministic Fallback)
// ---------------------------------------------------------------------------

export interface ApplianceShare {
  appliance: string;
  kwh: number;
  share_pct: number;
  color: string;
}

export interface DisaggregationResponse {
  household_id: string;
  total_kwh: number;
  appliances: ApplianceShare[];
  is_fallback?: boolean;
}

export interface SolarSchemeResult {
  scheme: "Net Metering" | "Net Accounting" | "Net Plus";
  monthly_savings_lkr: number;
  payback_years: number;
  annual_roi_pct: number;
  summary: string;
}

export interface SolarROIResponse {
  household_id: string;
  system_kwp: number;
  install_cost_lkr: number;
  monthly_generation_kwh: number;
  schemes: SolarSchemeResult[];
  yearly_cashflow: Array<{
    year: number;
    net_metering: number;
    net_accounting: number;
    net_plus: number;
  }>;
  is_fallback?: boolean;
}

export async function fetchDisaggregation(
  householdId: string
): Promise<DisaggregationResponse> {
  try {
    return await apiFetch<DisaggregationResponse>(
      `/households/${householdId}/disaggregation`
    );
  } catch {
    return {
      household_id: householdId,
      total_kwh: 165,
      is_fallback: true,
      appliances: [
        { appliance: "Air Conditioning", kwh: 68, share_pct: 41.2, color: "#0f766e" },
        { appliance: "Refrigerator", kwh: 32, share_pct: 19.4, color: "#0284c7" },
        { appliance: "Water Pump", kwh: 26, share_pct: 15.8, color: "#d97706" },
        { appliance: "Water Heater / Geyser", kwh: 19, share_pct: 11.5, color: "#dc2626" },
        { appliance: "Lighting & Base Load", kwh: 20, share_pct: 12.1, color: "#475569" },
      ],
    };
  }
}

export async function fetchSolarROI(
  householdId: string,
  monthlyKwh: number,
  systemKwp: number,
  installCostLkr: number,
  horizonYears = 15
): Promise<SolarROIResponse> {
  try {
    return await apiFetch<SolarROIResponse>(
      `/households/${householdId}/solar-roi`,
      {
        method: "POST",
        body: JSON.stringify({
          monthly_kwh: monthlyKwh,
          system_kwp: systemKwp,
          install_cost_lkr: installCostLkr,
        }),
      }
    );
  } catch {
    const monthlyGen = Math.round(systemKwp * 125);
    const avgRate = monthlyKwh > 180 ? 78 : monthlyKwh > 90 ? 52 : 34;
    const netMeteringSavings = Math.round(Math.min(monthlyKwh, monthlyGen) * avgRate);
    const exportSurplus = Math.max(0, monthlyGen - monthlyKwh);
    const netAccountingSavings = Math.round(netMeteringSavings + exportSurplus * 27);
    const netPlusSavings = Math.round(monthlyGen * 31);

    const calcPayback = (monthly: number) =>
      monthly > 0 ? Number((installCostLkr / (monthly * 12)).toFixed(1)) : 99;

    const yearly_cashflow = Array.from({ length: horizonYears }, (_, idx) => {
      const year = idx + 1;
      return {
        year,
        net_metering: Math.round(netMeteringSavings * 12 * year - installCostLkr),
        net_accounting: Math.round(netAccountingSavings * 12 * year - installCostLkr),
        net_plus: Math.round(netPlusSavings * 12 * year - installCostLkr),
      };
    });

    return {
      household_id: householdId,
      system_kwp: systemKwp,
      install_cost_lkr: installCostLkr,
      monthly_generation_kwh: monthlyGen,
      is_fallback: true,
      schemes: [
        {
          scheme: "Net Metering",
          monthly_savings_lkr: netMeteringSavings,
          payback_years: calcPayback(netMeteringSavings),
          annual_roi_pct: Number((((netMeteringSavings * 12) / installCostLkr) * 100).toFixed(1)),
          summary: "Offsets your own consumption 1:1; surplus credits roll over.",
        },
        {
          scheme: "Net Accounting",
          monthly_savings_lkr: netAccountingSavings,
          payback_years: calcPayback(netAccountingSavings),
          annual_roi_pct: Number((((netAccountingSavings * 12) / installCostLkr) * 100).toFixed(1)),
          summary: "Offsets consumption first, then pays LKR 27/kWh for exported surplus.",
        },
        {
          scheme: "Net Plus",
          monthly_savings_lkr: netPlusSavings,
          payback_years: calcPayback(netPlusSavings),
          annual_roi_pct: Number((((netPlusSavings * 12) / installCostLkr) * 100).toFixed(1)),
          summary: "Exports 100% of solar generation to the grid at feed-in tariff.",
        },
      ],
      yearly_cashflow,
    };
  }
}
