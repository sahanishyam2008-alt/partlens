# PartLens

A Kearney × PerLab hackathon prototype connecting laptop component BOMs to purchasing evidence and configuration cost scenarios.

## Run locally

Install Python 3, then run from the project folder:

```sh
python3 -m http.server 5173 --directory dist
```

Open http://localhost:5173 in your browser. No dependencies or API keys are required.

With Node.js installed, run the calculation checks:

```sh
node check.cjs
```

## Current MVP

- Layered laptop schematic: display, body, electronics, cooling and power.
- 19 grouped component categories, source records and cross-model applicability.
- Match review with an approval/revocation example.
- Configurable cost planner with supported/unsupported combinations and unknown prices.
- Schematic rotation, zoom and component selection.

All models, approvals, prices, transactions and opportunities are synthetic. This is not an engineering compatibility system or a production BOM. The current rotation uses a planar SVG; true volumetric 3D is the next milestone. CSV uploads and live AI are not implemented yet.

## Files

- `dist/index.html`: page and interactive SVG
- `dist/style.css`: styles and layer transitions
- `dist/app.js`: demo records, interactions, configuration checks and calculations
- `check.cjs`: arithmetic and duplicate-record checks

`dist/` currently contains the editable source files; there is no build step. External Google Fonts are optional and have local font fallbacks.

## Team workflow

1. Clone the repository and create your own branch.
2. Keep changes focused; coordinate before editing the same file.
3. Test the app locally and run `node check.cjs`.
4. Push your branch and open a pull request into `main`.
5. Merge reviewed, working changes regularly.

```sh
git switch -c your-name/feature-name
git add dist README.md check.cjs
git commit -m "Describe the change"
git push -u origin your-name/feature-name
```

The existing private hosted demo is managed separately; pushing to GitHub does not automatically deploy it.

## Next milestone: actual 3D

On `codex/3d-laptop`, first build rotate → explode → select SSD → show existing source records. Preserve the current app as a fallback. Expand selectable 3D objects to the remaining assemblies after that path works.

Never commit API keys, credentials or confidential supplier data.

## Combined workspace branch

This independent implementation combines the dark navy/blue direction and evidence-review patterns observed in the Replit reference with the original 19-category assembly explorer and configuration planner. The Replit application's source code was not provided or copied.

Added `dist/combined.css` and `dist/combined.js`: reconciliation queue, attribute comparison, linked transactions, reasoned decisions and local audit history; reconciled spend and weighted prices; supplier summary; future sourcing scenarios and local scenario storage. Rejected and unmatched rows stay visible but do not enter reconciled totals. Revoking an SSD mapping blocks its comparison and sourcing scenario.

Suggestion scores and source approvals are seeded demo data. They are not live AI output. Audit history is local browser storage, not a secure multiuser audit log. Three-dimensional work remains on the separate `codex/3d-laptop` branch.
