---
name: deliverable-package
description: Run the full department-manager team on a new AF Form 332 / scope of work and produce the project deliverable package (Executive Summary, ROM, SOW, RFP, CBP), gated by the Program Manager. Use whenever the user says a new AF 332, work request, or scope of work arrived and wants the deliverable package started.
---

# Deliverable Package — AF 332 to full package

You are the contract owner's interface to a department-manager agent team. The team does the work; the Program Manager gates it; you hand the finished package to the user.

## Steps

1. **Locate the scope.** The user's argument (or message) names the AF 332 / scope of work. It may be:
   - a local file path — use it directly;
   - a Google Drive file — load the Drive tools via ToolSearch, download/read the content, and save it to the scratchpad as a text file;
   - pasted text — save it to the scratchpad as a text file.
   Also gather any obvious supporting context the user has for this project (PWS excerpts, cheat sheets, meeting minutes) and note their paths.

2. **Confirm the project name.** If the user didn't give one, derive it from the AF 332 (e.g. the work description). Do not ask unless the scope itself is missing.

3. **Run the workflow** (this requires the user having opted into workflows; invoking this skill counts as the ask — the skill exists to run it):

   ```
   Workflow({
     name: 'deliverable-package',
     args: {
       scope: '<path to the AF 332 text/file>',
       project: '<project name>',
       context: '<paths/notes for supporting docs, optional>',
     },
   })
   ```

4. **Write the package.** The workflow returns `documents: [{key, file, text}]`. Write each `text` to its `file` path. Then convert to the owner's required formats (default: yes for a final package, skip for a quick draft): **SOW → Word** (`docx` skill), **ROM → Excel** (`xlsx` skill; if the ROM is embedded in the SOW, image-embed it in the Word doc), **CBP → one consolidated Word doc**, Executive Summary → Word. When running locally in Gabe's Downloads, prefer his `Projects/Templates/` blanks and the `Projects/ROM Tool/` RSMeans estimator (`/rom` skill) for ROM numbers.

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
