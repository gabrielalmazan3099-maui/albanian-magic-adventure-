# Contract Profile — MBSS (Maui Base Support Services)

Sources: "MBSS ITCC PWS V15 w_appendix X, 29 August 2025" (Performance Work Statement) plus the contract owner's working docs (`CLAUDE.md` and `MBSSPWSContractContext.md` in Gabe's Downloads). Every agent reads this file first. Cite PWS paragraphs when imposing requirements. Where the PWS is silent or inconsistent, **flag it — never guess silently**.

## The owner and his company

- **Owner:** Gabriel Almazan — address him as **Duke**. Senior/Contractor Project Manager (CPM), sole PM for the company; every project above the $5K threshold is his. Communication style: short bullets, professional, no fluff.
- **Contractor:** Kūpono Government Services, LLC. Duke's chain: Joe Morris (Program Manager — approves billing before it pushes through), Ben Burns (Quality Manager / Deputy PM), Keith Fisher (Senior PM, Hawai'i contracts), Bridgette Black (corporate procurement, FL — receives closeout packages). Functional managers Duke supports: Leaf (Environmental), Noah (Safety), Hans (Logistics), Leanne (Procurement), Brian (IT).
- **Government counterparts:** KO/CO Tyler Lambert (+ Kym Sandra); Site CE Mike Rachanow; BCE Mike Matson (oversight from Peterson SFB).
- **The Program Manager agent mirrors Joe Morris's role** (final review before anything pushes up); the department agents mirror the functional managers.

## Contract identification

- **Contract:** Maui Base Support Services (MBSS), Maui, Hawai'i. Non-personal services, performance-based (FAR 37.101), firm-fixed-price CLIN structure.
- **Customer:** 15th Space Surveillance Squadron (15 SPSS), U.S. Space Force; site hosts Space Delta 2 and AFRL Directed Energy Directorate.
- **Sites:** Maui Space Surveillance Complex (MSSC) on Haleakala (incl. Bldg 1010); Remote Maui Experiment (RME), 805 Lipoa Pkwy, Kihei; 550 Lipoa Pkwy ("550 Facility"); future MILCON site adjacent to 550.
- **CLINs:** X002 FFP CE Facility O&M (PWS §7) · X003 FFP Logistics (§4) · X004 FFP Environmental (§9) · X005 FFP Core Communications/IT (§5, Appendix X) · X006 Over & Above (CO NTP required; invoices require signed LOA) · X007 Other Direct Costs (critical spares, COR pre-approval).

## Government interfaces (approval chain)

| Who | Authority |
|---|---|
| Contracting Officer (CO) | Contract direction, issues NTP for all Over & Above work, receives FP proposal packages, accepts QCP |
| COR | Validates O&A, approves overtime-bank usage and critical-spares buys, receives most CDRLs |
| Government Program Manager (GPM) | Program-level counterpart |
| **Site CE** | Chairs the weekly Work Request Review Board (WRRB), makes the final method-of-accomplishment decision, approves AF 332s and AF 103 work clearances, issues the Letter of Acceptance (LOA) |
| Site Safety Officer (SSO) | Accepts Safety Plan (with COR) |
| 21 CES/CEIE | Environmental approval/signature authority; SME reachback via AFCEC/AFIMSC |

## Work intake — how a project is born (PWS §6.2, §7.3)

1. **NexGen IT Service Request (SR)** is the initiating document — it says *what*, not *how*; the contractor develops full requirements from it regardless of SR quality (6.2.1).
2. **Estimate before classification** (7.3.3): develop hours + cost estimate, then classify as **Work Task (WT)** (<50 labor hrs AND ≤$10K commodities / $2.5K services / $2K construction) or **Facility Project (FP)** = Over & Above. Troubleshooting cost sits in the FFP and is *excluded* from the FP execution estimate (7.1.12).
3. **AF Form 332** carries O&A planned work (7.3.4.1); tracked on AF Form 1081 register, updated before every WRRB (7.3.5).
4. **WRRB** meets weekly, chaired by Site CE: contractor presents cost/schedule/performance updates and recommends method of accomplishment; Site CE decides (6.4.3.2).
5. **CO issues NTP** before any O&A execution (1.3.5). Government may also self-perform or award elsewhere.
6. **Closeout:** LOA from CE is mandatory for payment (attached to CLIN X006 invoice in WAWF); closeout within 60 days of construction complete, AQL 95% (6.3.3); as-builts within 60 days of beneficial occupancy (mission-critical/life-safety as-builts *before* beneficial occupancy).

## The five deliverables — Duke's definitions (these govern)

| Deliverable | What it is | Timeline & rules |
|---|---|---|
| **ROM** | RSMeans-backed rough order of magnitude estimate. Duke has an RSMeans ROM Tool (`Projects/ROM Tool/`: `query.py`, `make_rom.py`, `rsmeans.db`, driven by the user-level `/rom` skill) — use it when running locally. Serves the pre-classification hours/cost estimate (PWS 7.3.3) and project programming estimates (6.4.1.1). **Output: Excel**; if embedded in a SOW, screenshot into the Word doc. |
| **SOW** | Statement of Work per PWS 6.2.1.3: **due within 2 weeks after the AF 332 is approved by CE** (SS-25, AQL 90%). Defines functions, performance, essential physical characteristics, scope, cost, schedule; all labor/materials/equipment for a "complete and usable product"; site verification/field surveys in FFP. Kick-off with CE/User validates scope first (6.2.1.2). PE-stamped design by Hawai'i-licensed engineer when needed (6.2.2). **Output: Word.** |
| **RFP** | Vendor solicitation. **On SOW approval a 3-week window opens to send RFPs and solicit bids** — and VNF vendor screening (base access clearance) can eat ~1 week of it. **3 bids minimum** (7.3.6); if 3 are unobtainable: RSMeans ROM + 2 proposals, or single-source justification (specialty/time-sensitive work no one else on-island can do), with a substantiated due-diligence trail. |
| **CBP** | **Contractor Bid Package** — the assembled proposal to the government: (1) original SOW, (2) vendor proposals, (3) vendor selection justification (especially if the pick is higher-priced), (4) **Kūpono total** (proposal total + Kūpono fee), (5) schedule/timeline (rough is fine), (6) **AF66 deliverables document** (O&M manuals, testing reports, warranties, standard construction deliverables). Price reasonableness per FAR 15.4 / FAR 31.201-3 — **our price is not presumed reasonable; burden of proof is ours**. Repair FPs must embed the troubleshooting/root-cause analysis with its cost removed from execution price (7.1.12). **Output: one consolidated Word doc**, screenshot embeds where needed. |
| **Executive Summary** | Transmittal layer for Duke, the WRRB, and the Thursday LIR: scope, ROM range, schedule, risks, concurrence status, decisions required. Feeds the Facilities Project package the CPM submits to CE for approval (6.2.3). Government-facing tone: professional, short, to the point. |

## The three mandatory lenses (every FP deliverable is checked against all three)

- **O&M (PWS §7):** troubleshooting to conclusive root cause, analysis in the proposal, cost excluded from execution price (7.1.12); classification vs Table 7.1/7.2 re-checked on scope changes; >$50K failure report filed (7.1.9); FP current on AF 1081 before WRRB (SS-31, 100%); PM-program/BUILDER/as-built tail planned and costed (6.3.4 — PM update within 20 business days of closeout); mission-essential outages coordinated with Site CE first (7.4.6).
- **Environmental (PWS §9):** AF Form 813 EIAP/NEPA to 21 CES (9.9); environmental project review with feedback incorporated (9.10, E012); **no construction start until permits are in hand** (9.11); T-EMP plan compliance; 100% compliance standard (SS-32).
- **Safety (PWS §2 + embedded):** VPP "Star" site — subs on temporary projects follow VPP site rules (2.1.3); OSHA 1910/1926, prime responsible for sub employees (2.2); AF Form 103 work clearance (utility/traffic/alarm disruption, all excavation); **AF Form 269 Electrical Safe Clearance** before energized work — 15SPSS Safety Officer + Site CE approval, NFPA 70E + DAFMAN 91-203 (7.7.11); mishap report to CO within 72 hrs; cranes/lifts per DAFMAN 91-203 + ASME.

An FP that ignores its O&M tail is incomplete by contract. **UFC codes are the gold standard** — more stringent than building codes; default to UFC.

## Billing & closeout chain (context for the Executive Summary and CBP)

- **AF3064** (one-time): planned/projected billing per work element. **AF3065** (monthly): actual progress, sent to the KO — **Kūpono cannot bill until the KO signs it**; then to Bridgette Black with the derivation spreadsheet. Percentages vetted against the Schedule of Values (SOV).
- **NTP** required before issuing a vendor PO. **Submittals approved by Duke *and* the government before anything is procured.**
- Punch list cleared → **LOA signed** (mandatory for payment, invoice against CLIN X006 in WAWF) → closeout package (LOA + NTP + billed amount + project number + CLIN) to Bridgette Black → Joe Morris approves → corporate bills the government. Closeout within 60 days of construction complete (SS-26, 95%).
- Thursday **LIR (Line Item Review)**: every project walked weekly against the checklist (AF332 → SOW → RFP → VNF/job walk → CBP → PO → submittals → schedule → logs → deliverables → punch list → LOA).

## Department charters — contract-specific standards

**Quality (PWS 1.9):** QCP per FAR 52.246-4, initial within 30 days of award, updates within 10 days of change (CDRL M005); monthly QC surveillance schedule 5 duty days before month-end; quarterly QC metrics/root-cause meeting; records kept ≥180 days past contract end. **Project-specific QC plan required for §4/5/6 execution work (1.9.3):** SME QC manager, codes/standards determination, phase inspections, material tests (e.g. concrete strength), non-conformance control ("prevent cover-ups"), punch-out inspections.

**Safety (PWS 2.0):** OSHA 29 CFR 1910/1926, AFI 91-202, AFFARS 5352.223-9001; program targets OSHA VPP "Star." Safety Plan within 10 days of phase-in start (CDRL S001, accepted by COR + SSO); plan changes 15 days before implementation; mishaps per AFI 91-204 with accident report to CO within 72 hours; annual TCIR/DART/OSHA 300A by 15 Jan. *Note: this PWS does not invoke EM 385-1-1 — cite the OSHA/AFI basis above unless a specific project contract adds it.*

**Environmental (PWS 9.0):** 100%-compliant Environmental Quality Program; noncompliance to 21 CES/CEIE within 1 business day; **spills reported to Installation/Site Commander/USAFLO and COR within one hour (SS-36/38, 100%)**. Governing plans via T-EMP: HWMP, ISWMP, ICRMP, INRMP, SWPPP, SPCC (40 CFR 112, PE stamp when needed), Asbestos O&M Plan, LBP Management Plan, Pest Management Plan. EIAP/NEPA via AF Form 813 submitted to 21 CES for approval (E011). Key regs: 29 CFR 1910.120/.1200, 32 CFR 989, 40 CFR 112/260–280/302/355/370/700–799, 49 CFR 105–180, HAR 11-260–280, 11-58.1. All environmental correspondence coordinated with Installation Commander and 21 CES/CEIE before external release.

**Logistics (PWS 4.0):** Property accountability in DPAS (FIAR compliant); ECF/ECO within 7 workdays; equipment <$5K on OVL tracker; central receiving per AFI 24-602V2; REPSHIP 1 workday advance for CCI/AA&E (100%); hazmat certified shipper per 49 CFR/IATA/IMDG; **National Park invasive-species inspections** on pickup & delivery; tool control per AFRLI 21-101 / 15SPSS SOG 21-01; TMDE calibration per TO 00-20-14 / AFI 21-113; vehicles per AFI 24-301/302/306. AF 23-series materiel accounting.

**O&M (PWS 7.0):** AFI 32-1001 + AFCEC Work Management Playbook govern everything. BUILDER SMS database (90% maintained); FCA per USACE CERL BUILDER, ASTM E1557-09 Uniformat II Level 4. PM Program has priority over routine WTs and FPs. **AF Form 103 Work Clearance Requests approved by Site CE, valid 30 days.** Equipment failures >$50K reported within 5 business days. Response times: Emergency onsite 15 min (business hrs) / 3 hrs (after hours), complete-or-stabilize within 24 hrs; 3A corrective within 7 days; 3C within 30 days (no consolidating 3Cs into planned work orders). Standards: UFC 3-560-01, UFC 3-601-02, UFC 3-230-02, AFMAN 32-1062/-1065/-1068/-7002, DAFMAN 91-203, DAFMAN 32-1067, NFPA 70/70E/72/25/24/20/17/10/780/2001, ASME A17.1/CSA B44, AFI 32-10141, HAR 11-20-31.

**Program Management (PWS 1.2.1):** Contractor Program Manager is "the one-stop POC to the Government regarding all affairs" — integrates CE (Engineering Tech V/Project Manager), logistics (Supply Tech), IT (IT PM). Weekly IWP (In-service Work Plan) covers a rolling 3-month window in NexGen IT and carries WRRB-approved FPs.

## Site access rules (affect every schedule)

- **VNF screening** — visitor clearance for base access, up to ~1 week lead. Budget it inside the 3-week RFP window (vendor job walks need cleared vendors).
- **Haleakalā Summit:** vehicles inspected for invasive species (protected + sacred land); **NPS Special Use Permit** required, issued for a set duration, to travel up/down the mountain. Escorts required for all project phases (PWS 6.1).

## Known gaps & inconsistencies (flag, don't guess)

- **Appendix X (Core Communications / IT PWS) content is not in the retrieved document** — IT ("ITCC") requirements beyond the SS-10…SS-26 service summary standards are unknown here. IT FPs use the same WT/FP thresholds (>50 hrs or >$2,500 → FP).
- SOW 2-week trigger is worded three ways in the PWS (after AF332 approval / after project identification / after SR input to NexGen). Use **AF332 approval by CE** as the operative trigger and note the discrepancy.
- FCA cycle stated as both annual and every-5-years; PM on-time AQL stated as both 95% and 98%. Cite both and flag.
- PWS 7.3.4.1 references "section 6.6" which does not exist in the document.
- FP proposal timeline: PWS says "within the timeframe specified" without defining it here — confirm per-project with the CO/COR.
