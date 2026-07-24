#!/usr/bin/env python3
"""
build_catalog.py — Build the ROM Quick Catalog for Duke's phone ROM estimator.

WHY THIS EXISTS
---------------
The phone ROM tool used to read the full 7.6 MB / 53,746-row `rsmeans.csv`
live through the Google Drive connector on every scope. That connector only
returns the first ~6,000 rows of the file — which are Division 11 (Equipment:
wine cellars, kitchen shelving), the one division that never gets estimated.
So every session thrashed: wrong slice read, alternate-wording retries,
search_files, a corrupt download_file_content blob, and finally NID guesses.
That thrashing was the ~10-minute latency.

THE FIX
-------
Precompute a tiny, division-organized catalog of the line items Duke's MBSS
work actually uses — harvested from his own VERIFIED ROM history in Drive —
small enough that the connector returns 100% of it in one instant read.

DATA PROVENANCE
---------------
Every RSMEANS row below is a real 12-digit RSMeans code that Duke already
priced and shipped in a prior ROM (LED retrofits, HVAC tower, chiller
replacement, office TI, demo/fence, PA modernization). Prices in those ROMs
are stored two ways:
  - basis="HI"  : the number shown was already Hawaii-adjusted (x1.24).
                  national_ohp = round(shown / 1.24, 2)
  - basis="NAT" : the number shown was a national RSMeans unit price
                  (PA-modernization export). hawaii = round(shown * 1.24, 2)
A small set of NID rows are recurring market allowances that appear at a
STABLE per-unit price across multiple ROMs (LOTO, fixture disposal,
per-area testing/commissioning). They are flagged type="NID".

Run:  python3 build_catalog.py
Out:  rsmeans_quick_catalog.csv   (upload to the Phone ROM Drive folder)
"""

import csv
from pathlib import Path

HAWAII = 1.24

# (line_number, division, description, uom, shown_price, basis, type, keywords)
ITEMS = [
    # ---- DIVISION 01 — GENERAL REQUIREMENTS -------------------------------
    ("174132001000", "01 GENERAL REQUIREMENTS",
     "Final cleaning of work areas, by GC at end of job", "M.S.F.", 200.55, "HI", "RSMEANS",
     "final clean cleanup janitorial end of job gc"),
    ("241191907000", "01 GENERAL REQUIREMENTS",
     "Debris disposal, rubbish dumpster, 10 C.Y., per week", "Week", 657.20, "HI", "RSMEANS",
     "dumpster debris disposal rubbish container haul"),
    ("015419500600", "01 GENERAL REQUIREMENTS",
     "Crane & rigging, 100-ton hydraulic crane crew", "Day", 7190.80, "HI", "RSMEANS",
     "crane rigging hoist lift hydraulic pick set equipment"),
    ("482106379000", "01 GENERAL REQUIREMENTS",
     "Scissor lift, 19' electric, rental incl. delivery/pickup (per month)", "Ea.", 1220.00, "HI", "NID",
     "scissor lift aerial man lift high work access rental"),

    # ---- DIVISION 03 — CONCRETE -------------------------------------------
    ("033053403590", "03 CONCRETE",
     "Structural concrete equipment pad, 10' x 10' x 12\"", "Ea.", 3177.19, "HI", "RSMEANS",
     "concrete equipment pad housekeeping pad slab foundation base"),

    # ---- DIVISION 09 — FINISHES -------------------------------------------
    ("611100220500", "09 FINISHES",
     "Miscellaneous wood blocking / backing, 2\"x6\"", "L.F.", 6.47, "HI", "RSMEANS",
     "wood blocking backing nailer framing 2x6 in-wall"),
    ("081416100100", "08 OPENINGS",
     "Interior door, solid-core wood, frame & hardware, installed", "Ea.", 1178.00, "HI", "NID",
     "interior door solid core wood prehung frame hardware"),
    ("921163305000", "09 FINISHES",
     "Interior partition, metal stud w/ 5/8\" gyp bd both sides, taped", "S.F.", 13.48, "HI", "RSMEANS",
     "partition wall metal stud drywall gypsum gyp board demising"),
    ("991237202000", "09 FINISHES",
     "Paint, interior walls, drywall, primer + finish", "S.F.", 1.00, "HI", "RSMEANS",
     "paint interior wall drywall primer finish coating"),
    ("951231011350", "09 FINISHES",
     "Suspended acoustic ceiling tile, mineral fiber lay-in, 2'x2'", "S.F.", 6.72, "HI", "RSMEANS",
     "ceiling tile acoustic suspended lay-in grid 2x2 mineral fiber act"),
    ("951231060000", "09 FINISHES",
     "Suspended acoustic ceiling tile, mineral fiber lay-in, 2'x4' (patch-back)", "S.F.", 7.42, "HI", "RSMEANS",
     "ceiling tile acoustic suspended lay-in grid 2x4 patch mineral fiber act"),
    ("968131001000", "09 FINISHES",
     "Carpet tile, tufted nylon, 20 oz.", "S.Y.", 48.57, "HI", "RSMEANS",
     "carpet tile flooring nylon floor covering"),
    ("965131307000", "09 FINISHES",
     "Wall base, vinyl, 4\" high", "L.F.", 5.93, "HI", "RSMEANS",
     "wall base vinyl cove rubber trim"),

    # ---- DIVISION 22 — PLUMBING -------------------------------------------
    ("224116163000", "22 PLUMBING",
     "Break-room sink, stainless steel single bowl, w/ faucet", "Ea.", 1056.28, "HI", "RSMEANS",
     "sink stainless steel single bowl break room lavatory faucet"),
    ("224116133580", "22 PLUMBING",
     "Sink rough-in — supply, waste & vent", "Ea.", 1395.45, "HI", "RSMEANS",
     "rough-in plumbing supply waste vent sink drain connection"),
    ("221113442350", "22 PLUMBING",
     "Chilled & condenser water piping tie-ins, steel pipe, welded, 6\" dia.", "L.F.", 145.60, "HI", "RSMEANS",
     "piping pipe chilled condenser water steel welded tie-in 6 inch hydronic"),

    # ---- DIVISION 23 — HVAC -----------------------------------------------
    ("237313100946", "23 HVAC",
     "Air handling unit, built-up, constant volume, single zone, 13,200 CFM (~40 ton)", "Ea.", 62560.89, "HI", "RSMEANS",
     "air handling unit ahu built-up constant volume 40 ton 13200 cfm hvac"),
    ("238126100160", "23 HVAC",
     "Split ductless system, cooling only, single zone, wall mount, 3 ton", "Ea.", 4600.78, "HI", "RSMEANS",
     "split ductless mini-split system cooling ac wall mount 3 ton condenser"),
    ("236416100290", "23 HVAC",
     "Water chiller, centrifugal, packaged, water cooled, 500 ton", "Ea.", 354736.84, "HI", "RSMEANS",
     "chiller water centrifugal packaged water cooled 500 ton"),
    ("230505108020", "23 HVAC",
     "Demo & remove existing water chiller, 110-500 ton, selective demolition", "Ea.", 16926.00, "HI", "RSMEANS",
     "demo remove demolition chiller selective 500 ton"),
    ("237313105220", "23 HVAC",
     "Ceiling supply / return diffuser / register", "Ea.", 118.30, "HI", "RSMEANS",
     "diffuser register grille supply return ceiling air distribution"),
    ("238333103800", "23 HVAC",
     "Thermostat, line voltage, single pole", "Ea.", 206.22, "HI", "RSMEANS",
     "thermostat control line voltage stat temperature"),
    ("230593102700", "23 HVAC",
     "Air balancing, packaged A/C unit", "Ea.", 434.00, "HI", "RSMEANS",
     "air balance balancing tab test adjust hvac commissioning"),
    ("230523303680", "23 HVAC",
     "Cut-in isolation valve, 4\" iron body gate, OS&Y, flanged, tie into existing", "Ea.", 2122.16, "HI", "RSMEANS",
     "valve isolation gate iron body os&y 4 inch flanged cut-in tie-in"),
    ("230523300850", "23 HVAC",
     "Isolation valve, 8\" iron body butterfly, lug type, gear operated", "Ea.", 1954.54, "HI", "RSMEANS",
     "valve isolation butterfly 8 inch iron body lug gear operated chilled water"),

    # ---- DIVISION 26 — ELECTRICAL -----------------------------------------
    ("260505102140", "26 ELECTRICAL",
     "Remove existing recessed lay-in troffer fixture, electrical demolition", "Ea.", 87.71, "HI", "RSMEANS",
     "remove demo demolition fixture troffer light recessed lay-in electrical"),
    ("265113551010", "26 ELECTRICAL",
     "LED troffer, recessed, 2'x4', 4,800 lumens, incl. lamps & mounting", "Ea.", 562.69, "HI", "RSMEANS",
     "led troffer fixture light luminaire recessed 2x4 4800 lumen lay-in"),
    ("262726202460", "26 ELECTRICAL",
     "Duplex receptacle, grounded, 120V, 15A", "Ea.", 34.98, "HI", "RSMEANS",
     "receptacle duplex outlet 120v 15a grounded device"),
    ("262726200200", "26 ELECTRICAL",
     "Wall switch, quiet type, single pole, 15A", "Ea.", 36.74, "HI", "RSMEANS",
     "switch wall single pole 15a quiet toggle device light"),
    ("262726202110", "26 ELECTRICAL",
     "Dimmer switch, electronic low-voltage / LED compatible, 600W", "Ea.", 303.17, "HI", "RSMEANS",
     "dimmer switch led low voltage 600w lighting control"),
    ("260519901200", "26 ELECTRICAL",
     "Wire, copper stranded, 600V, #12 THWN-THHN — branch & control", "C.L.F.", 176.99, "HI", "RSMEANS",
     "wire copper stranded thwn thhn 12 awg branch control conductor 600v"),
    ("265213160270", "26 ELECTRICAL",
     "Emergency light / exit sign combo unit", "Ea.", 605.39, "HI", "RSMEANS",
     "emergency light exit sign combo egress"),
    ("262419401260", "26 ELECTRICAL",
     "Combination motor starter / VFD, size 4, 100 HP, NEMA 7", "Ea.", 23103.25, "HI", "RSMEANS",
     "motor starter vfd variable frequency drive 100 hp size 4 combination"),

    # ---- DIVISION 27 — COMMUNICATIONS -------------------------------------
    ("271543130120", "27 COMMUNICATIONS",
     "Voice/data drop — outlet, Cat6 jack, ~50 LF cable, per outlet", "Ea.", 239.82, "HI", "RSMEANS",
     "voice data drop outlet cat6 jack cabling network per outlet"),
    ("271513137242", "27 COMMUNICATIONS",
     "Structured cabling, Cat6, plenum-rated (CMP), horizontal", "L.F.", 1.26, "NAT", "RSMEANS",
     "structured cabling cat6 plenum cmp horizontal network wire"),
    ("271323130100", "27 COMMUNICATIONS",
     "Fiber optic cable, 12-strand, single mode, backbone", "L.F.", 2.31, "NAT", "RSMEANS",
     "fiber optic cable 12 strand single mode backbone"),
    ("271323130300", "27 COMMUNICATIONS",
     "Fiber optic connector / termination", "Ea.", 65.20, "NAT", "RSMEANS",
     "fiber optic connector termination splice"),
    ("271323130500", "27 COMMUNICATIONS",
     "Fiber optic patch panel, 12-port", "Ea.", 559.43, "NAT", "RSMEANS",
     "fiber optic patch panel 12 port"),
    ("271119103000", "27 COMMUNICATIONS",
     "Patch panel, RJ-45/110 type, 48-port", "Ea.", 780.04, "NAT", "RSMEANS",
     "patch panel rj45 110 48 port copper"),
    ("275119100400", "27 COMMUNICATIONS",
     "Sound system speaker, ceiling or wall, IP/PoE-enabled", "Ea.", 318.85, "NAT", "RSMEANS",
     "speaker sound system ceiling wall ip poe paging pa"),
    ("272129102040", "27 COMMUNICATIONS",
     "Network switch, managed, 48-port, PoE+", "Ea.", 2123.20, "NAT", "RSMEANS",
     "network switch managed 48 port poe ethernet"),
    ("271116200110", "27 COMMUNICATIONS",
     "Rack mount cabinet, 80\"H x 24\"W x 40\"D", "Ea.", 1540.85, "NAT", "RSMEANS",
     "rack cabinet enclosure 80 24 40 server network mount"),
    ("270505300412", "27 COMMUNICATIONS",
     "Speaker, electrical demolition, remove", "Ea.", 29.90, "NAT", "RSMEANS",
     "speaker remove demo demolition"),
    ("270505200240", "27 COMMUNICATIONS",
     "Telephone/PA cable, electrical demolition, remove", "L.F.", 0.25, "NAT", "RSMEANS",
     "cable telephone pa remove demo demolition"),

    # ---- DIVISION 31 — EARTHWORK ------------------------------------------
    ("312316141650", "31 EARTHWORK",
     "Utility trench, chain trencher, common earth, 8\" wide, 18\" deep", "L.F.", 3.84, "HI", "RSMEANS",
     "trench excavation utility chain trencher earth dig 8 inch 18 inch"),

    # ---- DIVISION 32 — EXTERIOR IMPROVEMENTS ------------------------------
    ("323113200200", "32 EXTERIOR IMPROVEMENTS",
     "Chain link fence, industrial, galv., 3-strand barb, 9 ga., 6' high, incl. excav & concrete", "L.F.", 54.94, "HI", "RSMEANS",
     "fence chain link security barbed wire galvanized 6 foot perimeter"),
    ("323113104764", "32 EXTERIOR IMPROVEMENTS",
     "Double swing gate, chain link, galv., 3-strand barbed wire, 10' x 10'", "Ea.", 3095.72, "HI", "RSMEANS",
     "gate double swing chain link fence 10x10 vehicle"),

    # ---- RECURRING NID ALLOWANCES (stable per-unit across ROMs) -----------
    ("713204558000", "26 ELECTRICAL",
     "Circuit de-energization, lockout/tagout, temporary lighting (per work area/floor)", "Ea.", 496.00, "HI", "NID",
     "loto lockout tagout de-energize shutdown temporary lighting isolation"),
    ("604418327000", "26 ELECTRICAL",
     "Removed fixture, lamp & ballast disposal / recycling", "Ea.", 14.88, "HI", "NID",
     "disposal recycling fixture lamp ballast universal waste removal"),
    ("558930214000", "01 GENERAL REQUIREMENTS",
     "Testing, commissioning & calibration (per system/floor)", "Ea.", 496.00, "HI", "NID",
     "testing commissioning calibration startup verification"),

    # ---- SUMMIT NID RATE CARD (recurring Summit/AF equipment) -------------
    # Accepted market allowances for equipment that recurs on Haleakala Summit
    # scopes. All NID (kickoff allowances, refined by vendor quotes). Stored as
    # already-Maui values. Review/override any number and re-run this script.
    ("236313100510", "23 HVAC",
     "CRAC unit, computer-room A/C, air-cooled DX, 5-ton, installed w/ connections", "Ea.", 32000.00, "HI", "NID",
     "crac cracu computer room air conditioner precision cooling 5 ton dx data equipment room"),
    ("236313100715", "23 HVAC",
     "CRAC unit, computer-room A/C, air-cooled DX, 7.5-ton, installed w/ connections", "Ea.", 42000.00, "HI", "NID",
     "crac cracu computer room air conditioner precision cooling 7.5 ton dx data equipment room"),
    ("236313101010", "23 HVAC",
     "CRAC unit, computer-room A/C, air-cooled DX, 10-ton, installed w/ connections", "Ea.", 54000.00, "HI", "NID",
     "crac cracu computer room air conditioner precision cooling 10 ton dx data equipment room"),
    ("232900100240", "23 HVAC",
     "Chilled-water bypass / control valve w/ actuator, 2\"-3\", installed", "Ea.", 2400.00, "HI", "NID",
     "bypass control valve chilled water actuator 2 3 inch modulating hydronic"),
    ("262816100330", "26 ELECTRICAL",
     "Breaker, 3-phase, 30A, bolt-on, in existing panel, installed", "Ea.", 460.00, "HI", "NID",
     "breaker circuit 3 phase three phase 30 amp 30a bolt-on panel"),
    ("262816100660", "26 ELECTRICAL",
     "Breaker, 3-phase, 60A, bolt-on, in existing panel, installed", "Ea.", 720.00, "HI", "NID",
     "breaker circuit 3 phase three phase 60 amp 60a bolt-on panel"),
    ("262816101100", "26 ELECTRICAL",
     "Breaker, 3-phase, 100A, bolt-on, in existing panel, installed", "Ea.", 1150.00, "HI", "NID",
     "breaker circuit 3 phase three phase 100 amp 100a bolt-on panel"),
    ("262816200600", "26 ELECTRICAL",
     "Safety disconnect switch, fused, NEMA 3R, up to 60A, installed", "Ea.", 680.00, "HI", "NID",
     "disconnect safety switch fused nema 3r 60 amp 60a weatherproof"),
    ("262816201000", "26 ELECTRICAL",
     "Safety disconnect switch, fused, NEMA 3R, 100A, installed", "Ea.", 1250.00, "HI", "NID",
     "disconnect safety switch fused nema 3r 100 amp 100a weatherproof"),
    ("260519500050", "26 ELECTRICAL",
     "Feeder allowance (conduit + conductors + install), run < 50 LF", "Ea.", 2600.00, "HI", "NID",
     "feeder allowance conduit conductors run under 50 lf short branch power"),
    ("260519500100", "26 ELECTRICAL",
     "Feeder allowance (conduit + conductors + install), run 50-100 LF", "Ea.", 4900.00, "HI", "NID",
     "feeder allowance conduit conductors run 50 100 lf medium branch power"),
    ("260519500200", "26 ELECTRICAL",
     "Feeder allowance (conduit + conductors + install), run 100+ LF", "Ea.", 8200.00, "HI", "NID",
     "feeder allowance conduit conductors run over 100 lf long branch power"),

    # ---- SUMMIT RATE CARD, expansion (UPS / PDU / gen / chiller / pump) ----
    # UPS (uninterruptible power supply), installed w/ batteries
    ("263353100010", "26 ELECTRICAL",
     "UPS, uninterruptible power supply, 10 kVA, incl. batteries, installed", "Ea.", 12000.00, "HI", "NID",
     "ups uninterruptible power supply 10 kva battery backup double conversion"),
    ("263353100020", "26 ELECTRICAL",
     "UPS, uninterruptible power supply, 20 kVA, incl. batteries, installed", "Ea.", 20000.00, "HI", "NID",
     "ups uninterruptible power supply 20 kva battery backup double conversion"),
    ("263353100040", "26 ELECTRICAL",
     "UPS, uninterruptible power supply, 40 kVA, incl. batteries, installed", "Ea.", 34000.00, "HI", "NID",
     "ups uninterruptible power supply 40 kva battery backup double conversion"),
    ("263353100080", "26 ELECTRICAL",
     "UPS, uninterruptible power supply, 80 kVA, incl. batteries, installed", "Ea.", 60000.00, "HI", "NID",
     "ups uninterruptible power supply 80 kva battery backup double conversion"),
    # PDU (power distribution unit)
    ("262726300030", "26 ELECTRICAL",
     "PDU, power distribution unit, rack-mount, metered, 30A 3-phase", "Ea.", 1800.00, "HI", "NID",
     "pdu power distribution unit rack mount metered 30a 3 phase strip"),
    ("262726300075", "26 ELECTRICAL",
     "PDU, power distribution unit, floor-mount, 75 kVA, w/ distribution", "Ea.", 22000.00, "HI", "NID",
     "pdu power distribution unit floor mount 75 kva data center"),
    ("262726300150", "26 ELECTRICAL",
     "PDU, power distribution unit, floor-mount, 150 kVA, w/ distribution", "Ea.", 38000.00, "HI", "NID",
     "pdu power distribution unit floor mount 150 kva data center"),
    # Diesel generators (incl. sub-base fuel tank) + ATS separate
    ("263213100100", "26 ELECTRICAL",
     "Generator, diesel, 100 kW, incl. sub-base fuel tank, installed", "Ea.", 85000.00, "HI", "NID",
     "generator diesel genset 100 kw standby emergency sub-base tank"),
    ("263213100250", "26 ELECTRICAL",
     "Generator, diesel, 250 kW, incl. sub-base fuel tank, installed", "Ea.", 150000.00, "HI", "NID",
     "generator diesel genset 250 kw standby emergency sub-base tank"),
    ("263213100500", "26 ELECTRICAL",
     "Generator, diesel, 500 kW, incl. sub-base fuel tank, installed", "Ea.", 260000.00, "HI", "NID",
     "generator diesel genset 500 kw standby emergency sub-base tank"),
    ("263213100750", "26 ELECTRICAL",
     "Generator, diesel, 750 kW, incl. sub-base fuel tank, installed", "Ea.", 360000.00, "HI", "NID",
     "generator diesel genset 750 kw standby emergency sub-base tank"),
    ("263623100400", "26 ELECTRICAL",
     "Automatic transfer switch (ATS), 400A, installed", "Ea.", 18000.00, "HI", "NID",
     "ats automatic transfer switch 400 amp 400a generator changeover"),
    # Water-cooled chillers (packaged; condenser-water side / tower separate)
    ("236416200030", "23 HVAC",
     "Water chiller, packaged, water-cooled, 30-ton, installed (condenser-water side separate)", "Ea.", 48000.00, "HI", "NID",
     "chiller water cooled packaged 30 ton scroll condenser"),
    ("236416200060", "23 HVAC",
     "Water chiller, packaged, water-cooled, 60-ton, installed (condenser-water side separate)", "Ea.", 85000.00, "HI", "NID",
     "chiller water cooled packaged 60 ton scroll screw condenser"),
    ("236416200100", "23 HVAC",
     "Water chiller, packaged, water-cooled, 100-ton, installed (condenser-water side separate)", "Ea.", 135000.00, "HI", "NID",
     "chiller water cooled packaged 100 ton screw condenser"),
    ("236416200150", "23 HVAC",
     "Water chiller, packaged, water-cooled, 150-ton, installed (condenser-water side separate)", "Ea.", 190000.00, "HI", "NID",
     "chiller water cooled packaged 150 ton screw condenser"),
    # Pumps, base-mounted end-suction centrifugal (chilled/condenser water)
    ("232123100050", "23 HVAC",
     "Pump, base-mounted end-suction centrifugal, chilled/condenser water, 5 HP, installed", "Ea.", 6500.00, "HI", "NID",
     "pump base mounted end suction centrifugal chilled condenser water 5 hp hydronic"),
    ("232123100100", "23 HVAC",
     "Pump, base-mounted end-suction centrifugal, chilled/condenser water, 10 HP, installed", "Ea.", 9500.00, "HI", "NID",
     "pump base mounted end suction centrifugal chilled condenser water 10 hp hydronic"),
    ("232123100250", "23 HVAC",
     "Pump, base-mounted end-suction centrifugal, chilled/condenser water, 25 HP, installed", "Ea.", 16000.00, "HI", "NID",
     "pump base mounted end suction centrifugal chilled condenser water 25 hp hydronic"),
    ("232123100500", "23 HVAC",
     "Pump, base-mounted end-suction centrifugal, chilled/condenser water, 50 HP, installed", "Ea.", 26000.00, "HI", "NID",
     "pump base mounted end suction centrifugal chilled condenser water 50 hp hydronic"),
]


def main():
    out = Path(__file__).with_name("rsmeans_quick_catalog.csv")
    rows = []
    for line_number, division, desc, uom, shown, basis, typ, kw in ITEMS:
        if basis == "HI":
            hawaii = round(shown, 2)
            national = round(shown / HAWAII, 2)
        elif basis == "NAT":
            national = round(shown, 2)
            hawaii = round(shown * HAWAII, 2)
        else:
            raise ValueError(f"bad basis {basis}")
        rows.append({
            "line_number": line_number,
            "division": division,
            "description": desc,
            "uom": uom,
            "unit_cost_hi": f"{hawaii:.2f}",
            "national_ohp": f"{national:.2f}",
            "type": typ,
            "keywords": kw,
        })

    # sort by division then description for clean division grouping on the phone
    rows.sort(key=lambda r: (r["division"], r["description"]))

    fields = ["line_number", "division", "description", "uom",
              "unit_cost_hi", "national_ohp", "type", "keywords"]
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(rows)

    verified = sum(1 for r in rows if r["type"] == "RSMEANS")
    nid = sum(1 for r in rows if r["type"] == "NID")
    divs = sorted({r["division"] for r in rows})
    print(f"Wrote {out} — {len(rows)} items ({verified} RSMeans, {nid} NID allowances)")
    print(f"Divisions: {', '.join(d.split()[0] for d in divs)}")
    print(f"File size: {out.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
