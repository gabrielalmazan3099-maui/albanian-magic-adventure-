export const meta = {
  name: 'deliverable-package',
  description: 'AF Form 332 intake -> department-manager review -> ROM, SOW, RFP, CBP, Executive Summary package gated by the Program Manager',
  whenToUse: 'Run per project when a new AF 332 / scope of work arrives and a full deliverable package is needed.',
  phases: [
    { title: 'Intake', detail: 'Project Manager parses the AF 332 and scope of work' },
    { title: 'Department Review', detail: 'Six department managers analyze the scope in parallel' },
    { title: 'Conflict Resolution', detail: 'Departments reconcile conflicts before anything goes up' },
    { title: 'Assembly', detail: 'Project Manager team drafts the five deliverables' },
    { title: 'Program Review', detail: 'Program Manager gates the package; failed items loop back' },
  ],
}

// args: {
//   scope:      REQUIRED. Path to the AF 332 / scope-of-work file (or the pasted text itself).
//   project:    REQUIRED. Short project name, e.g. "MSSC GenSet Replacement".
//   outputDir:  Optional. Where to write the package. Default: deliverables/<project slug>.
//   context:    Optional. Extra paths/notes (PWS excerpts, cheat sheets, meeting minutes).
// }

// Normalize args: tolerate the whole args object arriving as a JSON string.
let A = args
if (typeof A === 'string') {
  try { A = JSON.parse(A) } catch (e) { A = { scope: A } }
}
if (!A || !A.scope || !A.project) {
  throw new Error('Required args: { scope: "<path or text of AF 332>", project: "<project name>" }')
}

const slug = A.project.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const outDir = A.outputDir || `deliverables/${slug}`
const extraContext = A.context ? `\nAdditional context provided by the user:\n${A.context}` : ''

// ---------------------------------------------------------------- schemas

const SCOPE_BRIEF = {
  type: 'object',
  required: ['projectName', 'workDescription', 'facility', 'workClassification', 'assumptions', 'openQuestions'],
  properties: {
    projectName: { type: 'string' },
    workDescription: { type: 'string', description: 'Full restatement of the requested work' },
    facility: { type: 'string', description: 'Building/site/location from the AF 332' },
    workClassification: { type: 'string', description: 'e.g. maintenance, repair, minor construction, service call' },
    requesterInfo: { type: 'string' },
    constraints: { type: 'array', items: { type: 'string' } },
    assumptions: { type: 'array', items: { type: 'string' } },
    openQuestions: { type: 'array', items: { type: 'string' }, description: 'Things the AF 332 leaves ambiguous' },
  },
}

const DEPT_INPUT = {
  type: 'object',
  required: ['department', 'findings', 'requirements', 'costItems', 'scheduleImpacts', 'risks', 'positions'],
  properties: {
    department: { type: 'string' },
    findings: { type: 'array', items: { type: 'string' }, description: 'What this department sees in the scope' },
    requirements: { type: 'array', items: { type: 'string' }, description: 'Hard requirements this department imposes on the package (cite standard/PWS para where known)' },
    costItems: { type: 'array', items: { type: 'object', required: ['item', 'basis'], properties: { item: { type: 'string' }, quantity: { type: 'string' }, roughCost: { type: 'string' }, basis: { type: 'string' } } } },
    scheduleImpacts: { type: 'array', items: { type: 'string' } },
    risks: { type: 'array', items: { type: 'string' } },
    positions: { type: 'array', items: { type: 'string' }, description: 'Stances that could conflict with other departments (e.g. "no hot work during operating hours")' },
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
    resolution: { type: 'string', description: 'The agreed position, written as contract-ready language' },
    packageChanges: { type: 'array', items: { type: 'string' }, description: 'Concrete edits each deliverable must reflect' },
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
    summaryForOwner: { type: 'string', description: 'The Program Manager transmittal note to the contract owner' },
  },
}

// ---------------------------------------------------------------- phase 1: intake

phase('Intake')
log(`Project Manager opening the file on "${A.project}"`)

const brief = await agent(
  `You are the Project Manager for an Air Force base operations support contract (BOS/civil-engineering style PWS).
A new work request has arrived. Source (a file path to read, or the raw text itself):
---
${A.scope}
---
If that looks like a file path, Read it (and any files referenced next to it). ${extraContext}
Produce the intake scope brief: restate the work completely, classify it, capture the facility, list every constraint stated or implied, list assumptions you are forced to make, and list open questions the AF 332 leaves ambiguous. Do not guess silently — anything not stated goes in assumptions or openQuestions.`,
  { label: 'pm:intake', phase: 'Intake', agentType: 'project-manager', schema: SCOPE_BRIEF },
)

if (!brief) throw new Error('Intake failed - could not read the AF 332 / scope input')
log(`Scope brief complete: ${brief.projectName} (${brief.workClassification}) at ${brief.facility}`)

// ---------------------------------------------------------------- phase 2: department review

const DEPARTMENTS = [
  { key: 'quality', agentType: 'quality-manager', title: 'Quality Manager' },
  { key: 'safety', agentType: 'safety-manager', title: 'Safety Manager' },
  { key: 'environmental', agentType: 'environmental-manager', title: 'Environmental Manager' },
  { key: 'logistics', agentType: 'logistics-manager', title: 'Logistics Manager' },
  { key: 'om', agentType: 'om-manager', title: 'O&M Manager' },
  { key: 'project', agentType: 'project-manager', title: 'Project Manager (cost/schedule)' },
]

const briefText = JSON.stringify(brief, null, 2)

// Each department is a manager with a team: an analyst produces the raw take,
// the department manager then hardens it before it leaves the department.
const deptInputs = (await parallel(DEPARTMENTS.map(d => () =>
  agent(
    `You are an analyst on the ${d.title}'s team. Scope brief for project "${brief.projectName}":\n${briefText}${extraContext}\nProduce your department's full input for the deliverable package (ROM, SOW, RFP, CBP, Executive Summary). Be exhaustive from your department's lens only. Cite the standard or PWS paragraph for every requirement you impose where you can.`,
    { label: `${d.key}:analyst`, phase: 'Department Review', agentType: d.agentType, schema: DEPT_INPUT },
  ).then(draft => draft && agent(
    `You are the ${d.title}. Your analyst produced this department input for project "${brief.projectName}":\n${JSON.stringify(draft, null, 2)}\nScope brief:\n${briefText}\nReview it as the accountable manager: strike anything unsupportable, add anything missed, tighten requirement citations, and make the "positions" list honest about where you will push back on other departments. Return the corrected department input.`,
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
  `You are the deputy Program Manager chairing a coordination meeting. Here are all department inputs for project "${brief.projectName}":\n${allInputs}\nIdentify every genuine cross-department conflict: contradictory requirements, incompatible schedule/cost positions, double-counted or missing cost ownership, and scope interpretations that differ between departments. Ignore mere overlaps that are consistent. Give each conflict a short id.`,
  { label: 'conflict-scan', phase: 'Conflict Resolution', schema: CONFLICTS },
)

let resolutions = []
let escalations = []
if (conflictScan && conflictScan.conflicts.length > 0) {
  log(`${conflictScan.conflicts.length} cross-department conflict(s) found - resolving before anything goes up`)
  resolutions = (await parallel(conflictScan.conflicts.map(c => () =>
    agent(
      `You are mediating a working-level resolution between departments: ${c.departments.join(', ')} on project "${brief.projectName}".
Conflict [${c.id}] (${c.severity || 'unrated'}): ${c.description}
Each department's full input:\n${allInputs}
Argue it out from each involved department's actual stated positions and reach the resolution the departments themselves would sign - safety and environmental compliance requirements are never traded away; cost and schedule flex instead. If the departments genuinely cannot agree without a decision above their level, set resolved=false and state the exact decision the Program Manager must make.`,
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
const packageContext = `Scope brief:\n${briefText}\nAll department inputs:\n${allInputs}${resolutionText}${extraContext}`

const CORE_DELIVERABLES = [
  { key: 'ROM', file: '01_ROM.md', prompt: 'Draft the ROM (Rough Order of Magnitude cost estimate), RSMeans-style: itemized cost table built from the departments\' costItems (labor, materials, equipment, subcontracts, overhead/markup lines), quantity basis, cost basis stated per line (RSMeans reference, vendor quote, historical, judgment - say which), contingency with justification, total range (low/expected/high), exclusions, and the assumptions register. Structure the itemized table so it converts cleanly to Excel. Never invent a number without stating its basis. Per PWS 7.1.12, troubleshooting cost stays in the FFP and is excluded from execution cost.' },
  { key: 'SOW', file: '02_SOW.md', prompt: 'Draft the SOW (Statement of Work) per PWS 6.2.1.3 (due within 2 weeks of AF332 approval, SS-25): background, scope statement, functions to be performed, performance required, essential physical characteristics, detailed task breakdown, applicable standards (UFC is the gold standard - default to UFC over building codes) and PWS references from the department requirements, deliverables/acceptance criteria, period of performance, government-furnished vs contractor-furnished items, and every department requirement embedded in the body (not an appendix).' },
  { key: 'RFP', file: '03_RFP.md', prompt: 'Draft the RFP (Request for Proposal) to solicit vendor/subcontractor bids (3-week solicitation window opens on SOW approval; VNF base-access screening can eat ~1 week - schedule job walks accordingly): instructions to offerors, submission requirements, evaluation criteria, required qualifications/certifications from the department requirements (safety/VPP site rules, quality, environmental), bonding/insurance placeholders, VNF screening and site-access requirements (invasive-species inspection and NPS Special Use Permit for summit work), schedule milestones, and the SOW-by-reference section. Note the 3-bid minimum and the documented fallbacks (RSMeans ROM + 2 proposals, or single-source justification).' },
  { key: 'CBP', file: '04_CBP.md', prompt: 'Draft the CBP (Contractor Bid Package) - the assembled proposal to the government, as one consolidated document with these sections: (1) original SOW (summarize and incorporate by reference), (2) vendor proposals received (use placeholders "[VENDOR PROPOSAL - INSERT]" with a checklist of what each must show: labor hours/costs, materials, other cost elements, overhead, profit per subcontractor), (3) vendor selection justification template, (4) Kupono total = proposal total + Kupono fee, reconciled to the ROM, (5) schedule/timeline, (6) AF66 deliverables list (O&M manuals, testing reports, warranties, standard construction deliverables). State price reasonableness basis per FAR 15.4/31.201-3 - the contractor price is not presumed reasonable. For repair FPs embed the troubleshooting/root-cause analysis with its cost removed from execution price (PWS 7.1.12).' },
]

const drafted = (await parallel(CORE_DELIVERABLES.map(dv => () =>
  agent(
    `You are on the Project Manager's assembly team for project "${brief.projectName}".\n${packageContext}\n${dv.prompt}\nWrite the complete document as clean Markdown (it will be converted to Word later). Start with a title, project identification block (project name, facility, AF 332 reference, date placeholder "DATE: ___"), and a revision line "Rev 0 - Draft for Program Manager review". Return ONLY the document text.`,
    { label: `draft:${dv.key}`, phase: 'Assembly' },
  ).then(text => ({ ...dv, text })),
))).filter(d => d && d.text)

// Executive summary needs the four core documents - the barrier above is required.
const execSummary = await agent(
  `You are the Project Manager writing the Executive Summary that fronts the deliverable package for "${brief.projectName}". The four core deliverables:\n${drafted.map(d => `=== ${d.key} ===\n${d.text}`).join('\n\n')}\n${escalations.length ? `Unresolved escalations awaiting Program Manager decision:\n${JSON.stringify(escalations, null, 2)}` : ''}\nWrite a 1-2 page Executive Summary: what was requested, what the package proposes, ROM total range, key schedule facts, top risks, department concurrence status, and open decisions. Plain language for a contract owner who will skim it. Return ONLY the document text as Markdown.`,
  { label: 'draft:ExecSummary', phase: 'Assembly' },
)
if (execSummary) drafted.push({ key: 'ExecSummary', file: '00_Executive_Summary.md', text: execSummary })

log(`Assembly complete: ${drafted.length}/5 deliverables drafted`)

// ---------------------------------------------------------------- phase 5: program manager review loop

phase('Program Review')
let verdict = null
let docs = drafted
const MAX_REVIEW_ROUNDS = 3

for (let round = 1; round <= MAX_REVIEW_ROUNDS; round++) {
  verdict = await agent(
    `You are the Program Manager. Round ${round} review of the deliverable package for "${brief.projectName}". Nothing reaches the contract owner until every deliverable passes you.
${packageContext}
The package:\n${docs.map(d => `=== ${d.key} ===\n${d.text}`).join('\n\n')}
Gate each deliverable: (1) internally complete per its type, (2) consistent with every department requirement and every conflict resolution, (3) numbers reconcile across ROM/CBP/Executive Summary, (4) no silent assumptions - everything traceable to the scope brief or flagged. Fail a deliverable for any violation and list concrete, fixable issues. Write summaryForOwner as your transmittal note to the contract owner (Gabe): concur/concur-with-comments, package highlights, and any decisions you need from him${escalations.length ? ' - including the escalated conflicts' : ''}.`,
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
  outputDir: outDir,
  status: verdict && verdict.pass ? 'PASSED_PROGRAM_REVIEW' : 'DELIVERED_WITH_EXCEPTIONS',
  programManagerTransmittal: verdict ? verdict.summaryForOwner : 'Program Manager review did not complete.',
  openEscalations: escalations,
  openQuestions: brief.openQuestions,
  documents: docs.map(d => ({ key: d.key, file: `${outDir}/${d.file}`, text: d.text })),
}
