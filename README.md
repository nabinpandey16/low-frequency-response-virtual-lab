# Low-frequency Response Virtual Lab

**Nabin Pandey — B.Sc. Physics, Tri-Chandra Multiple Campus, Tribhuvan University, Nepal**

I am building a series of accessible physics virtual laboratories so students can investigate the underlying physics before and after their practical sessions, even when they cannot access laboratory instruments. This project starts with Experiment No. 1 in our fourth-year B.Sc. practical manual, then extends it into a broader frequency-response workbench.

## Run the lab

Open `index.html` in a modern browser. The app uses vanilla HTML, CSS and JavaScript; no external dependencies or internet connection are needed. GitHub Pages can serve the same files directly from the root of the main branch.

## Experiments and controls

| Mode | Purpose |
| --- | --- |
| RC high-pass | Manual topology: series R and C feeding load RL; lower cutoff and loaded passband. |
| RC low-pass | Loaded shunt capacitor; upper cutoff and phase lag. |
| Cascaded RC | Two high-pass stages, with or without an ideal buffer; stage loading and multiple poles. |
| BJT common emitter | Input/output coupling, bias resistance and emitter bypass in a hybrid-π AC model. |
| AC-coupled inverting op-amp | Adjustable active high-pass gain and inversion using an ideal op-amp. |

- Adjust components with numeric inputs or logarithmic sliders. Select sine, square or triangle; control frequency, peak voltage and CRO scale, trigger, channels, freeze and time cursors.
- View magnitude and phase plots and set frequency by clicking the chart. Save a reference curve to compare component changes.
- Guided procedure or free exploration; hide theory for inquiry-based measurements. Model-centered automatic sweep is disabled when theory is hidden.
- Record sinusoidal peak-voltage observations and calculate gain. Optional 1 mV output rounding demonstrates measurement resolution, not real noise. Non-sine measurement is disabled; DC has undefined phase and zero output has no finite dB.
- Estimate cutoff by log-frequency interpolation relative to the mean of five recorded passband points (spread ≤ 0.5 dB). Require at least seven positive-frequency, finite-dB points and a bracket. The result is not a statistically fitted uncertainty estimate. Export readings and discussion notes.
- A change in circuit values, source amplitude or rounding clears observations to prevent combining incompatible runs. Export before changing settings.

## Physics model

All calculations use SI internally. The controls display resistance in ohms, capacitance in microfarads, BJT current in milliamps and amplitude in peak volts. Gain magnitude is |Vo/Vi|; dB = 20 log10(|Vo/Vi|). Cutoff is 3.0103 dB below the relevant passband, not necessarily at -3 dB absolute.

- RC high-pass: H = RL/(R + RL + 1/(jωC)); fL = 1/[2π(R+RL)C]; passband RL/(R+RL).
- Loaded RC low-pass: Z = RL || 1/(jωC); H = Z/(R+Z); fH = 1/[2π(R||RL)C].
- Cascade: two-node complex admittance equations. Buffered mode multiplies independent first-order transfer functions.
- Common-emitter: four-node complex nodal solve, with gm = IC/25.85 mV and rπ = β/gm; base bias equivalent RB, CE optional, ideal AC-grounded supply, r_o neglected. Quiescent IC is stipulated, not a DC bias solve.
- Inverting op-amp: H = -Rf/(Rs+Ri+1/(jωC)); ideal op-amp with virtual ground.
- The BJT/cascade cutoff solver searches the model's rising response for |H| = passband/√2. Square/triangle traces are Fourier approximations with the first 15 odd harmonics, each propagated through H independently; no transient startup is modeled.

These are **linear steady-state educational models**, not SPICE or measured data. Large signals and BJT vπ > 10 mV are flagged. Device parasitics, thermal effects, saturation, slew rate, finite GBW, resistor/capacitor tolerances, and real instrument calibration are not modeled. The high-frequency plateau is an ideal model asymptote; especially for active circuitry, physical response will eventually roll off. The DC trace is the specified constant input, whereas positive-frequency sine uses peak amplitude.

## Validation

Run `node test-model.js` (Node.js 18+). The numerical tests check analytical cutoffs, passband and DC limits, phase, scaling, buffered cascade, the BJT bypass effect and recovery from synthetic sweeps. Default theoretical cutoff values are approximately 144.686 Hz (HP), 1750.704 Hz (LP), 425.276 Hz (unbuffered cascade), 569.454 Hz (BJT), and 158.363 Hz (op-amp). These are calculated, not observed in a physical lab.

`test-browser.js` is an optional Playwright end-to-end suite; install Playwright and its Chromium browser, or set CHROMIUM to an executable. Browser tests require a real browser. Run `node test-ui-runtime.js` for a dependency-free DOM-stub runtime smoke test. See VALIDATION.md for actual test status.

## Research and design sources

- Fourth-year B.Sc. Physics practical manual provided by the student, Experiment 1, pp. 3–6 (RC high-pass topology and observation format).
- Analog Devices, [Basic Linear Design, Chapter 8: Analog Filters](https://www.analog.com/media/en/training-seminars/design-handbooks/basic-linear-design/chapter8.pdf) — filter transfer functions and cutoff.
- James M. Fiore, [Frequency Limits: Theory Overview](https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Laboratory_Manual_-_Semiconductor_Devices_-_Theory_and_Application_(Fiore)/23%3A_Frequency_Limits/23.1%3A_Theory_Overview) — coupling and bypass capacitor response.
- PhysPort, [How can I use simulations and demonstrations more effectively?](https://www.physport.org/fti/recommendations/Entry.cfm?ID=147996) — predict, observe and explain, incorporated into each experiment.

## Acknowledgement

This is my independent educational project, developed with assistance from OpenAI ChatGPT for research, software implementation, documentation and numerical validation. The simulation is intended to support conceptual understanding and laboratory practice, not replace actual experiments or institutional instruction. No endorsement from my campus or university is implied. Physical lab validation and student evaluation remain future work.
