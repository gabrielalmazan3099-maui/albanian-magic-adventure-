# Phone ROM Estimator — fast catalog fix

Tooling to make Duke's (Gabriel Almazan / Kūpono Government Services) phone-based
ROM estimator fast and reliable when driven from the Claude mobile app + Google
Drive connector.

## The problem this fixes
The claude.ai "ROM Estimator" Project read the full **7.6 MB / 53,746-row
`rsmeans.csv`** live through the Drive connector on every scope. The connector
only ever returns the **first ~6,000 rows** of that file — which are **Division 11
(Equipment): wine cellars and kitchen shelving**, the one division that never
gets estimated. Every session thrashed:

- wrong slice read → item not found
- alternate-wording retries, repeated `search_files`
- `download_file_content` → oversized/corrupt blob
- fall back to digging through old ROMs → NID guesses

That thrashing was the **~10-minute** latency and the "can't see referenced docs"
symptom.

## The fix
Precompute a tiny, division-organized **Quick Catalog** of the line items Duke's
MBSS work actually uses — harvested from his own **verified ROM history in Drive**
— small enough (~15 KB, 82 rows) that the connector returns **100% of it in one
read**. The Project instructions are rewritten to read that catalog once (by
stored file ID) and never touch the giant file.

Verified end-to-end: after upload, `read_file_content` on the catalog returns all
rows (Div 01 → Div 32), no truncation.

**Current Drive file ID:** `12qvp59BFBO252jughstzvi74bFhfMzCk` — the instructions
read this ID directly (no `search_files` round trip). Re-running `build_catalog.py`
and re-uploading mints a new ID (the connector has no in-place update); update the
ID in `ROM_Project_Instructions_v2.md` and trash the old Drive file when that
happens.

## Files
| File | What it is |
|------|-----------|
| `build_catalog.py` | Reproducible builder. Encodes the verified line items (with price provenance) and emits the catalog CSV. |
| `rsmeans_quick_catalog.csv` | The generated catalog. **Uploaded to Drive** → `Phone ROM (Claude Project)` folder. Columns: `line_number, division, description, uom, unit_cost_hi, national_ohp, type, keywords`. |
| `ROM_Project_Instructions_v2.md` | The new Project custom-instructions. **Uploaded to Drive** and to be pasted into the claude.ai Project. |

## Catalog contents
82 items across Divisions 01, 03, 08, 09, 22, 23, 26, 27, 31, 32
(45 verified RSMeans codes + 37 recurring NID allowances). `unit_cost_hi` is
already Hawaii-adjusted (×1.24); `national_ohp` is the pre-Hawaii number for the
Tab 2 cost-basis note.

The NID allowances include a **Summit Rate Card** — accepted market allowances
for equipment that recurs on Haleakalā Summit / AF scopes but isn't in RSMeans:
CRAC units (5 / 7.5 / 10-ton), water-cooled chillers (30 / 60 / 100 / 150-ton),
base-mounted pumps (5 / 10 / 25 / 50 HP), diesel generators (100 / 250 / 500 /
750 kW), automatic transfer switch (400A), UPS (10 / 20 / 40 / 80 kVA), PDUs
(rack / 75 / 150 kVA), 3-phase breakers (30 / 60 / 100A), fused disconnects
(≤60A / 100A), feeder allowances by run band (<50 / 50–100 / 100+ LF), and a
chilled-water bypass/control valve. These seed values keep pricing consistent
estimate-to-estimate; adjust any in `build_catalog.py` and re-run.

## Duke's 2 setup steps on the phone/desktop
1. Open the "ROM Estimator" Project → **Custom Instructions** → paste the contents
   of `ROM_Project_Instructions_v2.md` (replacing the old instructions).
2. Make sure the Project's Drive connector can see the `Phone ROM (Claude Project)`
   folder so it can read `rsmeans_quick_catalog.csv`. **Do not** add the giant
   `rsmeans.csv` to the Project.

## Data-access note / future extension
The catalog is built from Duke's verified ROM history because the Drive connector
cannot read past Division 11 of `rsmeans.csv` (truncation). To grow the catalog
or build a complete per-division split of all 53k rows, upload the full
`rsmeans.csv` (or `New_rsmeans.csv`) into a Claude Code chat from the Mac — it can
process the whole file off-connector — then re-run `build_catalog.py` extended
against it.
