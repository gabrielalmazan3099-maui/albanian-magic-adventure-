# Deliverable Package Agent Team — Game Plan

A Cowork multi-agent workflow that takes a new **AF Form 332 / scope of work** and produces the full project deliverable package — **Executive Summary, ROM (Excel-ready), SOW (Word), RFP, CBP (Contractor Bid Package, one consolidated Word doc)** — through a department-manager review chain, gated by a Program Manager before anything reaches you.

Built for the **MBSS contract** (Kūpono ↔ 15 SPSS): the FP lifecycle (AF332 → SOW in 2 weeks → 3-week RFP window with VNF screening → 3-bid CBP → WRRB → NTP → LOA closeout), the three mandatory lenses (O&M / Environmental / Safety), and your existing kit in Gabe's Downloads (`Projects/ROM Tool/`, `Templates/`, per-project `CLAUDE.md`s) all feed it — see `.claude/contract/CONTRACT_PROFILE.md`.

## The org chart

```mermaid
flowchart TD
    A[AF 332 arrives] --> PM[Project Manager\nintake + scope brief]
    PM --> QM[Quality Manager\n+ analyst]
    PM --> SM[Safety Manager\n+ analyst]
    PM --> EM[Environmental Manager\n+ analyst]
    PM --> LM[Logistics Manager\n+ analyst]
    PM --> OM[O&M Manager\n+ analyst]
    PM --> PMC[Project Manager\ncost & schedule team]
    QM & SM & EM & LM & OM & PMC --> CR{Conflict\nresolution\nround}
    CR -->|departments agree| ASM[Project Manager team\nassembles ROM, SOW, RFP, CBP\nthen Executive Summary]
    CR -->|can't agree| ESC[Escalation list\nfor Program Manager]
    ESC --> ASM
    ASM --> PGM[Program Manager\nfinal review gate]
    PGM -->|fail| ASM
    PGM -->|pass every deliverable| YOU([Gabe\nfinal package + transmittal note])
```

## The team

Each department manager is a defined agent in `.claude/agents/`, chartered against your contract (see `.claude/contract/CONTRACT_PROFILE.md`). Each department runs as **manager + analyst**: an analyst produces the department's raw take on the scope, then the manager hardens it before it leaves the department — that's the "team under them."

| Agent | Role in the package |
|---|---|
| `project-manager` | AF 332 intake, scope brief, cost/schedule, assembles all five deliverables |
| `quality-manager` | DFOWs, three-phase control, submittals, inspection/test plans, acceptance criteria |
| `safety-manager` | AHAs, EM 385-1-1/OSHA, permits (hot work, confined space, LOTO…), safety plan requirements |
| `environmental-manager` | Hazmat surveys, waste streams, spill prevention, permits, base environmental coordination |
| `logistics-manager` | Long-lead items, GFP/CFP split, base access, laydown, property disposition |
| `om-manager` | Outage windows, tie-in/cutover, commissioning, turnover package, spares & training |
| `program-manager` | Final gate — completeness, cross-document consistency, department requirements honored. Writes your transmittal note. |

## The five phases (per project)

1. **Intake** — the Project Manager reads the AF 332, restates the full scope, classifies the work, and lists every assumption and open question. Nothing is silently gap-filled.
2. **Department Review** — all six departments analyze the scope brief **in parallel**, each producing findings, hard requirements (with standard/PWS citations), cost items with basis, schedule impacts, risks, and stated positions.
3. **Conflict Resolution** — a coordination scan finds genuine cross-department conflicts; each is argued out from the departments' actual positions and resolved **before anything goes up**. Safety and environmental compliance never trade away; cost and schedule flex. Only genuinely above-their-level decisions escalate to the Program Manager.
4. **Assembly** — the Project Manager team drafts ROM, SOW, RFP, and CBP in parallel (CBP must reconcile to the ROM exactly), then the Executive Summary on top of all four.
5. **Program Review** — the Program Manager gates every deliverable. Failures kick back with concrete issues, departments revise, and the loop repeats (up to 3 rounds). On pass, you get the package plus the Program Manager's transmittal note. If anything still fails after 3 rounds, it's delivered **with exceptions clearly flagged** — never silently.

## How to run it

Per project, in Cowork (with this folder/repo as the working directory):

```
/deliverable-package <path or Drive name of the AF 332>  — project "<project name>"
```

or just tell Claude: *"New AF 332 came in for <project> — run the deliverable package."* The skill locates the scope (local file, Google Drive, or pasted text), runs the workflow, writes the package to `deliverables/<project-slug>/`, converts to Word on request, and hands you:

- the Program Manager's transmittal note,
- pass/exceptions status,
- escalations and open questions that need **your** decision,
- the five documents.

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
deliverables/<project>/      one folder per project, five documents each
GAMEPLAN.md                  this file
```

## Design rules baked in

- **Departments resolve their own conflicts** at working level before output goes up — exactly one escalation path (to the Program Manager) for decisions above their level.
- **Every number has a basis.** ROM lines cite quantity and unit-cost sources; CBP reconciles to ROM arithmetic exactly.
- **Compliance is asymmetric.** Safety/environmental requirements are hold points; cost and schedule are the negotiable dimensions.
- **You only see finished work** — plus the short list of decisions that are genuinely yours (escalations, open questions from a vague AF 332).
- **Contract specifics live in one file** (`CONTRACT_PROFILE.md`), so the same team works on the next contract by swapping that file.
