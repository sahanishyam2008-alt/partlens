# Contributing

Use a feature branch and a pull request. Keep changes focused and preserve source records, review decisions, and explicit financial assumptions.

```sh
npm ci
npm test
npm start
```

Test changed interactions in a browser. For CSV changes, add a fixture and expected results to `test-data/manifest.json`; the source total should be calculated independently. For financial changes, verify pending/rejected exclusions and revoked approvals.

Never commit credentials or real confidential purchasing data. Keep samples fictional and document public-name sources. Category matching must not be presented as exact engineering compatibility, and scenarios must not be presented as realized savings.

The interface must distinguish uploaded project data from synthetic demonstrations. Maintain keyboard-accessible controls, visible labels, source lineage, and usable behavior if WebGL is unavailable.
