# Industry-Level Innovation & Business Roadmap
**Project:** Tiered Utility Tariff Arbitrage & Disaggregation Predictor (`tariff-bill-forecaster`)  
**Target Evolution:** From a household meter tracker to **TariffIQ / VoltSense** — an AI-Powered Utility FinTech, Demand-Side Management (DSM), and B2B Sub-Metering Platform.

---

## 1. Business Vision & Commercialization Strategy

### The Market Problem
In Sri Lanka (CEB, LECO, NWSDB) and similar emerging markets, utilities use **steeply progressive tiered tariff slabs**. Crossing a single slab boundary (e.g., from 90 kWh to 91 kWh, or 180 kWh+) causes a disproportionate jump in total bill due to higher unit rates and fixed charges. Households, landlords, and SMEs lack real-time visibility until the paper bill arrives—when it is already too late.

### Business Model (3 Revenue Streams)
1. **B2C Freemium SaaS (Recurring Subscription):**
   - **Free Tier:** Manual/OCR meter logging, basic end-of-month bill forecast, Anti-Slab Alerts.
   - **Pro Tier (~LKR 490/month):** Appliance-level cost breakdown, interactive "What-If" savings simulator, WhatsApp/Telegram instant alerts, water leakage/anomaly detection, and Solar ROI calculator.
2. **B2B / Landlord & SME Sub-Metering SaaS (Per-Meter Licensing):**
   - **Target:** Apartment complexes, boarding houses, co-working spaces, and small factories.
   - **Value:** Multi-meter dashboard, automated tenant bill splitting using official tariff schedules, Time-of-Use (TOU) optimization, and exportable PDF/CSV invoices (~LKR 2,500–10,000/month per property).
3. **FinTech & Green Energy Ecosystem (Commission / Lead-Gen):**
   - **Solar & Inverter Origination:** Automatically identify high-consumption households (>180 kWh/month) and offer a personalized Solar Payback Report, connecting them to vetted solar installers for a referral/origination fee.
   - **Smart Plug / IoT Hardware Affiliate:** Recommend energy-monitoring smart plugs for heavy-load appliances.
   - **Utility & Green Finance Partnerships:** Carbon-savings scoring for green loans or utility micro-budgeting.

---

## 2. Industry-Level New Features (4 Innovation Pillars)

### Pillar A: AI & Prescriptive Energy Intelligence
1. **NILM-Lite Appliance Disaggregation:** Estimate consumption share across major loads (AC, water pump, refrigerator, geyser, lighting) using weather correlation, time-of-day deltas, and household appliance profiles—without requiring expensive whole-home hardware.
2. **Anomaly & Water-Leakage Detection:** Statistical + ML spike detection that flags abnormal base-load jumps (e.g., hidden underground water pipe leaks, AC refrigerant loss, or faulty meters).
3. **Calibrated Conformal Prediction Intervals:** Upgrade static low/likely/high bounds to data-driven quantile/conformal intervals that tighten dynamically as more readings are logged in a billing cycle.
4. **Solar Rooftop & TOU Arbitrage Engine:** Simulate **Net Metering, Net Accounting, and Net Plus** schemes against the household's real consumption history to output exact payback years, monthly LKR savings, and optimal kWp system size.

### Pillar B: FinTech, Monetization & Conversational Engagement
5. **WhatsApp / Telegram Conversational Bot:** Two-way messaging webhook where users snap a meter photo in WhatsApp/Telegram and receive an instant OCR confirmation prompt, slab status, and daily kWh budget.
6. **Utility Micro-Budgeting & "Savings Vault":** Users set a monthly LKR target; the app tracks daily burn-rate and quantifies exact LKR saved by avoiding a higher tariff slab.
7. **Contextual Green Marketplace (Solar & Appliance Leads):** Triggered recommendations with ROI math when a household's 3-month rolling average crosses high-tariff thresholds.
8. **Subscription, Feature Flags & Payment Hooks:** Role/tier gating (`free`, `pro`, `b2b_admin`) with PayHere / Stripe-ready webhook architecture.

### Pillar C: B2B Multi-Tenant, IoT & Community Benchmarking
9. **B2B Multi-Property & Tenant Billing Portal:** Manage multiple meters/households under one organization, with automated tenant invoice generation (PDF/CSV).
10. **Smart Meter & IoT Webhook Ingestion:** Standardized HTTP/MQTT-bridge endpoint (`/iot/readings`) supporting Tuya, Shelly, or ESP32 smart plugs for zero-effort automated readings.
11. **Neighborhood "Green Score" & Benchmarking:** Anonymized percentile comparison against households in the same district and climate zone (e.g., Colombo vs. Kandy vs. Galle) with conservation streaks.
12. **Admin Tariff Governance Console:** Versioned tariff schedule management with effective dates and audit logs so PUCSL/CEB/NWSDB rate revisions require zero code changes.

### Pillar D: Next-Gen UX, Offline-First PWA & Production Hardening
13. **Interactive "What-If" Appliance & Slab Simulator:** Live dashboard sliders (*"If I cut AC usage by 2 hrs/day or replace 1 water pump cycle, which slab do I land in?"*).
14. **Offline-First PWA + Guided Camera OCR:** Service worker caching, IndexedDB offline reading queue with background sync, and a guided meter-frame camera overlay for higher OCR accuracy.
15. **Executive Monthly PDF Utility & Carbon Report:** One-click downloadable report showing LKR spent, slab efficiency, weather impact, and carbon footprint ($\text{kg CO}_2\text{e}$).
16. **Full EN / SI / TA Localization & CI/CD Pipeline:** Complete Sinhala and Tamil translations for all new modules, automated pytest + Next.js build checks in GitHub Actions, and hardened Docker deployment.

---

## 3. Equal Work Division for 4 Team Members

To ensure **strictly equal workload (~25% each)**, zero merge conflicts, and parallel velocity, each member owns an end-to-end vertical slice across **Engineering + Testing + Documentation**.

| Member | Role Title | Core Features Owned | Primary Codebase Scope | Share |
| :--- | :--- | :--- | :--- | :--- |
| **Member 1** | **AI / ML & Energy Analytics Lead** | • NILM-Lite Appliance Disaggregation<br>• Anomaly & Water-Leakage Detection<br>• Calibrated Conformal Prediction Bounds<br>• Solar ROI & TOU Arbitrage Engine | `backend/app/ml/`<br>`backend/app/services/anomaly.py`<br>`backend/app/services/solar_roi.py`<br>`backend/tests/test_ml_*.py` | **25%** |
| **Member 2** | **Backend Platform, FinTech & Integrations Lead** | • B2B Multi-Property & RBAC Schema<br>• IoT / Smart Plug Webhook (`/iot/readings`)<br>• WhatsApp / Telegram Bot & Alert Dispatcher<br>• Subscription Tiers & PayHere/Stripe Hooks<br>• Admin Tariff Governance API | `backend/app/db/models.py` (+ Alembic)<br>`backend/app/api/b2b.py`<br>`backend/app/api/iot.py`<br>`backend/app/api/billing.py`<br>`backend/app/services/notifications.py` | **25%** |
| **Member 3** | **Frontend Experience & Interactive Analytics Lead** | • Interactive "What-If" Appliance Simulator<br>• Solar ROI & Payback Dashboard<br>• B2B Multi-Property & Tenant Portal UI<br>• Neighborhood Green Score & Benchmarking<br>• Executive Monthly PDF & Carbon Report | `frontend/src/app/simulator/`<br>`frontend/src/app/solar/`<br>`frontend/src/app/b2b/`<br>`frontend/src/components/`<br>`frontend/src/app/lib/translations.ts` | **25%** |
| **Member 4** | **PWA, OCR Pipeline, DevOps & Business Growth Lead** | • Offline-First PWA (Service Worker + Sync Queue)<br>• Guided Camera Overlay & OCR Post-Processing<br>• Green Marketplace & Referral Tracking UI<br>• CI/CD (GitHub Actions) & Docker Hardening<br>• Business Case, Pitch Deck & Pricing Model | `frontend/public/sw.js`<br>`frontend/src/components/CameraOCR.tsx`<br>`frontend/src/app/marketplace/`<br>`.github/workflows/`<br>`docs/BUSINESS_CASE.md` | **25%** |

---

## 4. Detailed Member Responsibilities & Deliverables

### Member 1: AI / ML & Energy Analytics Lead
* **Technical Deliverables:**
  * Implement `ApplianceDisaggregator` using household appliance inventory + Open-Meteo temperature/humidity correlation to split forecasted kWh into Cooling, Water Heating/Pumping, Refrigeration, and Base Load.
  * Implement `AnomalyDetector` (rolling z-score + seasonal residual check) to detect sudden base-load spikes (e.g., water leaks or faulty appliances) and emit structured anomaly alerts.
  * Upgrade `MLConsumptionForecaster` (`backend/app/ml/forecaster.py`) with quantile regression / conformal prediction intervals (`units_low`, `units_likely`, `units_high`).
  * Build `SolarROIEngine` integrating with `TariffEngine` (`backend/app/tariff_engine/engine.py`) to compute payback period, IRR, and monthly LKR savings across Net Metering, Net Accounting, and Net Plus.
* **API Endpoints to Expose:**
  * `GET /households/{id}/disaggregation`
  * `GET /households/{id}/anomalies`
  * `POST /households/{id}/solar-roi`
* **Quality & Docs:** Achieve ≥85% unit test coverage on new ML/analytics modules and update `docs/evaluation_report.md` with new benchmark metrics.

### Member 2: Backend Platform, FinTech & Integrations Lead
* **Technical Deliverables:**
  * Extend SQLAlchemy models (`backend/app/db/models.py`) and Alembic migrations for `Organization`, `Property`, `ApplianceProfile`, `Subscription`, `IoTDevice`, and `ReferralLead`.
  * Build B2B endpoints (`backend/app/api/b2b.py`) for multi-meter management, RBAC (`free`, `pro`, `b2b_admin`), and automated tenant bill-splitting CSV/JSON exports.
  * Build `POST /iot/readings` (`backend/app/api/iot.py`) with API-key auth for automated smart plug / smart meter ingestion (auto-confirmed, bypassing manual OCR gate).
  * Build WhatsApp/Telegram webhook handler & notification dispatcher (`backend/app/services/notifications.py`) for instant Anti-Slab and Anomaly alerts.
  * Implement subscription quota enforcement & PayHere/Stripe webhook verification (`backend/app/api/billing.py`) + Admin Tariff CRUD endpoints.
* **Quality & Docs:** Write pytest integration tests for all new endpoints, RBAC boundaries, and webhook signature verification.

### Member 3: Frontend Experience & Interactive Analytics Lead
* **Technical Deliverables:**
  * Build **What-If Simulator** (`frontend/src/app/simulator/page.tsx`) with interactive sliders for AC hours, water pump cycles, and appliance swaps, showing real-time projected slab & LKR savings.
  * Build **Solar ROI & Payback Page** (`frontend/src/app/solar/page.tsx`) with Recharts break-even curves and scheme comparison cards (Net Metering vs. Net Accounting vs. Net Plus).
  * Build **B2B Multi-Property Portal** (`frontend/src/app/b2b/page.tsx`) for landlords/SMEs to view all meters, flag high-slab units, and export tenant utility statements.
  * Add **Neighborhood Green Score** widget & **Monthly Utility/Carbon PDF Report** export to the main dashboard (`frontend/src/app/dashboard/page.tsx`).
  * Add full English, Sinhala, and Tamil translation keys in `frontend/src/app/lib/translations.ts` for all new UI views.
* **Quality & Docs:** Ensure mobile-first responsiveness (375px+) and clean TypeScript builds (`npm run build` & `npm run lint`).

### Member 4: PWA, OCR Pipeline, DevOps & Business Growth Lead
* **Technical Deliverables:**
  * Convert the Next.js frontend into an **Offline-First PWA** (`manifest.json`, service worker caching, and IndexedDB offline queue for meter readings that auto-syncs when online).
  * Build a **Guided Camera Frame Overlay** (`frontend/src/components/CameraOCR.tsx`) with image pre-processing (contrast/crop) before hitting `POST /ocr/extract`, improving digit recognition accuracy on analog/digital meters.
  * Build **Green Marketplace & Referral UI** (`frontend/src/app/marketplace/page.tsx`) displaying tailored solar installer offers and energy-efficient appliance recommendations with click/lead tracking.
  * Set up **CI/CD Pipeline** (`.github/workflows/ci.yml`) running `pytest`, `ruff`/`flake8`, and `next build` on every PR, plus hardened `docker-compose.yml` for one-command production deployment.
  * Author **`docs/BUSINESS_CASE.md`**: Competitive analysis, unit economics (CAC, LTV, ARPU), pricing strategy, and go-to-market plan for Sri Lanka.

---

## 5. Phased Execution Timeline (4 Sprints)

| Sprint | Focus | Member 1 (AI/ML) | Member 2 (Backend/FinTech) | Member 3 (Frontend/UX) | Member 4 (PWA/DevOps/Biz) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Sprint 1** *(Foundation & Contracts)* | Schema, API contracts & CI | Design disaggregation & anomaly schemas; baseline conformal bounds | Extend DB models & Alembic migrations; RBAC & B2B skeleton | Wireframe Simulator, Solar & B2B pages; shared UI components | Set up GitHub Actions CI/CD; PWA manifest & service worker; draft `BUSINESS_CASE.md` |
| **Sprint 2** *(Core Engines)* | Business logic & pipelines | Implement `ApplianceDisaggregator` & `AnomalyDetector` | Implement `/iot/readings` & Admin Tariff Governance API | Build Interactive "What-If" Simulator & Green Score widget | Build Guided Camera OCR overlay & offline reading sync queue |
| **Sprint 3** *(Monetization & B2B)* | Revenue & integrations | Build `SolarROIEngine` & `/solar-roi` endpoint | Build WhatsApp/Telegram bot, Billing/PayHere hooks & B2B exports | Build Solar ROI Dashboard, B2B Portal & PDF/Carbon export | Build Green Marketplace UI & referral lead-tracking flow |
| **Sprint 4** *(Polish & Launch)* | Testing, localization & demo | Model evaluation report (`docs/evaluation_report.md`) & tests | Full API integration tests, security & webhook audit | Complete EN/SI/TA translations, mobile responsiveness & lint | End-to-end Docker deployment test, final pitch deck & demo script |

---

## 6. Shared Integration Rules & Definition of Done
1. **Core Design Principle Preserved:** ML models *only* predict consumption (kWh / $\text{m}^3$) or disaggregation shares. All LKR currency calculations *must* pass through the deterministic `TariffEngine`.
2. **Contract-First Development:** All new API endpoints must define Pydantic request/response schemas first so Frontend (Member 3 & 4) can develop against mock data in parallel with Backend (Member 1 & 2).
3. **Human-in-the-Loop Safety:** Manual and OCR-derived meter readings continue to require `confirmed_by_user=True`; only authenticated IoT hardware webhooks (`/iot/readings`) may auto-commit readings.
4. **Definition of Done (Every PR):**
   - Backend: `pytest backend/tests -v` passes with new unit/integration tests.
   - Frontend: `npm run lint` and `npm run build` succeed with zero TypeScript errors.
   - Documentation: New endpoints documented in FastAPI OpenAPI (`/docs`) and translation keys added for EN/SI/TA.
