# HANDOFF — Duke's Phone ROM Estimator (v2, fast catalog)

**Purpose:** Upload this file at the start of a new chat to continue the work with full context.
Self-contained — a fresh session needs nothing else to help.
**Supersedes** `HANDOFF_ROM_Phone_Tool.md` (v1).

---

## Who / goal
- **Duke** = Gabriel Almazan, Senior Project Manager, Kūpono Government Services
  (U.S. Space Force / Air Force MBSS contract, Maui, HI — including Haleakalā Summit sites).
- **Goal:** a tool Duke can use **from his phone** to turn *any* scope of work into a full,
  estimator-grade **ROM (Rough Order of Magnitude)** estimate in his format — because he can't
  always bring his Mac to work. It's a *kickoff* estimate; real vendor quotes replace the numbers
  later, so "close-enough, looks right, moves the project" is the bar.

## What was broken (the ~10-minute problem)
The claude.ai "ROM Estimator" Project read the full **7.6 MB / 53,746-row `rsmeans.csv`** live
through the Google Drive connector on every scope. **The connector only ever returns the first
~6,000 rows of that file — which are Division 11 (Equipment): wine cellars and kitchen shelving**,
the one division Duke never estimates.

So every session thrashed: wrong slice read → item not found → alternate-wording retries →
repeated `search_files` → a corrupt `download_file_content` blob → digging through old ROM files →
NID guesses. That thrashing *was* the ~10-minute latency and the "it can't see referenced docs"
symptom. Confirmed by reproducing it directly, not inferred.

## The fix (built + verified)
A tiny, division-organized **Quick Catalog** in Drive — small enough that the connector returns
**100% of it in a single read**. Project instructions rewritten to read that catalog once, by
stored file ID, and never touch the giant file.

- **Catalog:** `rsmeans_quick_catalog.csv` — **82 items, ~14.6 KB**
  (45 verified RSMeans codes + 37 recurring NID allowances), Divisions 01, 03, 08, 09, 22, 23,
  26, 27, 31, 32. Columns: `line_number, division, description, uom, unit_cost_hi, national_ohp,
  type, keywords`.
- **`unit_cost_hi` is already Hawaii-adjusted (×1.24)** — used directly, never re-multiplied.
- Verified end-to-end: `read_file_content` returns every row, Div 01 → Div 32, no truncation.

### Where the catalog data came from
The connector can't read past Division 11 of `rsmeans.csv` — *for anyone, including Claude Code*.
So the catalog was harvested from **Duke's own verified ROM history already in Drive** (LED
retrofits, HVAC tower, chiller replacement, office TI, demo/fence, PA modernization). Every
`RSMEANS` row is a real 12-digit code he already priced and shipped.

### Summit Rate Card (the NID allowances)
Recurring Summit/AF equipment that isn't in RSMeans, so it used to get re-invented (and drift)
every estimate. Now fixed values for consistency estimate-to-estimate:

| Category | Tiers → Allowance (Maui) |
|---|---|
| CRAC units | 5-ton $32k · 7.5-ton $42k · 10-ton $54k |
| Water-cooled chillers | 30-ton $48k · 60-ton $85k · 100-ton $135k · 150-ton $190k |
| Pumps (base-mount end-suction) | 5 HP $6.5k · 10 HP $9.5k · 25 HP $16k · 50 HP $26k |
| Diesel generators | 100 kW $85k · 250 kW $150k · 500 kW $260k · 750 kW $360k |
| ATS | 400A $18k |
| UPS | 10 kVA $12k · 20 kVA $20k · 40 kVA $34k · 80 kVA $60k |
| PDU | rack 30A $1.8k · 75 kVA $22k · 150 kVA $38k |
| Breakers (3-phase) | 30A $460 · 60A $720 · 100A $1,150 |
| Disconnects (fused, NEMA 3R) | ≤60A $680 · 100A $1,250 |
| Feeder allowance | <50 LF $2.6k · 50–100 LF $4.9k · 100+ LF $8.2k |
| CW bypass/control valve | 2–3" $2.4k |

**These are seed values, not Duke-confirmed numbers.** He was shown the table and asked for
overrides; he approved the categories (diesel gens, ATS as its own line, HP pump tiers,
water-cooled chillers) but hasn't yet supplied real dollar figures. **Open item:** replace seeds
with accepted numbers when he has them.

## Current state — DONE
- Catalog built, uploaded to Drive, read-back verified.
- Project instructions rewritten (single paste-in block, identity facts folded in).
- Three fixes from Duke's live CRAC-unit test applied: stored file ID (saves a tool call),
  backslash-escaping parse note, and the Summit Rate Card (the real data gap).
- All work committed and pushed to draft PR #3.

## Open items (Duke's to-dos)
1. **Paste the current instructions block** into the Project's Custom Instructions (replacing the
   old text). It's in `ROM_Project_Instructions_v2.md`, below the `---`.
2. **Leave Project Memory and Project Knowledge empty.** Identity/context facts are folded into
   the instructions block, so there is nothing else to configure. Do **not** upload `rsmeans.csv`
   or the old office-TI format exemplar to Knowledge — the giant file is the original disease, and
   the old exemplar contradicts the current format rules (it shows NID on the customer tab and has
   no Date/Rev line).
3. **Confirm the Drive connector** is enabled on the Project and can see the
   `Phone ROM (Claude Project)` folder.
4. **Trash the superseded Drive files** (the connector has no delete, so this is manual):
   - old catalogs `1UfcK-pMM__pvATkxzaiZsnRFUs2JVQxD`, `1bJPH4V9kMnhPYUgSfTVSuZAGRtIwiqCz`
   - old instructions `1AVpPUZW1ciV5obB08PEcgpc6OKCoLzTH`, `1Q9d3O2GGDFV8murUjW14md2K3jQdATe2`
   Harmless if left (reads go by ID), just tidier gone.
5. **After the first phone run,** confirm Tab 1 shows **no `NID`** suffix and the header carries
   the **Date | Rev** line.
6. **Supply real Summit Rate Card numbers** when available (see table above).

## Key locations
- **Drive folder:** `Phone ROM (Claude Project)` —
  https://drive.google.com/drive/folders/1ka6Yef66oE3Cv1-Uau32zSUJU6Kn3-Zt
- **Live catalog:** `rsmeans_quick_catalog.csv` — file ID `12qvp59BFBO252jughstzvi74bFhfMzCk`
- **Live instructions:** `ROM_Project_Instructions_v2.md` — file ID `1AASOjRf7RxgTdWxRHRQvYEzLpD-C9v6-`
- **Repo (this work):** `gabrielalmazan3099-maui/albanian-magic-adventure-`, branch
  `claude/phone-google-drive-access-6psa36`, folder `rom-tool/`, draft **PR #3**.
  *(Note: that repo is otherwise an unrelated kids' language game — it's just where this session
  was scoped to work. The real deliverables are the Drive files.)*
- **Exact-lookup engine (Mac):** `Projects/ROM Tool/_engine/rsmeans.db` via the `/rom` skill.

## Decisions locked (do not relitigate)
- Estimator-grade, not exact lookups (accepted for the phone path).
- Claude-app + Project (not a custom API app).
- Pricing from the Quick Catalog only — **never** the full `rsmeans.csv`, **never**
  `download_file_content`.
- Cost basis: RSMeans Total O&P (national) × **1.24**; NID lines never $0.
- `NID` designation on internal **Tab 2** only, never customer **Tab 1**.
- Name spelling: **Gabriel Almazan**.
- Downloadable two-tab `.xlsx` from the phone app is **confirmed working** (Duke verified).

## How to change the catalog (for a future session)
1. Edit the `ITEMS` list in `rom-tool/build_catalog.py` (price provenance is documented in the
   file header: `HI` = value already Hawaii-adjusted, `NAT` = national, gets ×1.24).
2. Re-run `python3 build_catalog.py` → regenerates `rsmeans_quick_catalog.csv`.
3. Upload to the Drive folder. **The connector has no in-place update** — uploading mints a *new*
   file ID.
4. **Update the file ID in the instructions block** and have Duke re-paste it. Trash the old
   Drive file.

## Known extension path (not done)
A complete per-division split of all 53,746 rows isn't buildable through the connector. If Duke
uploads the full `rsmeans.csv` (or `New_rsmeans.csv`) **directly into a Claude Code chat from his
Mac**, it lands on disk off-connector and the whole file can be processed — then `build_catalog.py`
can be extended to emit per-division files for full coverage. Not needed for the common work.
