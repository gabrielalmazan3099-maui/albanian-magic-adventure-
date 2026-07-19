export const meta = {
  name: 'deliverable-package',
  description: 'Rough-draft SOW -> department review -> SOW+ROM package, then RFP; CBP is completed in a later stage once Duke provides received bids',
  whenToUse: 'Run per project when Duke hands the team a rough-draft SOW (his AF 332 is the private trigger, never the team input). Default stage builds SOW+ROM+RFP; run again with stage:"cbp" and the received bids to finish the CBP.',
  phases: [
    { title: 'Intake', detail: 'Project Manager parses the rough-draft SOW (or the received bids, in the CBP stage)' },
    { title: 'Department Review', detail: 'Six department managers analyze the scope in parallel' },
    { title: 'Conflict Resolution', detail: 'Departments reconcile conflicts before anything goes up' },
    { title: 'Assembly', detail: 'Project Manager team drafts the stage deliverables' },
    { title: 'Program Review', detail: 'Program Manager gates the package; failed items loop back' },
  ],
}

// args: {
//   scope:      REQUIRED (draft stage). Path to the ROUGH-DRAFT SOW file (or the pasted text).
//               Files live in Google Drive or Gabe's Downloads (Cowork-visible). NEVER an AF 332 —
//               the AF 332 is Duke's private trigger to start a rough SOW; the team never sees it.
//   project:    REQUIRED. Short project name, e.g. "PA Modernization AMOS".
//   stage:      Optional. 'draft' (default) = SOW + ROM package, then RFP, plus a CBP shell awaiting bids.
//               'cbp' = complete the CBP from received bids (requires `bids` and the prior package on disk).
//   bids:       REQUIRED when stage:'cbp'. Path(s)/text of the vendor bids Duke received.
//   priorDir:   Optional (cbp stage). Where the stage-1 package lives. Default: same as outputDir.
//   outputDir:  Optional. Where to write the package. Default: deliverables/<project slug>.
//   context:    Optional. Extra paths/notes (contract profile, cheat sheets, meeting minutes).
// }

// Normalize args: tolerate the whole args object arriving as a JSON string.
let A = args
if (typeof A === 'string') {
  try { A = JSON.parse(A) } catch (e) { A = { scope: A } }
}
const STAGE = (A && A.stage) || 'draft'
if (!A || !A.project) throw new Error('Required arg: { project: "<project name>" }')
if (STAGE === 'draft' && !A.scope) throw new Error('Draft stage requires: { scope: "<path or text of the ROUGH-DRAFT SOW>" }')
if (STAGE === 'cbp' && !A.bids) throw new Error('CBP stage requires: { stage:"cbp", bids:"<path or text of received vendor bids>" }')

const slug = A.project.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const outDir = A.outputDir || `deliverables/${slug}`
const priorDir = A.priorDir || outDir
const extraContext = A.context ? `\nAdditional context provided by the user:\n${A.context}` : ''

// ---------------------------------------------------------------- schemas

const SCOPE_BRIEF = {
  type: 'object',
  required: ['projectName', 'workDescription', 'facility', 'workClassification', 'assumptions', 'openQuestions'],
  properties: {
    projectName: { type: 'string' },
    workDescription: { type: 'string', description: 'Full restatement of the requested work' },
    facility: { type: 'string', description: 'Building/site/location' },
    workClassification: { type: 'string', description: 'WT vs FP per PWS Table 7.1/7.2; work type (maintenance/repair/minor construction/IT)' },
    requesterInfo: { type: 'string' },
    constraints: { type: 'array', items: { type: 'string' } },
    assumptions: { type: 'array', items: { type: 'string' } },
    openQuestions: { type: 'array', items: { type: 'string' }, description: 'Things the rough-draft SOW leaves ambiguous' },
  },
}

const BID_BRIEF = {
  type: 'object',
  required: ['projectName', 'bidsReceived', 'tabulation', 'openQuestions'],
  properties: {
    projectName: { type: 'string' },
    bidsReceived: { type: 'integer', description: 'How many distinct vendor bids were found in the input' },
    threeBidStatus: { type: 'string', description: 'Met (>=3)? If not, which documented fallback applies: RSMeans ROM + 2 proposals, or single-source justification (PWS 7.3.6)' },
    tabulation: {
      type: 'array',
      description: 'One row per vendor bid',
      items: {
        type: 'object',
        required: ['vendor', 'total'],
        properties: {
          vendor: { type: 'string' },
          total: { type: 'string' },
          laborBasis: { type: 'string' },
          materials: { type: 'string' },
          notablesOrExclusions: { type: 'string' },
        },
      },
    },
    openQuestions: { type: 'array', items: { type: 'string' } },
  },
}

const DEPT_INPUT = {
  type: 'object',
  required: ['department', 'findings', 'requirements', 'costItems', 'scheduleImpacts', 'risks', 'positions'],
  properties: {
    department: { type: 'string' },
    findings: { type: 'array', items: { type: 'string' } },
    requirements: { type: 'array', items: { type: 'string' }, description: 'Hard requirements this department imposes (cite standard/PWS para)' },
    costItems: { type: 'array', items: { type: 'object', required: ['item', 'basis'], properties: { item: { type: 'string' }, quantity: { type: 'string' }, roughCost: { type: 'string' }, basis: { type: 'string' } } } },
    scheduleImpacts: { type: 'array', items: { type: 'string' } },
    risks: { type: 'array', items: { type: 'string' } },
    positions: { type: 'array', items: { type: 'string' }, description: 'Stances that could conflict with other departments' },
  },
}

const CONFLICTS = {
  type: 'object',
  required: ['conflicts'],
  properties: {
    conflicts: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'departments', 'description'],
        properties: {
          id: { type: 'string' },
          departments: { type: 'array', items: { type: 'string' } },
          description: { type: 'string' },
          severity: { type: 'string', enum: ['blocking', 'major', 'minor'] },
        },
      },
    },
  },
}

const RESOLUTION = {
  type: 'object',
  required: ['conflictId', 'resolved', 'resolution', 'packageChanges'],
  properties: {
    conflictId: { type: 'string' },
    resolved: { type: 'boolean' },
    resolution: { type: 'string' },
    packageChanges: { type: 'array', items: { type: 'string' } },
    escalation: { type: 'string', description: 'Only if resolved=false: what the Program Manager must decide' },
  },
}

const PM_VERDICT = {
  type: 'object',
  required: ['pass', 'deliverableVerdicts', 'summaryForOwner'],
  properties: {
    pass: { type: 'boolean' },
    deliverableVerdicts: {
      type: 'array',
      items: {
        type: 'object',
        required: ['deliverable', 'pass', 'issues'],
        properties: {
          deliverable: { type: 'string' },
          pass: { type: 'boolean' },
          issues: { type: 'array', items: { type: 'string' } },
        },
      },
    },
    summaryForOwner: { type: 'string', description: 'The Program Manager transmittal note to Duke' },
  },
}

// ---------------------------------------------------------------- deliverable sets per stage

// Draft stage: deliver the SOW+ROM package first, then the RFP, plus a CBP shell that waits for bids.
// The 00/01/02 numbering makes the Executive Summary + SOW + ROM read as the primary package.
const DRAFT_DELIVERABLES = [
  { key: 'ROM', file: '02_ROM.md', prompt: 'Draft the ROM (Rough Order of Magnitude), RSMeans-backed: itemized cost table built from the departments\' costItems (labor, materials, equipment, subcontracts, overhead/profit), quantity basis, and cost basis stated per line (RSMeans line-item code, vendor quote, historical, or engineering judgment - say which). Apply location/CCI multiplier and O&P as separate lines. Give a total range (low/expected/high). List exclusions and the assumptions register. Structure the itemized table so it converts cleanly to Excel (Duke exports ROM to Excel). Never invent a number without a stated basis. Per PWS 7.1.12, troubleshooting cost stays in the FFP and is excluded from execution cost.' },
  { key: 'SOW', file: '01_SOW.md', prompt: 'Refine the rough-draft SOW into a finished SOW per PWS 6.2.1.3 (due within 2 weeks of AF332 approval by CE, SS-25). Keep the owner\'s intent from the rough draft; do not discard his detail. Add/complete: background, objective, scope statement, functions to be performed, performance required, essential physical characteristics, detailed task breakdown, applicable standards (UFC is the gold standard - default to UFC over building codes), PWS references from the department requirements, deliverables/acceptance criteria, period of performance, GFP vs CFP split, and every department requirement embedded in the body (not an appendix). Open the document with a short "Changes from the rough draft" list so Duke can see exactly what the team added or corrected.' },
  { key: 'RFP', file: '03_RFP.md', prompt: 'Draft the RFP that Duke will use to solicit vendor bids (the 3-week solicitation window opens on SOW approval; VNF base-access screening can eat ~1 week, so job walks must be scheduled for cleared vendors). Include: instructions to offerors, submission requirements (require each bid to break out labor hours/costs, materials, ODCs, overhead, and profit so bids tabulate cleanly into the CBP later), evaluation criteria, required qualifications/certifications from the department requirements (safety/VPP site rules, quality, environmental), bonding/insurance placeholders, VNF screening and site-access requirements (invasive-species inspection and NPS Special Use Permit for summit work), schedule milestones, and the SOW incorporated by reference. State the 3-bid minimum and the documented fallbacks (RSMeans ROM + 2 proposals, or single-source justification).' },
  { key: 'CBP', file: '04_CBP_SHELL.md', prompt: 'Build the CBP (Contractor Bid Package) SHELL ONLY - the structure Duke will complete once vendor bids come back. Do NOT fabricate any vendor numbers. Include, clearly marked "STAGE 2 - COMPLETE ON RECEIPT OF BIDS": (1) the SOW incorporated by reference, (2) a vendor-proposal intake checklist (what each bid must show: labor hours/costs, materials, ODCs, overhead, profit), (3) an empty bid-tabulation table (one row per vendor), (4) a vendor-selection-justification template (with prompts for justifying a higher-priced pick), (5) the Kupono total formula: proposal total + Kupono fee, with the ROM as the price-reasonableness benchmark per FAR 15.4 / 31.201-3 (our price is not presumed reasonable - burden of proof is ours), (6) a schedule/timeline placeholder, (7) the AF66 deliverables list (O&M manuals, testing reports, warranties, standard construction deliverables). For repair FPs, include the placeholder for the troubleshooting/root-cause analysis with its cost removed from execution price (PWS 7.1.12).' },
]

const CBP_DELIVERABLES = [
  { key: 'CBP', file: '04_CBP.md', prompt: 'Complete the CBP (Contractor Bid Package) - the assembled proposal to the government - as ONE consolidated document, using the received vendor bids (tabulated in the intake brief) and the department compliance review. Sections: (1) SOW incorporated by reference, (2) bid tabulation with the REAL vendor numbers, (3) compliance matrix - for each bid, does it meet the requirements each department imposed (safety/VPP, quality, environmental, logistics, O&M)? flag any non-compliant or non-responsive bid, (4) vendor selection justification (justify the pick explicitly, especially if it is not the lowest price - price reasonableness per FAR 15.4 / 31.201-3, burden of proof on us), (5) Kupono total = selected proposal total + Kupono fee, reconciled against the ROM (explain any delta), (6) schedule/timeline, (7) AF66 deliverables list. For repair FPs embed the troubleshooting/root-cause analysis with its cost removed from execution price (PWS 7.1.12). Never invent a number the bids do not support.' },
]

// ---------------------------------------------------------------- phase 1: intake

phase('Intake')
let brief, briefText, primaryLabel

if (STAGE === 'draft') {
  log(`Project Manager opening the rough-draft SOW on "${A.project}"`)
  brief = await agent(
    `You are the Project Manager for the MBSS contract (read .claude/contract/CONTRACT_PROFILE.md first). Duke has handed the team a ROUGH-DRAFT SOW to develop into a full package. This is NOT an AF 332 - the AF 332 is Duke's private trigger and the team never sees it. Source (a file path to read, or the raw text):
---
${A.scope}
---
If that looks like a file path, Read it (and any files referenced next to it; files may be in Gabe's Downloads or synced from Google Drive). ${extraContext}
Produce the intake scope brief: restate the work completely from the rough draft, classify it (WT vs FP per Table 7.1/7.2; work type), capture the facility, list every constraint stated or implied, list assumptions you are forced to make, and list open questions the rough draft leaves ambiguous. Do not guess silently - anything not stated goes in assumptions or openQuestions.`,
    { label: 'pm:intake', phase: 'Intake', agentType: 'project-manager', schema: SCOPE_BRIEF },
  )
  if (!brief) throw new Error('Intake failed - could not read the rough-draft SOW input')
  briefText = JSON.stringify(brief, null, 2)
  primaryLabel = 'SOW + ROM package'
  log(`Scope brief complete: ${brief.projectName} (${brief.workClassification}) at ${brief.facility}`)
} else {
  log(`Project Manager tabulating received bids on "${A.project}"`)
  brief = await agent(
    `You are the Project Manager for the MBSS contract (read .claude/contract/CONTRACT_PROFILE.md first). Duke has received vendor bids and the team is now completing the CBP. The prior SOW/ROM/RFP package is on disk at ${priorDir} - Read the SOW (01_SOW.md) and ROM (02_ROM.md) there for the requirements and the price benchmark. Received bids (a path to read, or raw text):
---
${A.bids}
---
If that looks like a file path, Read it. ${extraContext}
Produce the bid-tabulation brief: how many distinct bids, whether the 3-bid minimum is met (or which fallback applies per PWS 7.3.6), one tabulation row per vendor (vendor, total, labor basis, materials, notable inclusions/exclusions), and any open questions (missing cost breakouts, non-responsive bids, scope mismatches vs the SOW). Never invent a number the bids do not show.`,
    { label: 'pm:bid-intake', phase: 'Intake', agentType: 'project-manager', schema: BID_BRIEF },
  )
  if (!brief) throw new Error('Bid intake failed - could not read the bids input')
  briefText = JSON.stringify(brief, null, 2)
  primaryLabel = 'completed CBP'
  log(`Bid brief complete: ${brief.bidsReceived} bid(s); three-bid status: ${brief.threeBidStatus || 'n/a'}`)
}

// ---------------------------------------------------------------- phase 2: department review

const DEPARTMENTS = [
  { key: 'quality', agentType: 'quality-manager', title: 'Quality Manager' },
  { key: 'safety', agentType: 'safety-manager', title: 'Safety Manager' },
  { key: 'environmental', agentType: 'environmental-manager', title: 'Environmental Manager' },
  { key: 'logistics', agentType: 'logistics-manager', title: 'Logistics Manager' },
  { key: 'om', agentType: 'om-manager', title: 'O&M Manager' },
  { key: 'project', agentType: 'project-manager', title: 'Project Manager (cost/schedule)' },
]

const reviewTask = STAGE === 'draft'
  ? `Produce your department's full input for the SOW + ROM package (and the requirements the RFP must carry). Be exhaustive from your department's lens only. Cite the standard or PWS paragraph for every requirement you impose.`
  : `Review the RECEIVED VENDOR BIDS (in the brief) against the requirements your department imposed in the SOW at ${priorDir}. For each bid, state whether it is compliant/responsive from your lens; put non-compliance and missing evidence in "findings" and "risks", and put the pass/fail requirements in "requirements". This feeds the CBP compliance matrix and selection justification.`

// Each department is a manager with a team: an analyst produces the raw take,
// the department manager hardens it before it leaves the department.
const deptInputs = (await parallel(DEPARTMENTS.map(d => () =>
  agent(
    `You are an analyst on the ${d.title}'s team ("${brief.projectName}"). Brief:\n${briefText}${extraContext}\n${reviewTask}`,
    { label: `${d.key}:analyst`, phase: 'Department Review', agentType: d.agentType, schema: DEPT_INPUT },
  ).then(draft => draft && agent(
    `You are the ${d.title}. Your analyst produced this ("${brief.projectName}"):\n${JSON.stringify(draft, null, 2)}\nBrief:\n${briefText}\nReview it as the accountable manager: strike anything unsupportable, add anything missed, tighten citations, and make "positions" honest about where you push back on other departments. Return the corrected department input.`,
    { label: `${d.key}:manager`, phase: 'Department Review', agentType: d.agentType, schema: DEPT_INPUT },
  )),
))).filter(Boolean)

log(`${deptInputs.length}/${DEPARTMENTS.length} departments reported in`)
if (deptInputs.length < DEPARTMENTS.length) log('WARNING: a department failed to report; the package will note the gap')

// ---------------------------------------------------------------- phase 3: conflict resolution
// Barrier is intentional: conflicts are cross-department by definition.

phase('Conflict Resolution')
const allInputs = JSON.stringify(deptInputs, null, 2)

const conflictScan = await agent(
  `You are the deputy Program Manager chairing a coordination meeting for "${brief.projectName}". All department inputs:\n${allInputs}\nIdentify every genuine cross-department conflict: contradictory requirements, incompatible schedule/cost positions, double-counted or missing cost ownership, and scope/bid interpretations that differ between departments. Ignore consistent overlaps. Give each conflict a short id.`,
  { label: 'conflict-scan', phase: 'Conflict Resolution', schema: CONFLICTS },
)

let resolutions = []
let escalations = []
if (conflictScan && conflictScan.conflicts.length > 0) {
  log(`${conflictScan.conflicts.length} cross-department conflict(s) found - resolving before anything goes up`)
  resolutions = (await parallel(conflictScan.conflicts.map(c => () =>
    agent(
      `You are mediating a working-level resolution between departments: ${c.departments.join(', ')} on "${brief.projectName}".
Conflict [${c.id}] (${c.severity || 'unrated'}): ${c.description}
All department input:\n${allInputs}
Argue it out from each department's actual positions and reach the resolution they would sign - safety and environmental compliance are never traded away; cost and schedule flex. If they genuinely cannot agree without a decision above their level, set resolved=false and state the exact decision the Program Manager (Joe Morris's role) must make.`,
      { label: `resolve:${c.id}`, phase: 'Conflict Resolution', schema: RESOLUTION },
    ),
  ))).filter(Boolean)
  escalations = resolutions.filter(r => !r.resolved)
  log(`${resolutions.filter(r => r.resolved).length} resolved at department level, ${escalations.length} escalated to Program Manager`)
} else {
  log('No cross-department conflicts found')
}

const resolutionText = resolutions.length ? `\nDepartment-agreed conflict resolutions (binding on the package):\n${JSON.stringify(resolutions, null, 2)}` : ''

// ---------------------------------------------------------------- phase 4: assembly

phase('Assembly')
const packageContext = `Brief:\n${briefText}\nAll department inputs:\n${allInputs}${resolutionText}${extraContext}`
const DELIVERABLES = STAGE === 'draft' ? DRAFT_DELIVERABLES : CBP_DELIVERABLES

const drafted = (await parallel(DELIVERABLES.map(dv => () =>
  agent(
    `You are on the Project Manager's assembly team for "${brief.projectName}".\n${packageContext}\n${dv.prompt}\nWrite the complete document as clean Markdown (converted to Word/Excel later). Start with a title, a project identification block (project name, facility, FP# placeholder "FP#: ___", date placeholder "DATE: ___"), and a revision line "Rev 0 - Draft for Program Manager review". Return ONLY the document text.`,
    { label: `draft:${dv.key}`, phase: 'Assembly' },
  ).then(text => ({ ...dv, text })),
))).filter(d => d && d.text)

// Executive Summary fronts the package (both stages) - needs the core docs first, so the barrier above is required.
const execFile = STAGE === 'draft' ? '00_Executive_Summary.md' : '00_CBP_Executive_Summary.md'
const execScope = STAGE === 'draft'
  ? 'what was requested, what the SOW+ROM package proposes, ROM total range, key schedule facts, top risks, department concurrence status, what the RFP will solicit, and that the CBP completes once bids are received'
  : 'the recommended vendor and why, the bid tabulation summary, the Kupono total vs the ROM benchmark, compliance status of the bids, schedule, and any decisions required'
const execSummary = await agent(
  `You are the Project Manager writing the Executive Summary that fronts the ${primaryLabel} for "${brief.projectName}". The deliverables:\n${drafted.map(d => `=== ${d.key} ===\n${d.text}`).join('\n\n')}\n${escalations.length ? `Unresolved escalations awaiting Program Manager decision:\n${JSON.stringify(escalations, null, 2)}` : ''}\nWrite a 1-2 page Executive Summary (government-facing tone, feeds the WRRB and the Thursday LIR): ${execScope}. Return ONLY the document text as Markdown.`,
  { label: 'draft:ExecSummary', phase: 'Assembly' },
)
if (execSummary) drafted.unshift({ key: 'ExecSummary', file: execFile, text: execSummary })

log(`Assembly complete: ${drafted.length} deliverable(s) drafted for the ${primaryLabel}`)

// ---------------------------------------------------------------- phase 5: program manager review loop

phase('Program Review')
let verdict = null
let docs = drafted
const MAX_REVIEW_ROUNDS = 3

const gateCriteria = STAGE === 'draft'
  ? '(1) each deliverable internally complete per its type, (2) SOW consistent with every department requirement and every conflict resolution, (3) ROM numbers have a stated basis and reconcile to the Executive Summary, (4) the RFP will solicit bids that tabulate cleanly into the CBP shell, (5) the CBP is a SHELL only with no fabricated vendor numbers, (6) no silent assumptions.'
  : '(1) the CBP is complete and consolidated, (2) the bid tabulation matches the received bids with no invented numbers, (3) the compliance matrix reflects every department review, (4) the selection justification defends the pick (esp. if not lowest price) with FAR-based price reasonableness, (5) the Kupono total reconciles to the ROM benchmark with any delta explained.'

for (let round = 1; round <= MAX_REVIEW_ROUNDS; round++) {
  verdict = await agent(
    `You are the Program Manager (Joe Morris's role - final review before anything pushes up to Duke and the government). Round ${round} review of the ${primaryLabel} for "${brief.projectName}".
${packageContext}
The package:\n${docs.map(d => `=== ${d.key} ===\n${d.text}`).join('\n\n')}
Gate each deliverable: ${gateCriteria} Fail a deliverable for any violation and list concrete, fixable issues. Write summaryForOwner as your transmittal note to Duke: concur / concur-with-comments, package highlights, and any decisions you need from him${escalations.length ? ' - including the escalated conflicts' : ''}.`,
    { label: `pm-review:r${round}`, phase: 'Program Review', agentType: 'program-manager', schema: PM_VERDICT },
  )

  if (!verdict) { log('Program Manager review failed to return - stopping'); break }
  const failed = verdict.deliverableVerdicts.filter(v => !v.pass)
  if (verdict.pass && failed.length === 0) { log(`Package PASSED Program Manager review on round ${round}`); break }
  if (round === MAX_REVIEW_ROUNDS) { log(`Round ${round}: still ${failed.length} failing deliverable(s) - delivering with Program Manager exceptions noted`); break }

  log(`Round ${round}: ${failed.length} deliverable(s) kicked back - departments revising`)
  const revised = (await parallel(failed.map(f => () => {
    const current = docs.find(d => d.key === f.deliverable || d.key === f.deliverable.replace(/\s+/g, ''))
    if (!current) return Promise.resolve(null)
    return agent(
      `You are on the Project Manager's assembly team. The Program Manager rejected the ${current.key} for "${brief.projectName}" with these issues:\n${f.issues.map(i => `- ${i}`).join('\n')}\n${packageContext}\nCurrent document:\n${current.text}\nFix every issue without breaking consistency with the rest of the package. Return ONLY the full corrected document text.`,
      { label: `revise:${current.key}:r${round}`, phase: 'Program Review' },
    ).then(text => text && { ...current, text })
  }))).filter(Boolean)
  docs = docs.map(d => revised.find(r => r.key === d.key) || d)
}

return {
  project: brief.projectName,
  stage: STAGE,
  outputDir: outDir,
  primaryDeliverable: primaryLabel,
  status: verdict && verdict.pass ? 'PASSED_PROGRAM_REVIEW' : 'DELIVERED_WITH_EXCEPTIONS',
  programManagerTransmittal: verdict ? verdict.summaryForOwner : 'Program Manager review did not complete.',
  nextStep: STAGE === 'draft'
    ? 'Deliver SOW+ROM to Duke and send the RFP to solicit bids. When Duke returns received bids, run stage:"cbp" to complete the CBP.'
    : 'CBP is complete - route to WRRB / CO per the FP lifecycle.',
  openEscalations: escalations,
  openQuestions: brief.openQuestions || [],
  documents: docs.map(d => ({ key: d.key, file: `${outDir}/${d.file}`, text: d.text })),
}
