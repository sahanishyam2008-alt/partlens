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

## Actual 3D viewer

`dist/viewer3d.js` creates a procedural Three.js mesh model with separate assemblies, depth, rear lid, underside, keyboard keys, board parts, cooling fans and heat pipes. OrbitControls provides true camera rotation, zoom and pan. An explode slider separates assemblies. Mesh raycasting selects the existing canonical component category and opens its financial details.

The model is independently authored to follow the visible Replit reference's detailed laptop direction; the Replit source/assets were not supplied or reused. Geometry is illustrative, not manufacturer CAD or proof of exact part fit. WebGL and hardware acceleration are required. The component catalog and cost UI remain usable if WebGL is unavailable.

Three.js 0.180.0 and official OrbitControls are vendored under `dist/vendor/` with the MIT license. No CDN or API key is needed for the viewer. `codex/combined-3d` is separate from the prior combined draft.

### Run the 3D branch

Install Node.js and Python 3. Run `npm install` once; its prepare step copies the pinned Three.js package into the static viewer assets, including the license. Then run `npm start` and open http://localhost:5175. Run `npm test` for the financial/reconciliation checks. Generated vendor files and node_modules are not committed to GitHub. The deployed preview includes the prepared vendor files.
