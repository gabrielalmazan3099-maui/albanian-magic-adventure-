---
name: deliverable-package
description: Run the department-manager team on Duke's rough-draft SOW to produce the SOW+ROM package and RFP (Program-Manager gated); later, complete the CBP from received bids. Use when Duke hands over a rough-draft SOW to develop, or returns vendor bids to finish a CBP. Never expects an AF 332 as input — that is Duke's private trigger.
---

# Deliverable Package — rough SOW → SOW+ROM+RFP; bids → CBP

You are Duke's interface to a department-manager agent team. The team does the work; the Program Manager gates it; you hand the finished package to Duke.

**The process (matches Duke's real FP lifecycle):**
- An **AF 332 is Duke's trigger, not a team input** — when one comes to him he starts a **rough-draft SOW** and hands *that* to the team.
- **Draft stage (default):** the team delivers the **SOW + ROM package first**, then the **RFP** Duke uses to solicit bids, plus a **CBP shell** (structure only, no vendor numbers).
- Duke solicits bids himself and receives them.
- **CBP stage:** Duke returns the received bids; the team completes the **CBP**.

## Steps

1. **Locate the input.** Files live in **Google Drive or Gabe's Downloads** (Cowork-visible). The user's message names either a rough-draft SOW (draft stage) or received vendor bids (CBP stage):
   - a local file path (incl. anything under Gabe's Downloads) — use it directly;
   - a Google Drive file — load the Drive tools via ToolSearch, read the content, save it to the scratchpad as a text file;
   - pasted text — save it to the scratchpad as a text file.
   Also gather obvious supporting context (the per-project `CLAUDE.md`, prior revisions, meeting minutes) and note their paths. Never treat an AF 332 as the input; if the user only has an AF 332, that's the cue to help draft the rough SOW first.

2. **Confirm the project name** and **which stage**. Draft stage if they handed a rough SOW; CBP stage if they returned bids (look for a prior `deliverables/<slug>/` package on disk). Don't ask unless genuinely ambiguous.

3. **Run the workflow** (invoking this skill is the opt-in to run it):

   ```
   // Draft stage — SOW + ROM package, then RFP, plus CBP shell:
   Workflow({
     name: 'deliverable-package',
     args: {
       scope: '<path to the ROUGH-DRAFT SOW>',
       project: '<project name>',
       context: 'Read .claude/contract/CONTRACT_PROFILE.md first. <other paths/notes>',
     },
   })

   // CBP stage — run later, once Duke returns the bids he received:
   Workflow({
     name: 'deliverable-package',
     args: {
       stage: 'cbp',
       bids: '<path to the received vendor bids>',
       project: '<same project name>',
       priorDir: 'deliverables/<slug>',   // where the stage-1 SOW/ROM live
     },
   })
   ```

4. **Write the package.** The workflow returns `documents: [{key, file, text}]`. Write each `text` to its `file` path. Then convert to the owner's required formats (default: yes for a final package, skip for a quick draft):
   - **Draft stage:** **SOW → Word** (`docx` skill), **ROM → Excel** (`xlsx` skill; if the ROM is embedded in the SOW, image-embed it in the Word doc), **RFP → Word**, **Executive Summary → Word**. The **CBP is a shell** here — keep it as the Markdown/Word skeleton; it is not completed until bids come in.
   - **CBP stage:** **CBP → one consolidated Word doc**, updated **Executive Summary → Word**.
   When running locally in Gabe's Downloads, prefer his `Projects/Templates/` blanks and the `Projects/ROM Tool/` RSMeans estimator (`/rom` skill) for ROM numbers.

5. **Deliver.** Send the user:
   - the Program Manager's transmittal note (`programManagerTransmittal`) verbatim — that is the Program Manager reporting up;
   - the package status (`PASSED_PROGRAM_REVIEW` or `DELIVERED_WITH_EXCEPTIONS`);
   - any `openEscalations` (decisions only the owner can make) and `openQuestions` from intake;
   - the files themselves via SendUserFile.

## Rules

- The owner is **Duke** (Gabriel Almazan). Report to him in short bullets — professional, direct, no fluff.

- Never edit the deliverables' substance yourself — content changes go back through the team (re-run the workflow with the correction in `context`, resuming from the prior run when possible).
- If the workflow ends `DELIVERED_WITH_EXCEPTIONS`, say so plainly and list what failed; do not present it as fully approved.
- Keep every package under `deliverables/<project-slug>/` so projects never mix.
