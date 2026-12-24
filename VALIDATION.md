# Verification status
- Model validation: 25 numerical assertions passed, plus additional edge cases.
- JavaScript syntax: passed.
- DOM-stub runtime smoke test: passed all five modes (recording, sweep, reference comparison, waveform switching, DC, blind mode, freeze, cursors, export and notes). This verifies runtime paths but not rendering/layout.
- Real browser test suite: included; attempted in the workspace, but Chromium's executable was missing. Do not interpret the suite as a passed browser test.
- Physical measurement validation: not performed.

## Live deployment verification (24 December 2026)
- GitHub Pages was deployed publicly from `main` / root; the site loaded successfully.
- All five modes were exercised in a real browser. Each produced 31 observations and a finite interpolated cutoff. Default sweep differences from the theoretical cutoffs were under 0.05%.
- Doubling the RC high-pass capacitor changed the calculated cutoff from 144.69 Hz to 72.343 Hz; square-wave mode disabled sinusoidal measurement recording; freezing the CRO displayed `Frozen`.
- This was a targeted live-browser interaction check, not a complete execution of the included Playwright suite. Mobile viewport/layout checks and physical-lab validation remain outstanding.
