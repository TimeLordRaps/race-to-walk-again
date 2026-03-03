# Contributing to Race to Walk Again

## The Leaderboard System

This project does not use a standard contribution model. Instead, it uses a **two-stage leaderboard gating system** designed to separate claims from proof.

The problem: SCI research is full of papers that claim results but are never independently reproduced. Patients and families read these papers, make decisions based on them, and sometimes undergo procedures that don't work — or worse, cause harm. We need a filter.

The solution: two leaderboards.

---

## Leaderboard 1 — Reproducible Claims

Papers and trials whose experimental procedures are **theoretically reproducible**. They describe what they did clearly enough that another team could attempt the same thing.

**Getting on this list requires:**
- A published paper or preprint with a described experimental procedure
- Enough methodological detail that an independent team could attempt replication
- A clear, measurable outcome claim (e.g., "3 of 4 patients recovered voluntary stepping")
- No paywalled papers. If the methodology isn't freely accessible, it doesn't belong here. Link to open access versions, preprints, or author manuscripts only.

**This list does NOT mean the claim is true.** It means the claim is *testable*.

| # | Paper | Year | Claim | Method Reproducible? | Submitted By |
|---|-------|------|-------|---------------------|-------------|
| 1 | Angeli et al. — "Recovery of over-ground walking after chronic motor complete SCI" (NEJM) | 2018 | 2 of 4 motor-complete SCI patients achieved over-ground walking with epidural stimulation | Yes — electrode placement, stimulation parameters, training protocol described | @TimeLordRaps |
| 2 | Rowald et al. — "Activity-dependent spinal cord neuromodulation rapidly restores trunk and leg motor functions" (Nature Medicine) | 2022 | 3 patients with complete paralysis recovered trunk and leg motor function within one day of targeted epidural stimulation | Yes — implant coordinates, stimulation patterns, rehabilitation protocol described | @TimeLordRaps |
| 3 | Gill et al. — "Neuromodulation of lumbosacral spinal networks enables independent stepping" (Nature Medicine) | 2018 | 1 patient with motor-complete paraplegia achieved independent stepping with epidural stimulation | Yes — surgical approach, electrode config, training schedule described | @TimeLordRaps |
| 4 | Kathe et al. — "The neurons that restore walking after paralysis" (Nature) | 2022 | Identified specific neuron populations (SCVsx2::Hoxa10) that are necessary and sufficient for walking recovery via spinal stimulation | Yes — genetic markers, stimulation protocols, behavioral assays described | @TimeLordRaps |
| 5 | Wagner et al. — "Targeted neurotechnology restores walking in humans with SCI" (Nature) | 2018 | Spatiotemporal epidural stimulation enabled overground walking in 3 patients with chronic SCI | Yes — pulse generator specs, electrode mapping, gait training protocol described | @TimeLordRaps |

---

## Leaderboard 2 — Community Reproduced

Papers from Leaderboard 1 that have been **independently reproduced** by a community member, independent lab, or clinical team. This is the gate. Claims stay in Leaderboard 1 until someone proves them.

**Getting on this list requires:**
- The original paper must already be on Leaderboard 1
- An independent reproduction attempt (not by the original authors or their lab)
- Documented methodology: what you did, what equipment you used, your patient/subject demographics
- Documented results: what happened, measurements, before/after data
- Honest reporting: partial reproductions, failed reproductions, and "reproduced with modifications" all count. The goal is truth, not success.

**Reproduction categories:**
- **Full reproduction** — Same method, same outcome, independent team
- **Partial reproduction** — Same method, weaker or different outcome
- **Modified reproduction** — Different method achieves claimed outcome
- **Failed reproduction** — Honest attempt, outcome not reproduced (this is equally valuable data)

| # | Original Paper | Reproduced By | Category | Result Summary | Evidence Link |
|---|---------------|---------------|----------|---------------|---------------|
| | *(none yet — be the first)* | | | | |

---

## How to Submit

### To add a paper to Leaderboard 1 (Reproducible Claims):

1. Open a GitHub Issue with the title: `[CLAIM] Paper Title — Author et al. Year`
2. Include:
   - Full citation
   - Link to paper (must be open access — preprint, author manuscript, or open-access journal. No paywalled links.)
   - The specific claim being made
   - Why the experimental procedure is reproducible (what details are provided)
   - Any concerns about reproducibility
3. A maintainer will review and add it to the table, or request more detail.

### To add a reproduction to Leaderboard 2 (Community Reproduced):

1. Open a GitHub Issue with the title: `[REPRODUCTION] Original Paper Title — Your Result`
2. Include:
   - Which Leaderboard 1 entry you are reproducing (by number)
   - Your methodology (detailed enough for someone else to reproduce YOUR reproduction)
   - Your results — data, measurements, observations
   - Category: Full / Partial / Modified / Failed
   - Any deviations from the original method and why
   - Supporting evidence (links to data, images, video if applicable)
3. A maintainer will review, verify the evidence is substantive, and move the entry to Leaderboard 2.

Alternatively, submit a PR directly editing this file with your addition to either table.

---

## What Counts as Reproduction

**It does count if:**
- You used different equipment but followed the same principle
- You achieved a weaker effect but the same direction of effect
- You tried and failed (failed reproductions are data)
- You're a patient or caregiver who tried a protocol and documented results
- You're a clinician/researcher who ran a formal or informal replication

**It does not count if:**
- You are one of the original authors
- You did not document what you did
- You claim success without measurable outcomes
- You cannot describe your method in enough detail for someone else to try

---

## Code of Conduct

- Report honestly. A failed reproduction is not a failure of contribution — it is a contribution.
- Do not submit reproductions you did not actually perform.
- Do not attack original authors for claims that fail reproduction. Science corrects itself. That's the point.
- Patient safety comes first. If you are a patient attempting any protocol, do so under medical supervision.
- No commercial promotion disguised as reproduction evidence.

---

## Other Contributions

Bug reports, quiz improvements, protocol corrections, and code contributions are welcome via standard GitHub Issues and PRs. This leaderboard system applies specifically to **clinical claims and their verification**.

---

## Neuron Regrowth Research

If you are currently working on **non-invasive neuron regrowth procedures**, contact [@TimeLordRaps](https://github.com/TimeLordRaps). Open collaboration. No gatekeeping. If it works, it belongs to everyone.

---

*The best filter we have is each other.*

---

**License:** Time License v1.0 — see [LICENSE](LICENSE)
