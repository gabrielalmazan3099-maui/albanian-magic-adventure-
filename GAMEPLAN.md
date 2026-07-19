# Deliverable Package Agent Team — Game Plan

A Cowork multi-agent workflow that develops **Duke's rough-draft SOW** into finished deliverables — **Executive Summary, SOW (Word), ROM (Excel), RFP (Word), and CBP (Contractor Bid Package, one consolidated Word doc)** — through a department-manager review chain, gated by a Program Manager before anything reaches you.

**Your AF 332 is the trigger, not the input.** When an AF 332 comes to you, that's your cue to hand the team a rough-draft SOW (files live in Google Drive or Gabe's Downloads, both Cowork-visible). The team delivers in the order your contract actually runs:

1. **SOW + ROM package** first — reviewed, reconciled, gated.
2. **RFP** — so you can solicit bids (3-bid minimum, VNF screening inside the 3-week window).
3. **CBP** — *you* solicit and receive the bids; then the team completes the CBP from them (a shell waits in the package until the bids arrive).

Built for the **MBSS contract** (Kūpono ↔ 15 SPSS): the FP lifecycle (AF332 → SOW in 2 weeks → 3-week RFP window with VNF screening → 3-bid CBP → WRRB → NTP → LOA closeout), the three mandatory lenses (O&M / Environmental / Safety), and your existing kit in Gabe's Downloads (`Projects/ROM Tool/`, `Templates/`, per-project `CLAUDE.md`s) all feed it — see `.claude/contract/CONTRACT_PROFILE.md`.

## The org chart

```mermaid
flowchart TD
    AF[AF 332 to Duke\nhis private trigger] -.-> A
    A[Duke's rough-draft SOW\nDrive / Gabe's Downloads] --> PM[Project Manager\nintake + scope brief]
    PM --> QM[Quality Manager\n+ analyst]
    PM --> SM[Safety Manager\n+ analyst]
    PM --> EM[Environmental Manager\n+ analyst]
    PM --> LM[Logistics Manager\n+ analyst]
    PM --> OM[O&M Manager\n+ analyst]
    PM --> PMC[Project Manager\ncost & schedule team]
    QM & SM & EM & LM & OM & PMC --> CR{Conflict\nresolution\nround}
    CR -->|departments agree| ASM[Project Manager team\nassembles SOW + ROM, then RFP\nplus a CBP shell]
    CR -->|can't agree| ESC[Escalation list\nfor Program Manager]
    ESC --> ASM
    ASM --> PGM[Program Manager\nfinal review gate]
    PGM -->|fail| ASM
    PGM -->|pass| YOU([Duke\nSOW+ROM package, RFP + transmittal])
    YOU -->|solicits & receives bids| CBP[CBP stage\nteam completes the CBP\nfrom the bids → Program Manager gate → Duke]
```

## The team

Each department manager is a defined agent in `.claude/agents/`, chartered against your contract (see `.claude/contract/CONTRACT_PROFILE.md`). Each department runs as **manager + analyst**: an analyst produces the department's raw take on the scope, then the manager hardens it before it leaves the department — that's the "team under them."

| Agent | Role in the package |
|---|---|
| `project-manager` | Rough-SOW intake, scope brief, cost/schedule, assembles the SOW+ROM+RFP package, later completes the CBP from bids |
| `quality-manager` | DFOWs, three-phase control, submittals, inspection/test plans, acceptance criteria |
| `safety-manager` | AHAs, EM 385-1-1/OSHA, permits (hot work, confined space, LOTO…), safety plan requirements |
| `environmental-manager` | Hazmat surveys, waste streams, spill prevention, permits, base environmental coordination |
| `logistics-manager` | Long-lead items, GFP/CFP split, base access, laydown, property disposition |
| `om-manager` | Outage windows, tie-in/cutover, commissioning, turnover package, spares & training |
| `program-manager` | Final gate — completeness, cross-document consistency, department requirements honored. Writes your transmittal note. |

## Two stages, five phases each

The workflow runs in two stages. The **draft stage** (default) produces the SOW+ROM package and RFP; the **CBP stage** (`stage:"cbp"`) runs later, once you return the bids you received, and completes the CBP. Both stages run the same five phases:

1. **Intake** — the Project Manager reads the **rough-draft SOW** (draft stage) or **tabulates the received bids** (CBP stage), restates everything, classifies the work (WT vs FP), and lists every assumption and open question. Nothing is silently gap-filled.
2. **Department Review** — all six departments work the brief **in parallel**: in the draft stage they impose requirements (with standard/PWS citations), cost items with basis, schedule impacts, and positions; in the CBP stage they check each received bid for compliance against the requirements they set.
3. **Conflict Resolution** — a coordination scan finds genuine cross-department conflicts; each is argued out from the departments' actual positions and resolved **before anything goes up**. Safety and environmental compliance never trade away; cost and schedule flex. Only genuinely above-their-level decisions escalate to the Program Manager.
4. **Assembly** — the Project Manager team drafts the stage deliverables in parallel, then the Executive Summary on top. Draft stage: **SOW, ROM, RFP, and a CBP shell** (structure only — no vendor numbers). CBP stage: the **completed CBP**, with the Kūpono total reconciled to the ROM benchmark.
5. **Program Review** — the Program Manager gates every deliverable. Failures kick back with concrete issues, departments revise, and the loop repeats (up to 3 rounds). On pass, you get the package plus the Program Manager's transmittal note. If anything still fails after 3 rounds, it's delivered **with exceptions clearly flagged** — never silently.

## How to run it

Per project, in Cowork (with this folder/repo as the working directory):

```
Draft stage:  /deliverable-package <path or Drive name of the ROUGH-DRAFT SOW>  — project "<project name>"
CBP stage:    "Bids are in for <project> — complete the CBP"  (point it at the received bids)
```

or just tell Claude: *"Here's the rough SOW for <project> — run the deliverable package."* The skill locates the input (Gabe's Downloads, Google Drive, or pasted text), runs the workflow, writes the package to `deliverables/<project-slug>/`, converts to Word/Excel on request, and hands you:

- the Program Manager's transmittal note,
- pass/exceptions status,
- escalations and open questions that need **your** decision,
- the deliverables (SOW + ROM + RFP + CBP shell in the draft stage; the completed CBP once bids come in).

## What's where

```
.claude/
  agents/            the seven manager charters
  workflows/
    deliverable-package.js   the orchestration (phases, schemas, review loop)
  skills/
    deliverable-package/     the /deliverable-package command
  contract/
    CONTRACT_PROFILE.md      your contract's specifics (PWS refs, standards, thresholds)
deliverables/<project>/      one folder per project (SOW, ROM, RFP, CBP shell → then completed CBP)
GAMEPLAN.md                  this file
```

## Design rules baked in

- **Departments resolve their own conflicts** at working level before output goes up — exactly one escalation path (to the Program Manager) for decisions above their level.
- **The AF 332 never reaches the team.** It's your trigger; the team works from the rough-draft SOW you hand it.
- **Bids gate the CBP.** The team ships a CBP shell in the draft stage and completes it only from the real bids you receive — no fabricated vendor numbers.
- **Every number has a basis.** ROM lines cite quantity and unit-cost sources; the Kūpono total reconciles to the ROM benchmark.
- **Compliance is asymmetric.** Safety/environmental requirements are hold points; cost and schedule are the negotiable dimensions.
- **You only see finished work** — plus the short list of decisions that are genuinely yours (escalations, open questions from a thin rough draft).
- **Contract specifics live in one file** (`CONTRACT_PROFILE.md`), so the same team works on the next contract by swapping that file.
