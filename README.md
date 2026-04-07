# Headband reads motor intent. Acoustrode carries signal past the lesion. Fabric suit fires the disconnected muscles. Non-invasive, end to end.

**🌐 [Live Site → timelordraps.github.io/race-to-walk-again](https://timelordraps.github.io/race-to-walk-again/)**

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/TimeLordRaps/race-to-walk-again/main/docs/assets/system-diagram-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/TimeLordRaps/race-to-walk-again/main/docs/assets/system-diagram-light.png">
    <img src="https://raw.githubusercontent.com/TimeLordRaps/race-to-walk-again/main/docs/assets/system-diagram-dark.png" alt="System diagram: Think → Bridge → Activate → Move" width="780">
  </picture>
</p>

---

## What This Is

An open-source spinal cord injury recovery system. Three devices. No surgery required. Total bill of materials under $6,100.

This is not a research proposal. The components exist. The physics is published. The only thing that didn't exist was someone putting them together and refusing to patent it.

**No chips in the head.** No implants, no electrodes drilled into cortex, no surgical risk, no infection window, no device that stops working when the company folds. Everything here is external, wearable, and removable. If the approach requires opening your skull, it's not this approach.

---

## The Three Devices

### 1. The Arc — Magnetoacoustic Headband
[Full paper](papers/magnetoacoustic_headband.html)

A wearable headband that reads motor intent from the brain and delivers focused ultrasound to the spinal cord below the injury.

- 32-channel optically pumped magnetometer (OPM) array — reads brain signals at room temperature, no surgery
- 64-element focused ultrasound (FUS) phased array — delivers neuromodulation to spinal targets through skin and bone
- Closed-loop: think "move hand" → Arc detects intent → FUS facilitates the signal past the lesion
- Decodes 5 motor primitives: stand, walk-initiate, weight transfer, pressure relief, bladder voiding
- **BOM: $180–315** · Retail at 5× markup: **$900–1,575**

For context, the epidural stimulation systems that do similar work cost $80,000–120,000 per patient including surgery.

### 2. The Suit — Full-Body Haptic Exosuit
[Full paper](papers/haptic_exosuit.html)

A wearable garment that keeps muscles alive and fires them on command when the Arc says go.

- 256 electrodes across the full body
- High-frequency interference (HFI) stimulation: two carrier frequencies (e.g. 4kHz + 4.1kHz) create a 100Hz beat frequency deep in tissue
- No surface pain — carriers pass through skin harmlessly, activation happens at depth
- Prevents the muscle atrophy and neuromuscular junction degradation that makes recovery harder every year
- Theoretical: when paired with the Arc's FUS, the acoustoelectric effect may enable fascicle-selective activation at finer resolution than surface stimulation alone (see [Song et al., 2017](https://doi.org/10.1016/j.brs.2017.04.124); [Webb et al., 2023](https://doi.org/10.1038/s41467-023-36680-6)) — not yet validated in vivo for this application
- **BOM: $1,200–3,500**

### 3. The Bridge — External Acoustrode Array

For patients with chronic SCI: an external spinal array that creates a focal stimulation point at the lesion — no surgery, no implants.

- 5–8 dual-mode elements (acoustic + electric) in a form-fit posterior housing
- Beat frequency interference creates ~1–3 mm focal node at programmable depth through intact tissue
- Phase steering targets the lesion margins where surviving axons respond to stimulation
- Parametric CAD: housing is 3D-printed from patient’s MRI/surface scan ($5–15 materials)
- Works with Arc (intent → bypass → activation loop) and Suit (fires muscles below lesion)
- **BOM: $200–600**

### Total System Cost

| Component | Cost |
|-----------|------|
| Arc headband | $900–1,575 |
| Haptic exosuit | $1,200–3,500 |
| Acoustrode bridge | $200–600 |
| **Total** | **$2,300–5,675** |

Lifetime cost of SCI care in the US: **$2.7M–$9M per patient.**

---

## How It Works Together

The headband reads what you want to move. The bridge carries that signal past the break. The suit fires the muscles your brain can't reach. Every use is simultaneously therapy — neuroplasticity is driven by repetition of the intent-signal-movement loop.

---

## What Else Is Here

### Protocol Optimizer
[Open optimizer](protocol_optimizer/renderer.html) · [Source](protocol_optimizer/optimizer.js)

An optimizer that maps every combination of stimulation method × therapy × neuroplasticity approach × hardware tier and scores them for ambulatory function recovery. 256 combinations. Feasibility-checked. Evidence-rated.

### Protocol Database
[Browse protocols](index.html)

Systematic, searchable database of SCI rehabilitation protocols organized by stimulation, therapy, neuroplasticity mechanism, and hardware accessibility. Evidence levels from RCTs to animal models. No paywalls.

### Papers
- [The Arc: Magnetoacoustic Headband](papers/magnetoacoustic_headband.html)
- [Full-Body Haptic Exosuit](papers/haptic_exosuit.html)
- [Executive Care Protocol for SCI](papers/executive_care_sci.html)
- [Paper Catalogue](papers/paper_catalogue_index.html)

### Proposed Legislation
- [SCI Standard of Care Act — U.S. Federal Statute](drops/sci-act/sci_care_act_proposed_legislation.md)
- [SCI Standard of Care Act — International Template](drops/sci-act/sci_care_act_international_template.md)
- [Community PT Network](drops/sci-act/sci_community_pt_network.md)

### The Track
[Lyrics](drops/lyrics.md)

> *Damaged by life, who knew reality could be so mean.*
> *As to leave someone not walking for the rest of their wakings.*

---

## Devices Only

This repository is devices only. Signal bypass, not biology.

---

## Who Can Use This

- **Patients and families**: an honest map of what exists and what it costs
- **Clinicians**: structured protocol comparison, device specs, care standards
- **Researchers**: gap maps — what combinations haven't been tried
- **Builders**: full BOMs, open hardware specs, no patents to block you
- **Low-resource settings**: which protocols need the least expensive hardware with the strongest evidence
- **Legislators**: draft federal and international legislation ready to adapt

---

## The Competitive Landscape

No company on Earth has this integrated stack.

| Company | What They Have | What They Don't |
|---------|---------------|-----------------|
| Cerca Magnetics | OPM sensors | No FUS, no suit, no integration |
| Neuralink | Invasive BCI | Requires brain surgery. Period. |
| BrainGate | Invasive BCI | Same. |
| Onward Medical | Epidural stim | $80K+ surgery, no intent decoding |
| Battelle | Invasive BCI + 6ch FES | Invasive read, minimal stim channels |

This repo is the only place where non-invasive intent decoding + focused ultrasound spinal neuromodulation + full-body interference stimulation + external acoustrode bridging exist as a single system.

It's open source. It's prior art. It can't be patented now.

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to submit papers, reproductions, protocol corrections, and code changes.

The short version: this project uses a **two-stage leaderboard** system. Papers go on Leaderboard 1 when their methods are reproducible. They graduate to Leaderboard 2 when someone independently reproduces them. Failed reproductions count — they're data.

---

## License

See [LICENSE](LICENSE) for full terms.

---

## Author

**TimeLord** · [@TimeLordRaps](https://x.com/TimeLordRaps) · [Sponsor](https://github.com/sponsors/TimeLordRaps)

---

## What Do You Do When You Can Walk Again?

> "Wait — I can walk maybe. What are my future opportunities? How can I plan now, while still in the chair, to save the most lives possible when I'm out?"

Save babies. Help me when you can.

— Time
