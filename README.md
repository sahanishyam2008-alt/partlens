# PartLens

**Turn laptop purchasing CSVs into component-level spend analysis and supplier comparisons.**

[Live demo](https://partlens-3d-workspace.spiffy-koi-0505.chatgpt.site) · [Sample purchasing data](dist/sample-sourcing-project.csv) · [Test cases](test-data) · [Contributing](CONTRIBUTING.md)

PartLens is a browser-based procurement analytics prototype built from a Kearney × PerLab hackathon concept. It combines an illustrative 3D laptop explorer with CSV imports, transparent matching rules, human review, and sourcing scenarios. It is an independent student project, not an official Kearney or PerLab product.

![Sourcing scenario calculated from approved sample purchases](docs/images/sourcing-scenario.png)

## Try it in two minutes

1. Open the **[live demo](https://partlens-3d-workspace.spiffy-koi-0505.chatgpt.site)** and select **Upload purchases**.
2. Click **Try supplier comparison sample**. All sample records and supplier names are fictional.
3. Inspect the extracted specifications and matching explanation. Approve the first two `SSD-512-A` rows, both for the 512GB drive.
4. Open **Supplier intelligence** to compare the approved $40 and $46 historical unit prices.
5. Open **Sourcing scenario**. At 1,000 eligible future units, the conditional price gap is $6,000. The 2TB drive stays outside that comparison even though the sample gives it the same supplied part number.
6. Save the scenario, switch projects, or export the reviewed CSV.

This is a demonstration of an analytical workflow. The $6,000 figure is a scenario calculation from fictional inputs, not achieved savings.

## What it does

- Imports purchasing CSVs with common headers such as `SKU`, `MPN`, `Vendor`, `Qty`, and `Unit Cost`.
- Classifies descriptions into 19 component groups, explains the matched terms, and retains ambiguous items for review.
- Extracts capacity, DDR generation/speed, interface, wattage/watt-hours, and revision when present in the description.
- Keeps pending and rejected records visible while excluding them from approved totals and comparisons.
- Links uploaded purchases to an interactive Three.js laptop model, with orbit, zoom, explode, and component selection.
- Reports supplier spend and weighted prices for approved purchases with matching supplied part numbers and extracted specifications.
- Builds conditional future sourcing scenarios from those historical prices.
- Saves separate projects, review decisions, and scenario snapshots in local browser storage; exports results as CSV.

![Automatic categorization of a generated file using publicly listed product names](docs/images/automatic-import.png)

## Run locally

Requirements: Node.js 20 or newer, npm, Python 3, and a modern browser. WebGL is needed for the 3D viewer; tables and purchasing analysis remain available without it.

```sh
git clone https://github.com/sahanishyam2008-alt/partlens.git
cd partlens
npm ci
npm start
```

Open **http://localhost:5175**. `npm ci` copies the pinned Three.js files and license into `dist/vendor/`. There is no frontend compilation step and no API key is required.

```sh
npm test
```

The tests cover financial calculations, approval/revocation, CSV validation, classification, specification extraction, supplier grouping, and export round trips. The backtest includes **17 generated CSV fixtures with 5,051 rows across valid files**, including a 5,000-row import. Invalid fixtures are expected to be rejected. Source totals are calculated independently in the fixture manifest.

Browser checks additionally cover uploads, invalid-file recovery, pagination, project isolation, persisted scenarios, and exclusion of revoked purchases. These checks are bounded regression coverage, not a guarantee that every supplier export is supported.

## CSV format

The preferred header is:

```csv
purchase_id,part_number,description,supplier,quantity,unit_price,currency,unit
PO-001:1,SSD-512-A,512GB NVMe SSD,Sample Supplier,100,40.00,USD,each
```

Quantity and unit price are required, along with a description or part number. Common header aliases and reordered columns are accepted. A file may contain up to 5,000 rows and 2 MB.

Missing IDs become `ROW-n`; missing suppliers are labeled `Not supplied`; missing currency and unit default to USD and each. Defaults are shown in review and export. Explicit unsupported currencies, pack units, duplicate purchase IDs, malformed amounts, and ambiguous recognized columns are rejected without replacing the current project.

Dollar signs and correctly grouped thousands separators are supported. Excel workbooks, semicolon/tab-delimited files, currency conversion, and fractional purchase quantities are not supported.

## Architecture

The app is static HTML, CSS, and JavaScript. `dist/` contains the editable application source.

| File | Responsibility |
| --- | --- |
| `dist/purchases.js` | CSV validation, matching, specifications, project storage, uploaded-data views and scenarios |
| `dist/app.js` | Component catalog, explorer state and configuration demo |
| `dist/combined.js` | Synthetic evidence-review, supplier and scenario demonstrations |
| `dist/viewer3d.js` | Procedural laptop geometry, picking and camera interaction |
| `dist/viewer-bridge.js`, `dist/ui.js` | Viewer connections and interface semantics |
| `check.cjs`, `check-purchases.cjs`, `backtest.cjs` | Runnable regression checks |
| `test-data/` | Generated CSV fixtures, expected results and public-name provenance |

The only runtime dependency is **Three.js 0.180.0**. Its MIT license is copied with the deployed assets; see [third-party notices](THIRD_PARTY_NOTICES.md).

## Data and limitations

CSV contents and projects are processed and stored in the visitor's browser. They are not sent to an application backend. Browser storage is neither a shared database nor a secure multiuser audit log; clearing browser data removes saved projects. Export records you need to retain.

Matching is **rule-based, not live AI**. A category match does not establish exact identity. Supplier comparisons require approved rows with the same supplied part number, category and extracted-specification signature, but those identifiers may still be supplier SKUs rather than manufacturer IDs. Review identity, package scope, dates and commercial terms before treating prices as comparable.

The 3D model is illustrative, not manufacturer CAD or proof of compatibility. The configuration planner remains an explicitly labeled synthetic demo. There are no live ERP integrations, supplier quotes, purchasing actions, verified supplier capacity, or realized savings claims.

Public product names used in a few test fixtures come from iFixit and Framework. They are converted into generated test records, not actual vendor purchasing exports. See [test provenance](test-data/SOURCES.md).

## Project background

Made by Debanshi Dey and Shyam Sahani as a student project exploring procurement, financial analysis and product development. Developed with AI-assisted coding and testing. The focus is the path from source records to reviewable financial conclusions.
