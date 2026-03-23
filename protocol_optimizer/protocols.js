/**
 * SCI Recovery Protocol Configurations
 * 12 named protocols derived from US SCI population matrices.
 *
 * License: Time License v7.2
 * Not medical advice. Discuss all protocols with your care team.
 *
 * Structure: 4 population quadrants × 3 comorbidity tiers = 12 protocols
 *
 * Quadrants (from population_matrices.py):
 *   Male Quadriplegia   (~129,600 people, 42.9% of US SCI)
 *   Female Quadriplegia  (~36,564, 12.1%)
 *   Male Paraplegia      (~106,002, 35.1%)
 *   Female Paraplegia    (~29,898, 9.9%)
 *
 * Tiers:
 *   A — Recent injury (<5 yr), minimal comorbidities, highest neuroplasticity
 *   B — Mid-term (5–20 yr), managed comorbidities (pain, spasticity, early bone loss)
 *   C — Long-term (20+ yr), complex comorbidities (cardiovascular, severe osteoporosis, chronic pain, depression)
 *
 * Constraints applied to ALL protocols:
 *   ✗ No surgery.  Zero.
 *   ✗ No opiates.
 *   ✓ Oral supplementation (nutrients, anti-spasmodics, non-opiate analgesics)
 *   ✓ Non-invasive stimulation only (tSCS, FES, rTMS)
 *   ✓ Non-implanted hardware only
 *
 * Population estimates: NSCISC 2024 (US prevalence ~302,000; 78% male, 22% female; 55% quad, 45% para)
 * Comorbidity prevalence data: Sezer et al. 2015, Saunders et al. 2015, Hitzig et al. 2020
 */

const PROTOCOLS = [

  // ════════════════════════════════════════════════════════════════
  // MALE QUADRIPLEGIA — ~129,600 (42.9%)
  // Peak injury age: ~22.  Highest absolute numbers in any quadrant.
  // Biology: higher muscle mass baseline, higher cardiovascular risk,
  //          testosterone-mediated bone preservation (partial)
  // ════════════════════════════════════════════════════════════════

  {
    id: 'MQ-A',
    name: 'Male Quadriplegia — Recent Injury',
    quadrant: { sex: 'male', injury: 'quadriplegia' },
    tier: 'A',
    population_estimate: 23_300,
    population_pct: '7.7%',
    profile: {
      years_since_injury: '0–5',
      typical_age_range: '18–45',
      neuroplasticity_window: 'HIGH — maximum spinal circuit reorganisation potential',
      common_comorbidities: [
        'Acute neuropathic pain (60–70%)',
        'Spasticity onset (50–65%)',
        'Autonomic dysreflexia risk (above T6 — 48–90%)',
        'Depression/adjustment disorder (30–40%)',
        'Neurogenic bowel/bladder (near universal)',
        'Early sublesional bone loss (begins week 1)',
      ],
    },
    device_config: {
      STIMULATION: 'transcutaneous_SCS',
      THERAPY: 'locomotor_treadmill',
      NEUROPLASTICITY: 'BDNF_exercise',
      HARDWARE: 'commercial_fes',
    },
    rationale: {
      stimulation: 'Transcutaneous SCS is first-line for recent quad. Non-invasive posterior root activation enables voluntary movement recovery in the critical neuroplasticity window. Published evidence: Gerasimenko 2015, Sayenko 2019.',
      therapy: 'Body-weight supported treadmill training (BWSTT/locomotor) provides highest step repetition count (2000+/session). Repetition volume is the strongest predictor of motor recovery in the first 5 years. Manual facilitation compensates for quad-level weakness.',
      neuroplasticity: 'BDNF via aerobic exercise (FES cycling immediately before tSCS sessions). 2–3× BDNF upregulation documented. Stacks multiplicatively with spinal stimulation. This is the single highest-value intervention combination in the literature.',
      hardware: 'Commercial FES system (RT300 or Rehamove). Clinical-grade reliability matters in the acute window — no time lost to DIY troubleshooting. ~$8–15K. Insurance may cover as DME.',
    },
    pills: {
      spasticity: [
        { name: 'Baclofen', dose: '5 mg TID, titrate to 20 mg TID', notes: 'First-line oral anti-spasmodic. GABA-B agonist. Start low — sedation is dose-limiting.' },
        { name: 'Tizanidine', dose: '2 mg at bedtime, titrate to 4 mg TID if needed', notes: 'Alpha-2 agonist. Add if baclofen alone insufficient. Monitor LFTs.' },
      ],
      pain: [
        { name: 'Gabapentin', dose: '300 mg at bedtime, titrate to 600 mg TID over 2 weeks', notes: 'First-line for SCI neuropathic pain. NO opiate. Evidence: Siddall 2006.' },
        { name: 'Acetaminophen', dose: '500–1000 mg Q6H PRN, max 3g/day', notes: 'Musculoskeletal pain. Safe long-term if liver function normal.' },
      ],
      nutrients: [
        { name: 'Vitamin D3', dose: '2000–4000 IU daily', notes: 'Near-universal deficiency in SCI (75–90%). Critical for bone preservation and immune function.' },
        { name: 'Calcium citrate', dose: '500 mg BID with food', notes: 'Sublesional bone loss begins immediately. Citrate form — better absorption than carbonate.' },
        { name: 'Omega-3 (EPA/DHA)', dose: '2000 mg daily', notes: 'Anti-inflammatory. Neuroprotective. Cardiovascular risk reduction.' },
        { name: 'Magnesium glycinate', dose: '400 mg at bedtime', notes: 'Muscle relaxation (adjunct to baclofen), sleep quality, bowel motility.' },
        { name: 'Vitamin B12', dose: '1000 mcg sublingual daily', notes: 'Nerve health. Monitor levels annually.' },
      ],
      bowel: [
        { name: 'Docusate sodium', dose: '100 mg BID', notes: 'Stool softener. Baseline for neurogenic bowel program.' },
        { name: 'Senna', dose: '8.6 mg at bedtime PRN', notes: 'Stimulant laxative. Use as needed per bowel program schedule.' },
      ],
      bladder: [
        { name: 'Oxybutynin', dose: '5 mg BID–TID', notes: 'Antimuscarinic for neurogenic detrusor overactivity. Dry mouth common. Switch to mirabegron if anticholinergic load too high.' },
      ],
      mood: [
        { name: 'Sertraline', dose: '50 mg daily, titrate to 100 mg', notes: 'SSRI. First-line if adjustment disorder/depression diagnosed. Fewest drug interactions in the SCI med stack. Start only if clinically indicated.' },
      ],
    },
    schedule: {
      daily: 'Sleep 7–9 hr, consistent schedule. 18–20°C room. Melatonin 0.5 mg if circadian disrupted by hospital stays.',
      weekly: 'tSCS + locomotor training: 5×/week for first 12 weeks, then 3×/week. FES cycling: 30 min before each tSCS session (BDNF priming). Standing frame: 30–60 min daily.',
      monthly: 'Review spasticity management with PM&R. Skin integrity check. Labs: vitamin D, B12, metabolic panel Q3 months.',
    },
    contraindications: [
      'Active pressure injury at electrode site — defer tSCS until healed',
      'Uncontrolled autonomic dysreflexia — stabilise before stimulation',
      'Active deep vein thrombosis — FES cycling contraindicated until resolved',
      'Unstable spinal fracture — no locomotor training until cleared by ortho',
    ],
    expected_score: 6.8,
  },

  {
    id: 'MQ-B',
    name: 'Male Quadriplegia — Mid-Term',
    quadrant: { sex: 'male', injury: 'quadriplegia' },
    tier: 'B',
    population_estimate: 62_200,
    population_pct: '20.6%',
    profile: {
      years_since_injury: '5–20',
      typical_age_range: '25–60',
      neuroplasticity_window: 'MODERATE — reduced but documented. Courtine 2018 showed recovery at 10+ yr.',
      common_comorbidities: [
        'Chronic neuropathic pain (70–80%)',
        'Established spasticity patterns (65–78%)',
        'Shoulder overuse syndrome (50% of manual wheelchair users)',
        'Moderate sublesional osteoporosis (universal by 10 yr)',
        'Elevated cardiovascular risk (HR, BP, lipids)',
        'UTI recurrence (50–80%/year)',
        'Depression (25–35%)',
        'Type 2 diabetes / metabolic syndrome (elevated risk)',
      ],
    },
    device_config: {
      STIMULATION: 'transcutaneous_SCS',
      THERAPY: 'aquatic_therapy',
      NEUROPLASTICITY: 'repetitive_task_training',
      HARDWARE: 'commercial_fes',
    },
    rationale: {
      stimulation: 'tSCS remains first-line. In mid-term patients, dorsal column facilitation can reactivate circuits that have been quiescent but preserved. Lower amplitude start, slower titration.',
      therapy: 'Aquatic therapy prioritised over treadmill for mid-term quad. Water buoyancy provides graded weight support without harness discomfort on osteoporotic bone. Reduces spasticity acutely. Protects degraded shoulders.',
      neuroplasticity: 'Repetitive task training (1000+ reps/session). Hebbian plasticity: at mid-term YSI, volume of intentional repetition drives LTP in circuits that tSCS has reactivated. Evidence that high-rep approaches work even at 10+ yr post.',
      hardware: 'Commercial FES for reliability and clinical integration. Many mid-term patients already have relationships with rehab clinics — leverage existing infrastructure.',
    },
    pills: {
      spasticity: [
        { name: 'Baclofen', dose: '15–20 mg TID (established dose)', notes: 'Most mid-term patients already titrated. Review for dose creep.' },
        { name: 'Tizanidine', dose: '4 mg TID if needed', notes: 'Second-line adjunct. Monitor for hepatotoxicity annually.' },
        { name: 'Gabapentin', dose: '600 mg TID', notes: 'Dual-use: anti-spasmodic AND neuropathic pain. Dose consolidation reduces pill burden.' },
      ],
      pain: [
        { name: 'Pregabalin', dose: '75 mg BID, titrate to 150 mg BID', notes: 'If gabapentin insufficient for neuropathic pain. NO OPIATES. Evidence: Siddall 2006, Cardenas 2013.' },
        { name: 'Duloxetine', dose: '30 mg daily, titrate to 60 mg', notes: 'SNRI. Dual benefit: neuropathic pain + mood. Particularly useful if depression co-present.' },
        { name: 'Topical diclofenac 1% gel', dose: 'Apply to shoulder TID', notes: 'For musculoskeletal/overuse pain. Localised NSAID — minimal systemic absorption.' },
      ],
      nutrients: [
        { name: 'Vitamin D3', dose: '4000 IU daily', notes: 'Higher dose at mid-term — most patients deeply deficient by now. Target serum 40–60 ng/mL.' },
        { name: 'Calcium citrate', dose: '600 mg BID', notes: 'Higher dose for established osteoporosis. Take with food, separate from other meds by 2 hr.' },
        { name: 'Omega-3 (EPA/DHA)', dose: '2000 mg daily', notes: 'Cardiovascular risk reduction — critical at mid-term.' },
        { name: 'Magnesium glycinate', dose: '400 mg at bedtime', notes: 'Muscle relaxation, sleep, bowel motility, bone metabolism cofactor.' },
        { name: 'CoQ10', dose: '200 mg daily', notes: 'Mitochondrial support. Cardiovascular protection. If on statins, CoQ10 is near-mandatory.' },
      ],
      bone: [
        { name: 'Alendronate', dose: '70 mg weekly', notes: 'Bisphosphonate for established sublesional osteoporosis. Take on empty stomach with full glass of water, remain upright 30 min. Review after 5 yr for drug holiday.' },
      ],
      cardiovascular: [
        { name: 'Atorvastatin', dose: '20 mg at bedtime', notes: 'If LDL elevated. SCI cardiovascular risk equivalent to 10-year age advancement. Monitor with CoQ10.' },
      ],
      bowel: [
        { name: 'Docusate sodium', dose: '100 mg BID', notes: 'Established bowel program. Consistent timing critical.' },
        { name: 'Polyethylene glycol 3350', dose: '17g in 8oz water daily PRN', notes: 'Osmotic laxative for slow-transit constipation. Preferred over stimulant dependence.' },
      ],
      bladder: [
        { name: 'Mirabegron', dose: '25–50 mg daily', notes: 'Beta-3 agonist — preferred over oxybutynin at mid-term to reduce anticholinergic burden. Better cognitive profile for long-term use.' },
        { name: 'Cranberry extract', dose: '500 mg BID', notes: 'UTI prophylaxis adjunct. Evidence mixed but low risk.' },
      ],
      mood: [
        { name: 'Duloxetine', dose: '60 mg daily', notes: 'Dual-use: SNRI covers both neuropathic pain and depression. Already in pain stack — single agent strategy.' },
      ],
    },
    schedule: {
      daily: 'Sleep 7–9 hr. FES cycling 30–45 min. Standing frame 30 min if tolerated. Shoulder protection: limit overhead reaching, strengthen scapular stabilisers.',
      weekly: 'tSCS + aquatic therapy: 3×/week. Task-specific training: 2×/week. Cardiovascular: FES cycling ≥150 min/week total (AHA SCI guidelines).',
      monthly: 'PM&R review. Skin screening. Labs Q3 months: metabolic panel, lipids, vitamin D, HbA1c. DEXA scan annually. Mental health screening Q6 months.',
    },
    contraindications: [
      'Active shoulder injury — defer aquatic therapy upper body component',
      'Fragility fracture risk — reduce FES intensity, assess DEXA before increasing',
      'Autonomic dysreflexia — standard monitoring during all stimulation sessions',
      'Hepatic impairment — reduce tizanidine, monitor baclofen clearance',
    ],
    expected_score: 5.8,
  },

  {
    id: 'MQ-C',
    name: 'Male Quadriplegia — Long-Term Complex',
    quadrant: { sex: 'male', injury: 'quadriplegia' },
    tier: 'C',
    population_estimate: 44_100,
    population_pct: '14.6%',
    profile: {
      years_since_injury: '20+',
      typical_age_range: '40–80',
      neuroplasticity_window: 'LOW but NOT zero — Angeli 2018 showed recovery at 20+ yr with epidural SCS (we use tSCS equivalent)',
      common_comorbidities: [
        'Severe chronic neuropathic pain (75–85%)',
        'Fixed spasticity patterns with contractures (70%)',
        'Severe sublesional osteoporosis with fracture history (60%+)',
        'Cardiovascular disease (leading cause of death)',
        'Type 2 diabetes / metabolic syndrome (30–40%)',
        'Chronic pressure injury history (30–50%)',
        'Major depression (30–40%)',
        'Chronic UTIs (80%+/year)',
        'Respiratory complications (cervical level)',
        'Chronic shoulder pain/rotator cuff degeneration (60%)',
        'Renal calculi (10–20%)',
      ],
    },
    device_config: {
      STIMULATION: 'FES_cycling',
      THERAPY: 'aquatic_therapy',
      NEUROPLASTICITY: 'sleep_optimization',
      HARDWARE: 'commercial_fes',
    },
    rationale: {
      stimulation: 'FES cycling prioritised over tSCS in long-term complex. Primary goal shifts from motor recovery to systemic health: cardiovascular, metabolic, bone loading, muscle preservation. FES cycling directly addresses the comorbidity stack.',
      therapy: 'Aquatic therapy for joint protection. Decades of wheelchair use + osteoporosis = high fracture risk with land-based loading. Water provides safe movement environment. Spasticity reduction is an acute bonus.',
      neuroplasticity: 'Sleep optimisation — not glamorous, but in complex long-term patients it is the highest-yield intervention. Decades of pain/meds/position changes fragment sleep architecture. Restoring slow-wave sleep consolidates whatever motor gains FES provides.',
      hardware: 'Commercial FES with clinical supervision. This population has the highest adverse event risk — professional oversight non-negotiable.',
    },
    pills: {
      spasticity: [
        { name: 'Baclofen', dose: '20 mg TID (maintenance)', notes: 'Long-established. Abrupt withdrawal is dangerous (seizures, rhabdomyolysis). Never stop suddenly.' },
        { name: 'Gabapentin', dose: '800 mg TID', notes: 'Higher dose for chronic central pain. Renal dosing if GFR declining — common in long-term SCI.' },
      ],
      pain: [
        { name: 'Pregabalin', dose: '150 mg BID', notes: 'Central neuropathic pain. Monitor for cognitive effects in older patients.' },
        { name: 'Amitriptyline', dose: '10–25 mg at bedtime', notes: 'Low-dose TCA for pain AND sleep. Anticholinergic: monitor for urinary retention interaction. NOT full antidepressant dose.' },
        { name: 'Capsaicin 8% patch', dose: 'Apply Q3 months to pain areas', notes: 'Topical. Targets TRPV1 desensitisation. Clinic-applied. No systemic absorption. Good for localised neuropathic pain zones.' },
        { name: 'Acetaminophen', dose: '650 mg Q6H PRN, max 2g/day', notes: 'Reduced max due to polypharmacy and hepatic load. Monitor LFTs.' },
      ],
      nutrients: [
        { name: 'Vitamin D3', dose: '4000–5000 IU daily', notes: 'Aggressive replacement. Target serum ≥40 ng/mL. Monitor Q6 months.' },
        { name: 'Calcium citrate', dose: '600 mg BID', notes: 'Bone maintenance. Separate from bisphosphonate by 2 hr minimum.' },
        { name: 'Omega-3 (EPA/DHA)', dose: '3000 mg daily', notes: 'Higher dose for established cardiovascular disease. Monitor for bleeding if on anticoagulants.' },
        { name: 'Magnesium glycinate', dose: '400–600 mg at bedtime', notes: 'Sleep, bowel, muscle, cardiovascular. Upper dose for complex patients.' },
        { name: 'Vitamin B complex', dose: 'B-50 complex daily', notes: 'B1, B6, B12 for nerve health. B6 for medication side effect management.' },
        { name: 'Zinc', dose: '30 mg daily', notes: 'Wound healing support. Critical if pressure injury history. Monitor copper levels.' },
        { name: 'Protein supplement', dose: '25–30g whey/pea protein daily', notes: 'Muscle preservation. Wound healing substrate. Adequate protein is non-negotiable in immobile patients.' },
      ],
      bone: [
        { name: 'Alendronate', dose: '70 mg weekly OR denosumab 60 mg SC Q6 months', notes: 'If on bisphosphonate >5 years, consider drug holiday or switch to denosumab (injection, not pill — but not surgery). Discuss with endocrinologist.' },
      ],
      cardiovascular: [
        { name: 'Atorvastatin', dose: '40 mg at bedtime', notes: 'Higher statin dose for established CVD risk. CoQ10 200 mg mandatory alongside.' },
        { name: 'Low-dose aspirin', dose: '81 mg daily', notes: 'Antiplatelet if cardiovascular risk established. Discuss GI protection.' },
        { name: 'CoQ10', dose: '200 mg daily', notes: 'Statin-induced myopathy prevention. Mitochondrial support.' },
      ],
      metabolic: [
        { name: 'Metformin', dose: '500 mg BID with meals', notes: 'If HbA1c ≥6.5% or metabolic syndrome diagnosed. First-line. GI tolerability improves with food. Check B12 annually (metformin depletes).' },
      ],
      bowel: [
        { name: 'Docusate sodium', dose: '100 mg BID', notes: 'Established program.' },
        { name: 'Polyethylene glycol 3350', dose: '17g daily', notes: 'Daily osmotic in complex patients — constipation compounds with polypharmacy.' },
      ],
      bladder: [
        { name: 'Mirabegron', dose: '50 mg daily', notes: 'Preferred — lower anticholinergic burden critical with polypharmacy. Reduces cognitive risk in aging patients.' },
        { name: 'Nitrofurantoin', dose: '100 mg daily (prophylactic)', notes: 'If >3 symptomatic UTIs/year. Prophylactic dosing. Monitor renal function — contraindicated if GFR <30.' },
      ],
      sleep: [
        { name: 'Melatonin', dose: '0.5–3 mg, 30 min before bed', notes: 'Start low. Circadian regulation. Safe with polypharmacy. Not a sedative — timing matters more than dose.' },
        { name: 'Amitriptyline', dose: '10–25 mg at bedtime', notes: 'Already in pain stack. Dual-use: pain + sleep architecture improvement.' },
      ],
      mood: [
        { name: 'Sertraline', dose: '100 mg daily', notes: 'SSRI if depression diagnosed. Fewest interactions with the complex medication stack listed above.' },
      ],
    },
    schedule: {
      daily: 'Sleep protocol: consistent 22:00–06:00, blackout, 18°C, no screens after 21:00. Melatonin at 21:30. FES cycling 20–30 min (cardiovascular maintenance). Skin checks morning and evening.',
      weekly: 'Aquatic therapy 2–3×/week. FES cycling 4–5×/week (cardio target: 120–150 min/wk). Seated yoga/stretching for contracture management 3×/week.',
      monthly: 'PM&R review with full med reconciliation. Labs Q3 months: CBC, CMP, lipids, HbA1c, vitamin D, B12, iron, GFR. DEXA annually. Echocardiogram annually if CVD risk. Mental health screening Q6 months. Skin assessment by wound care nurse Q1 month.',
    },
    contraindications: [
      'Fragility fracture — defer FES until healed. Aquatic only with PT supervision.',
      'Active pressure injury — no seated FES cycling. Prone positioning exercise only.',
      'GFR <30 — renal dose adjustments for gabapentin, pregabalin, nitrofurantoin contraindicated',
      'QTc prolongation — monitor with amitriptyline + SSRI combination. ECG baseline.',
      'Hepatic impairment — reduce baclofen, eliminate tizanidine, reduce acetaminophen max',
    ],
    expected_score: 4.2,
  },


  // ════════════════════════════════════════════════════════════════
  // FEMALE QUADRIPLEGIA — ~36,564 (12.1%)
  // Peak injury age: ~24 (vehicle), ~74 (falls).
  // Biology: estrogen neuroprotection (pre-menopause), accelerated
  //          post-menopausal bone loss, lower baseline muscle mass,
  //          different autonomic dysreflexia presentation
  // ════════════════════════════════════════════════════════════════

  {
    id: 'FQ-A',
    name: 'Female Quadriplegia — Recent Injury',
    quadrant: { sex: 'female', injury: 'quadriplegia' },
    tier: 'A',
    population_estimate: 6_600,
    population_pct: '2.2%',
    profile: {
      years_since_injury: '0–5',
      typical_age_range: '20–50',
      neuroplasticity_window: 'HIGH — estrogen neuroprotection provides WIDER window than male equivalent. Deploy early.',
      common_comorbidities: [
        'Neuropathic pain (60–70%)',
        'Spasticity (50–60%)',
        'Autonomic dysreflexia (above T6)',
        'Depression/PTSD (35–45% — higher than male)',
        'Menstrual cycle disruption (common, resolves in months)',
        'Neurogenic bowel/bladder',
        'Rapid bone loss (pre-menopausal: partially protected by estrogen)',
      ],
    },
    device_config: {
      STIMULATION: 'transcutaneous_SCS',
      THERAPY: 'locomotor_treadmill',
      NEUROPLASTICITY: 'BDNF_exercise',
      HARDWARE: 'commercial_fes',
    },
    rationale: {
      stimulation: 'tSCS — identical first-line as male. Estrogen enhances BDNF receptor sensitivity, making the tSCS + BDNF stack EVEN MORE effective in pre-menopausal females.',
      therapy: 'Locomotor treadmill. Highest repetition count. Pre-menopausal females may show slightly faster response due to estrogen-enhanced neuroplasticity. Push high-volume early.',
      neuroplasticity: 'BDNF via aerobic exercise. The estrogen → BDNF receptor pathway makes this stack particularly high-value in pre-menopausal female SCI.',
      hardware: 'Commercial FES. Same reasoning as MQ-A — clinical reliability in the acute window.',
    },
    pills: {
      spasticity: [
        { name: 'Baclofen', dose: '5 mg TID, titrate to 15 mg TID', notes: 'Women typically require lower doses (lower body mass). Start conservative.' },
      ],
      pain: [
        { name: 'Gabapentin', dose: '300 mg TID, titrate to 600 mg TID', notes: 'First-line neuropathic pain. NO OPIATES.' },
        { name: 'Acetaminophen', dose: '500 mg Q6H PRN', notes: 'Musculoskeletal component.' },
      ],
      nutrients: [
        { name: 'Vitamin D3', dose: '2000–4000 IU daily', notes: 'Deficiency near-universal. Bone loss begins immediately even with estrogen partial protection.' },
        { name: 'Calcium citrate', dose: '500 mg BID', notes: 'Bone preservation. Pre-menopausal protection is not complete.' },
        { name: 'Iron bisglycinate', dose: '25 mg daily if menstruating', notes: 'Menstruation + reduced dietary intake = iron deficiency risk. Check ferritin Q6 months.' },
        { name: 'Omega-3 (EPA/DHA)', dose: '2000 mg daily', notes: 'Anti-inflammatory, cardiovascular, neuroprotective.' },
        { name: 'Folate', dose: '400–800 mcg daily', notes: 'Reproductive age. Even if not planning pregnancy, folate supports neural metabolism.' },
        { name: 'Magnesium glycinate', dose: '400 mg at bedtime', notes: 'Muscle relaxation, menstrual cramp reduction, sleep.' },
      ],
      bowel: [
        { name: 'Docusate sodium', dose: '100 mg BID', notes: 'Neurogenic bowel program.' },
      ],
      bladder: [
        { name: 'Oxybutynin', dose: '5 mg BID', notes: 'Neurogenic detrusor overactivity. Monitor for dry mouth, UTI risk.' },
      ],
      mood: [
        { name: 'Sertraline', dose: '50 mg daily', notes: 'If depression/PTSD diagnosed. Higher prevalence in female SCI — screen proactively. Safe with baclofen/gabapentin stack.' },
      ],
    },
    schedule: {
      daily: 'Sleep 7–9 hr. FES cycling 30 min (BDNF priming). Standing frame 30–60 min.',
      weekly: 'tSCS + locomotor training: 5×/week × 12 weeks, then 3×/week. Physiotherapy for upper limb strengthening 2×/week.',
      monthly: 'PM&R review. Labs Q3 months: vitamin D, iron/ferritin, metabolic panel. Mental health screening at each visit (higher depression/PTSD prevalence in female SCI).',
    },
    contraindications: [
      'Pregnancy — defer FES/tSCS until post-partum. Consult OB/SCI specialist.',
      'Active DVT — defer FES cycling',
      'Autonomic dysreflexia — standard monitoring',
      'Unstable fracture — defer locomotor until cleared',
    ],
    expected_score: 7.0,
  },

  {
    id: 'FQ-B',
    name: 'Female Quadriplegia — Mid-Term / Peri-Menopause',
    quadrant: { sex: 'female', injury: 'quadriplegia' },
    tier: 'B',
    population_estimate: 17_500,
    population_pct: '5.8%',
    profile: {
      years_since_injury: '5–20',
      typical_age_range: '30–65',
      neuroplasticity_window: 'MODERATE — estrogen decline around menopause reduces neuroprotection. Protocol must address bone aggressively.',
      common_comorbidities: [
        'Chronic neuropathic pain (70–80%)',
        'Spasticity (65–75%)',
        'ACCELERATED osteoporosis (post-menopausal: 2–5× faster than male)',
        'Shoulder overuse (50%+)',
        'Depression (35–45%)',
        'UTI recurrence (60–80%/year)',
        'Cardiovascular risk rising (estrogen protection declining)',
        'Weight gain / metabolic changes (menopause-related)',
      ],
    },
    device_config: {
      STIMULATION: 'FES_cycling',
      THERAPY: 'aquatic_therapy',
      NEUROPLASTICITY: 'repetitive_task_training',
      HARDWARE: 'commercial_fes',
    },
    rationale: {
      stimulation: 'FES cycling prioritised here because bone loading is CRITICAL in peri/post-menopausal female SCI. The combination of immobilisation bone loss + menopausal bone loss is devastating. FES cycling provides both muscle activation AND skeletal loading.',
      therapy: 'Aquatic therapy for joint and bone protection. Osteoporosis risk in post-menopausal female quad is the highest in any quadrant — water provides safe movement.',
      neuroplasticity: 'Repetitive task training. High-volume intentional movement. At mid-term, task-specific practice with 1000+ reps drives Hebbian plasticity even with declining estrogen.',
      hardware: 'Commercial FES — clinical reliability. Bone fragility makes adverse event prevention paramount.',
    },
    pills: {
      spasticity: [
        { name: 'Baclofen', dose: '15 mg TID', notes: 'Established dose. Review for dose creep.' },
        { name: 'Gabapentin', dose: '600 mg TID', notes: 'Dual-use: spasticity + neuropathic pain.' },
      ],
      pain: [
        { name: 'Duloxetine', dose: '60 mg daily', notes: 'SNRI: neuropathic pain + depression + musculoskeletal pain. Triple-duty in this population.' },
        { name: 'Topical diclofenac', dose: 'Apply to shoulders TID PRN', notes: 'Localised NSAID for overuse syndrome.' },
      ],
      nutrients: [
        { name: 'Vitamin D3', dose: '4000–5000 IU daily', notes: 'AGGRESSIVE replacement. Post-menopausal + SCI = compounded deficiency. Target ≥40 ng/mL.' },
        { name: 'Calcium citrate', dose: '600 mg BID', notes: 'Higher dose. Critical window: 5 years around menopause is when most bone is lost.' },
        { name: 'Omega-3 (EPA/DHA)', dose: '2000 mg daily', notes: 'Cardiovascular + anti-inflammatory.' },
        { name: 'Magnesium glycinate', dose: '400 mg at bedtime', notes: 'Bone cofactor + sleep + muscle relaxation.' },
        { name: 'Vitamin K2 (MK-7)', dose: '100–200 mcg daily', notes: 'Directs calcium to bones instead of arteries. Synergistic with D3 and calcium. Particularly important in accelerated bone loss.' },
      ],
      bone: [
        { name: 'Alendronate', dose: '70 mg weekly', notes: 'Start at menopause onset if not already on bisphosphonate. SCI + menopause = highest fracture risk in the entire SCI population.' },
      ],
      bladder: [
        { name: 'Mirabegron', dose: '25–50 mg daily', notes: 'Beta-3 agonist preferred. Lower anticholinergic burden — cognitive protection.' },
        { name: 'D-mannose', dose: '2g daily', notes: 'UTI prophylaxis adjunct. Prevents E. coli adhesion. Safe, OTC.' },
      ],
      mood: [
        { name: 'Duloxetine', dose: '60 mg daily', notes: 'Already in pain stack. Single-agent strategy for mood + pain.' },
      ],
    },
    schedule: {
      daily: 'FES cycling 30–40 min. Standing frame 30 min. Sleep protocol: 7–9 hr.',
      weekly: 'Aquatic therapy 3×/week. Task-specific training 2×/week. Gentle resistance for bone loading 2×/week.',
      monthly: 'PM&R review. Labs Q3 months: vitamin D, calcium, metabolic panel, lipids. DEXA annually (critical in peri-menopausal). Mental health Q6 months. Gynaecological screening per primary care schedule.',
    },
    contraindications: [
      'Active fragility fracture — STOP all weight-bearing, FES intensity reduction, aquatic only',
      'Severe osteoporosis (T-score < -3.5) — reduce FES cycling intensity, increase aquatic ratio',
      'HRT interaction — if on hormone replacement, coordinate bone protocol with endocrinologist',
    ],
    expected_score: 5.5,
  },

  {
    id: 'FQ-C',
    name: 'Female Quadriplegia — Long-Term Complex',
    quadrant: { sex: 'female', injury: 'quadriplegia' },
    tier: 'C',
    population_estimate: 12_464,
    population_pct: '4.1%',
    profile: {
      years_since_injury: '20+',
      typical_age_range: '45–85',
      neuroplasticity_window: 'LOW — focus shifts to maintenance, comorbidity management, quality of life',
      common_comorbidities: [
        'Severe osteoporosis with pathological fracture risk (70%+)',
        'Chronic neuropathic pain (80%+)',
        'Cardiovascular disease',
        'Fixed contractures',
        'Chronic pressure injuries',
        'Depression (40%+)',
        'Polypharmacy complications',
        'Renal function decline',
        'Chronic UTIs',
        'Respiratory compromise (cervical level)',
      ],
    },
    device_config: {
      STIMULATION: 'FES_cycling',
      THERAPY: 'aquatic_therapy',
      NEUROPLASTICITY: 'sleep_optimization',
      HARDWARE: 'commercial_fes',
    },
    rationale: {
      stimulation: 'FES cycling — cardiovascular and metabolic maintenance. Low-intensity, sustained. Goal is systemic health, not functional recovery at this stage.',
      therapy: 'Aquatic therapy — safest movement environment for severe osteoporosis. Fall risk in water is zero. Joint protection. Spasticity relief.',
      neuroplasticity: 'Sleep optimisation — as with MQ-C, decades of disrupted sleep is the primary modifiable factor. Restore sleep architecture to consolidate whatever gains remain.',
      hardware: 'Commercial FES with clinical supervision. Highest-risk population — professional oversight mandatory.',
    },
    pills: {
      spasticity: [
        { name: 'Baclofen', dose: '20 mg TID', notes: 'Established. NEVER abrupt withdrawal.' },
        { name: 'Gabapentin', dose: '600–800 mg TID', notes: 'Renal dosing if GFR declining. Central pain management.' },
      ],
      pain: [
        { name: 'Pregabalin', dose: '75–150 mg BID', notes: 'Renal-adjusted dosing. Monitor cognitive effects.' },
        { name: 'Amitriptyline', dose: '10 mg at bedtime', notes: 'Low-dose for pain + sleep. Extra caution with anticholinergic load in elderly female patients.' },
        { name: 'Capsaicin 8% patch', dose: 'Q3 months', notes: 'Topical. Clinic-applied. No systemic load.' },
      ],
      nutrients: [
        { name: 'Vitamin D3', dose: '5000 IU daily', notes: 'Maximum oral dose. Monitor serum closely — toxicity risk with severe renal decline.' },
        { name: 'Calcium citrate', dose: '600 mg BID', notes: 'Bone. Monitor serum calcium if renal function declining.' },
        { name: 'Vitamin K2 (MK-7)', dose: '200 mcg daily', notes: 'Calcium direction. Critical with high calcium + declining renal.' },
        { name: 'Protein supplement', dose: '25g daily', notes: 'Muscle and wound healing substrate.' },
        { name: 'Zinc', dose: '30 mg daily', notes: 'Wound healing. Immune support. Monitor copper.' },
        { name: 'Omega-3', dose: '3000 mg daily', notes: 'Cardiovascular. Anti-inflammatory.' },
      ],
      bone: [
        { name: 'Denosumab', dose: '60 mg SC Q6 months', notes: 'RANK ligand inhibitor. Preferred over bisphosphonate if renal function declining (bisphosphonates require GFR >30). Injection, not surgery.' },
      ],
      cardiovascular: [
        { name: 'Atorvastatin', dose: '20–40 mg at bedtime', notes: 'Dose adjusted for polypharmacy interactions. CoQ10 200 mg mandatory.' },
      ],
      bowel: [
        { name: 'Docusate + PEG 3350', dose: 'Per established bowel program', notes: 'Consistency is everything. Polypharmacy worsens constipation.' },
      ],
      bladder: [
        { name: 'Mirabegron', dose: '25 mg daily', notes: 'Reduced dose in elderly. Minimize anticholinergic exposure.' },
      ],
      sleep: [
        { name: 'Melatonin', dose: '0.5–1 mg at 21:30', notes: 'Low dose. Circadian support. Safe with the full medication stack.' },
      ],
      mood: [
        { name: 'Sertraline', dose: '50–100 mg daily', notes: 'If depression diagnosed. Safest SSRI for polypharmacy.' },
      ],
    },
    schedule: {
      daily: 'Sleep protocol priority. FES cycling 15–20 min (low intensity). Skin checks BID. Hydration tracking.',
      weekly: 'Aquatic therapy 2×/week. Gentle seated mobility 3×/week. Respiratory exercises if cervical.',
      monthly: 'Full PM&R review with pharmacy reconciliation. Labs Q3 months: CBC, CMP, GFR, vitamin D, calcium, B12, lipids, HbA1c. DEXA annually. Mental health screening. Advance care planning discussion annually.',
    },
    contraindications: [
      'GFR <30 — major medication adjustments required across entire stack',
      'Active pathological fracture — all device use paused except gentle aquatic',
      'QTc prolongation — ECG monitoring with amitriptyline',
      'Delirium/cognitive decline — reduce anticholinergic burden, review all sedating medications',
    ],
    expected_score: 3.8,
  },


  // ════════════════════════════════════════════════════════════════
  // MALE PARAPLEGIA — ~106,002 (35.1%)
  // Peak injury age: ~22.  Second largest quadrant.
  // Biology: higher muscle mass, more preserved motor pools below level,
  //          better FES response, better prognosis overall
  // ════════════════════════════════════════════════════════════════

  {
    id: 'MP-A',
    name: 'Male Paraplegia — Recent Injury',
    quadrant: { sex: 'male', injury: 'paraplegia' },
    tier: 'A',
    population_estimate: 19_100,
    population_pct: '6.3%',
    profile: {
      years_since_injury: '0–5',
      typical_age_range: '18–45',
      neuroplasticity_window: 'HIGHEST IN ANY QUADRANT — paraplegia + male muscle mass + recent injury = maximum FES/tSCS response',
      common_comorbidities: [
        'Neuropathic pain at level (50–60%)',
        'Spasticity (50–65%)',
        'Shoulder overuse onset (wheelchair — begins immediately)',
        'Depression (25–35%)',
        'Neurogenic bowel/bladder',
        'Early bone loss (sublesional)',
      ],
    },
    device_config: {
      STIMULATION: 'transcutaneous_SCS',
      THERAPY: 'locomotor_treadmill',
      NEUROPLASTICITY: 'BDNF_exercise',
      HARDWARE: 'commercial_fes',
    },
    rationale: {
      stimulation: 'tSCS — first-line. In paraplegic patients, more spinal circuitry is intact below the lesion. tSCS activation of lumbosacral circuits has the highest published success rate for enabling voluntary leg movement.',
      therapy: 'Locomotor treadmill with body-weight support. Paraplegia patients can generate more voluntary effort per step → higher quality repetitions → faster motor learning. 2000+ steps/session target.',
      neuroplasticity: 'BDNF via FES cycling aerobic exercise. The tSCS + BDNF stack in recent male paraplegia is the highest-scoring non-surgical combination in the entire solver.',
      hardware: 'Commercial FES for clinical reliability in the acute recovery window.',
    },
    pills: {
      spasticity: [
        { name: 'Baclofen', dose: '5 mg TID, titrate to 20 mg TID', notes: 'Standard titration. Paraplegia often needs lower doses than quadriplegia (fewer affected segments).' },
      ],
      pain: [
        { name: 'Gabapentin', dose: '300–600 mg TID', notes: 'At-level neuropathic pain. First-line. NO OPIATES.' },
        { name: 'Naproxen', dose: '250 mg BID PRN', notes: 'NSAID for musculoskeletal (shoulder onset). Short courses only, max 2 weeks. GI protection with food.' },
      ],
      nutrients: [
        { name: 'Vitamin D3', dose: '2000–4000 IU daily', notes: 'Standard SCI dosing.' },
        { name: 'Calcium citrate', dose: '500 mg BID', notes: 'Sublesional bone preservation.' },
        { name: 'Creatine monohydrate', dose: '5g daily', notes: 'Evidence for muscle preservation and FES response in SCI. No loading phase needed. Well-studied, safe.' },
        { name: 'Omega-3', dose: '2000 mg daily', notes: 'Anti-inflammatory. Cardiovascular.' },
        { name: 'Magnesium glycinate', dose: '400 mg at bedtime', notes: 'Muscle recovery, sleep.' },
      ],
      bowel: [
        { name: 'Docusate sodium', dose: '100 mg BID', notes: 'Neurogenic bowel program.' },
      ],
      bladder: [
        { name: 'Oxybutynin', dose: '5 mg BID', notes: 'If neurogenic detrusor overactivity present.' },
      ],
      mood: [
        { name: 'Sertraline', dose: '50 mg daily', notes: 'If adjustment disorder/depression. Screen proactively.' },
      ],
    },
    schedule: {
      daily: 'FES cycling 30 min (BDNF priming). Standing frame 45–60 min. Sleep 7–9 hr.',
      weekly: 'tSCS + locomotor: 5×/week × 16 weeks, then 4×/week. Upper body strengthening (shoulder protection): 3×/week. Aggressive early rehabilitation — this quadrant has the highest response rate.',
      monthly: 'PM&R review. Labs Q3 months. Shoulder screening annually (prevent overuse before it starts).',
    },
    contraindications: [
      'Unstable thoracolumbar fracture — defer until cleared',
      'Active DVT — defer FES',
      'Below-level autonomic dysreflexia (less common in paraplegia but not absent) — monitor',
    ],
    expected_score: 7.8,
  },

  {
    id: 'MP-B',
    name: 'Male Paraplegia — Mid-Term',
    quadrant: { sex: 'male', injury: 'paraplegia' },
    tier: 'B',
    population_estimate: 50_900,
    population_pct: '16.9%',
    profile: {
      years_since_injury: '5–20',
      typical_age_range: '25–60',
      neuroplasticity_window: 'MODERATE-HIGH — paraplegia retains more response potential at mid-term than quadriplegia',
      common_comorbidities: [
        'Chronic neuropathic pain (65–75%)',
        'Spasticity (60–70%)',
        'Shoulder complex injury (rotator cuff wear, impingement — 40–60%)',
        'Moderate osteoporosis (sublesional)',
        'Cardiovascular risk elevation',
        'Metabolic syndrome (25–35%)',
        'Depression (20–30%)',
      ],
    },
    device_config: {
      STIMULATION: 'transcutaneous_SCS',
      THERAPY: 'VR_gait',
      NEUROPLASTICITY: 'BDNF_exercise',
      HARDWARE: 'commercial_fes',
    },
    rationale: {
      stimulation: 'tSCS remains effective at mid-term for paraplegia. More preserved motor pools means better response even years out.',
      therapy: 'VR gait training — motivation and adherence are the limiting factors at mid-term (not biology). VR increases session engagement and cortical activation. 1200+ reps/session.',
      neuroplasticity: 'BDNF stack. FES cycling before tSCS sessions. The aerobic priming effect is not time-dependent — works at any YSI.',
      hardware: 'Commercial FES — clinic/home. Many mid-term para patients are functionally independent for transfers → home FES cycling is feasible.',
    },
    pills: {
      spasticity: [
        { name: 'Baclofen', dose: '15 mg TID', notes: 'Maintenance dose.' },
        { name: 'Gabapentin', dose: '600 mg TID', notes: 'Dual-use: spasticity + pain.' },
      ],
      pain: [
        { name: 'Pregabalin', dose: '75–150 mg BID', notes: 'If gabapentin-refractory neuropathic pain.' },
        { name: 'Topical diclofenac', dose: 'Shoulders TID PRN', notes: 'Local NSAID for overuse syndrome.' },
      ],
      nutrients: [
        { name: 'Vitamin D3', dose: '4000 IU daily', notes: 'Higher dose at mid-term.' },
        { name: 'Calcium citrate', dose: '500–600 mg BID', notes: 'Bone maintenance.' },
        { name: 'Creatine monohydrate', dose: '5g daily', notes: 'Ongoing muscle preservation.' },
        { name: 'Omega-3', dose: '2000 mg daily', notes: 'Cardiovascular + anti-inflammatory.' },
        { name: 'CoQ10', dose: '200 mg daily', notes: 'If on statins. Mitochondrial support.' },
      ],
      cardiovascular: [
        { name: 'Atorvastatin', dose: '20 mg at bedtime', notes: 'If lipids elevated. SCI cardiovascular risk accelerated.' },
      ],
      bowel: [
        { name: 'Docusate + senna PRN', dose: 'Per bowel program', notes: 'Established routine.' },
      ],
      bladder: [
        { name: 'Mirabegron', dose: '25–50 mg daily', notes: 'If neurogenic bladder present.' },
      ],
      mood: [
        { name: 'Duloxetine', dose: '60 mg daily', notes: 'If pain + mood co-present. Triple benefit: pain, mood, musculoskeletal.' },
      ],
    },
    schedule: {
      daily: 'FES cycling 30–40 min. Sleep 7–9 hr. Shoulder protection exercises daily.',
      weekly: 'tSCS + VR gait: 3–4×/week. Aquatic therapy 1×/week (shoulder relief). Wheelchair sports or adapted exercise 2×/week.',
      monthly: 'PM&R review. Labs Q3 months. Shoulder MRI if symptoms progress. Cardiovascular screening annually.',
    },
    contraindications: [
      'Acute rotator cuff tear — modify transfers, defer upper body loading',
      'Metabolic syndrome uncontrolled — stabilise HbA1c before increasing FES intensity',
    ],
    expected_score: 6.5,
  },

  {
    id: 'MP-C',
    name: 'Male Paraplegia — Long-Term Complex',
    quadrant: { sex: 'male', injury: 'paraplegia' },
    tier: 'C',
    population_estimate: 35_900,
    population_pct: '11.9%',
    profile: {
      years_since_injury: '20+',
      typical_age_range: '42–80',
      neuroplasticity_window: 'LOW-MODERATE — paraplegia retains more late-stage potential than quadriplegia due to preserved motor pools',
      common_comorbidities: [
        'Chronic pain (70–80%)',
        'Bilateral shoulder degeneration (60–70%)',
        'Cardiovascular disease (leading mortality cause)',
        'Type 2 diabetes / metabolic syndrome (30–45%)',
        'Osteoporosis with fracture risk',
        'Depression (25–35%)',
        'Chronic UTIs',
        'Pressure injury history',
      ],
    },
    device_config: {
      STIMULATION: 'FES_cycling',
      THERAPY: 'aquatic_therapy',
      NEUROPLASTICITY: 'sleep_optimization',
      HARDWARE: 'commercial_fes',
    },
    rationale: {
      stimulation: 'FES cycling — cardiovascular and metabolic maintenance. Long-term male para patients have the highest cardiovascular mortality risk in the SCI population. FES cycling is the primary countermeasure.',
      therapy: 'Aquatic therapy — shoulder protection. After 20+ years of wheelchair propulsion, bilateral shoulder degeneration is near-universal. Water-based exercise is the only option for many.',
      neuroplasticity: 'Sleep optimisation. Decades of pain medication, position changes, and nocturia fragment sleep. Restoring sleep architecture is the highest-yield modifiable factor.',
      hardware: 'Commercial FES with clinical oversight. Many long-term para patients are independent for daily living but need clinical support for exercise safety given comorbidities.',
    },
    pills: {
      spasticity: [
        { name: 'Baclofen', dose: '20 mg TID', notes: 'Maintenance. Never abrupt withdrawal.' },
        { name: 'Gabapentin', dose: '800 mg TID', notes: 'Central pain + spasticity.' },
      ],
      pain: [
        { name: 'Duloxetine', dose: '60 mg daily', notes: 'SNRI for pain + mood + musculoskeletal. Triple-duty.' },
        { name: 'Capsaicin 8% patch', dose: 'Q3 months', notes: 'Topical for localised neuropathic zones.' },
        { name: 'Acetaminophen', dose: '650 mg Q6H PRN, max 2g/day', notes: 'Reduced max for polypharmacy.' },
      ],
      nutrients: [
        { name: 'Vitamin D3', dose: '4000 IU daily', notes: 'Maintenance replacement.' },
        { name: 'Calcium citrate', dose: '600 mg BID', notes: 'Bone maintenance.' },
        { name: 'Omega-3', dose: '3000 mg daily', notes: 'Cardiovascular risk is #1 killer in this group.' },
        { name: 'CoQ10', dose: '200 mg daily', notes: 'Cardiovascular + statin support.' },
        { name: 'Protein supplement', dose: '25g daily', notes: 'Muscle and wound healing.' },
        { name: 'Magnesium', dose: '400 mg at bedtime', notes: 'Sleep, bowel, cardiovascular.' },
      ],
      cardiovascular: [
        { name: 'Atorvastatin', dose: '40 mg at bedtime', notes: 'High-intensity for established risk.' },
        { name: 'Low-dose aspirin', dose: '81 mg daily', notes: 'Antiplatelet if CVD risk established.' },
      ],
      metabolic: [
        { name: 'Metformin', dose: '500–1000 mg BID', notes: 'If diabetic / HbA1c ≥6.5%. Check B12 annually.' },
      ],
      bowel: [
        { name: 'Docusate + PEG 3350', dose: 'Per program', notes: 'Consistent timing.' },
      ],
      bladder: [
        { name: 'Mirabegron', dose: '50 mg daily', notes: 'Low anticholinergic burden.' },
      ],
      sleep: [
        { name: 'Melatonin', dose: '1–3 mg at 21:30', notes: 'Circadian support.' },
      ],
      mood: [
        { name: 'Duloxetine', dose: '60 mg daily', notes: 'Already in pain stack.' },
      ],
    },
    schedule: {
      daily: 'Sleep protocol priority. FES cycling 20–30 min. Skin checks. Hydration.',
      weekly: 'Aquatic therapy 2–3×/week. FES cycling 4×/week. Stretching for contracture prevention 3×/week.',
      monthly: 'Full PM&R review with med reconciliation. Labs Q3 months: CBC, CMP, lipids, HbA1c, GFR. Cardiac screening annually. Shoulder imaging if progressive decline.',
    },
    contraindications: [
      'Unstable angina / recent MI — defer FES cycling until cardiac clearance',
      'Active pressure injury — positioning modifications, defer seated exercise',
      'Renal decline — dose adjustments across stack',
    ],
    expected_score: 4.8,
  },


  // ════════════════════════════════════════════════════════════════
  // FEMALE PARAPLEGIA — ~29,898 (9.9%)
  // Peak injury age: ~24 (vehicle) and ~74 (falls — strongest elderly peak)
  // Biology: BEST prognosis quadrant for recent injury (estrogen +
  //          more preserved motor pools), but WORST bone trajectory
  //          post-menopause
  // ════════════════════════════════════════════════════════════════

  {
    id: 'FP-A',
    name: 'Female Paraplegia — Recent Injury',
    quadrant: { sex: 'female', injury: 'paraplegia' },
    tier: 'A',
    population_estimate: 5_400,
    population_pct: '1.8%',
    profile: {
      years_since_injury: '0–5',
      typical_age_range: '20–50',
      neuroplasticity_window: 'HIGHEST COMBINATION — paraplegia preserved circuits + estrogen neuroprotection = best recovery prognosis',
      common_comorbidities: [
        'Neuropathic pain (50–60%)',
        'Spasticity (45–55%)',
        'Depression/PTSD (35–45%)',
        'Neurogenic bowel/bladder',
        'Menstrual disruption',
        'Early bone loss',
      ],
    },
    device_config: {
      STIMULATION: 'transcutaneous_SCS',
      THERAPY: 'locomotor_treadmill',
      NEUROPLASTICITY: 'BDNF_exercise',
      HARDWARE: 'commercial_fes',
    },
    rationale: {
      stimulation: 'tSCS — first-line. Female pre-menopausal paraplegia is the highest-response subgroup in the population matrix. Estrogen-enhanced BDNF receptor sensitivity + more preserved spinal circuits = maximum tSCS efficacy.',
      therapy: 'Locomotor treadmill — aggressive, high-repetition. This subgroup can tolerate and respond to the most intensive protocol. 2000+ steps/session.',
      neuroplasticity: 'BDNF via aerobic FES cycling. The estrogen → BDNF → tSCS stack in recent female para is the single highest-scoring combination in the entire solver for non-surgical protocols.',
      hardware: 'Commercial FES. Clinical reliability for the acute window.',
    },
    pills: {
      spasticity: [
        { name: 'Baclofen', dose: '5 mg TID, titrate to 10–15 mg TID', notes: 'Lower doses typical. Paraplegia + female = less affected muscle mass.' },
      ],
      pain: [
        { name: 'Gabapentin', dose: '300–600 mg TID', notes: 'Neuropathic pain. First-line. NO OPIATES.' },
      ],
      nutrients: [
        { name: 'Vitamin D3', dose: '2000–4000 IU daily', notes: 'SCI deficiency baseline.' },
        { name: 'Calcium citrate', dose: '500 mg BID', notes: 'Bone. Estrogen provides partial but not complete protection.' },
        { name: 'Iron bisglycinate', dose: '25 mg daily if menstruating', notes: 'Check ferritin Q6 months.' },
        { name: 'Folate', dose: '400–800 mcg daily', notes: 'Reproductive age. Neural metabolism.' },
        { name: 'Omega-3', dose: '2000 mg daily', notes: 'Anti-inflammatory, neuroprotective.' },
        { name: 'Magnesium glycinate', dose: '400 mg at bedtime', notes: 'Multi-benefit.' },
      ],
      bowel: [
        { name: 'Docusate sodium', dose: '100 mg BID', notes: 'Neurogenic bowel.' },
      ],
      bladder: [
        { name: 'Oxybutynin', dose: '5 mg BID', notes: 'If neurogenic detrusor overactivity.' },
      ],
      mood: [
        { name: 'Sertraline', dose: '50 mg daily', notes: 'If depression/PTSD diagnosed. Screen proactively — higher prevalence in female SCI.' },
      ],
    },
    schedule: {
      daily: 'FES cycling 30 min (BDNF priming). Standing frame 45–60 min. Sleep 7–9 hr.',
      weekly: 'tSCS + locomotor: 5×/week × 16 weeks, then 4×/week. This is the most intensive protocol — this group can handle it and responds best.',
      monthly: 'PM&R review. Labs Q3 months. Mental health screening at every visit.',
    },
    contraindications: [
      'Pregnancy — defer FES/tSCS. Consult OB/SCI specialist.',
      'Active DVT',
      'Unstable fracture',
    ],
    expected_score: 8.0,
  },

  {
    id: 'FP-B',
    name: 'Female Paraplegia — Mid-Term / Peri-Menopause',
    quadrant: { sex: 'female', injury: 'paraplegia' },
    tier: 'B',
    population_estimate: 14_300,
    population_pct: '4.7%',
    profile: {
      years_since_injury: '5–20',
      typical_age_range: '30–65',
      neuroplasticity_window: 'MODERATE — declining estrogen reduces neuroprotection but paraplegia circuits remain more responsive',
      common_comorbidities: [
        'Chronic pain (60–70%)',
        'Spasticity (55–65%)',
        'ACCELERATED osteoporosis (menopausal + SCI compounding)',
        'Shoulder overuse (45–55%)',
        'Depression (30–40%)',
        'UTIs (50–70%/year)',
        'Cardiovascular risk (post-estrogen)',
        'Metabolic changes',
      ],
    },
    device_config: {
      STIMULATION: 'transcutaneous_SCS',
      THERAPY: 'VR_gait',
      NEUROPLASTICITY: 'BDNF_exercise',
      HARDWARE: 'commercial_fes',
    },
    rationale: {
      stimulation: 'tSCS — still effective at mid-term for paraplegia. More preserved circuitry means better late response than quadriplegia.',
      therapy: 'VR gait training for engagement and motivation. Mid-term adherence is the key limiter. VR provides cortical activation bonus.',
      neuroplasticity: 'BDNF via FES cycling — the aerobic priming effect is time-independent. Combine with aggressive bone loading from FES.',
      hardware: 'Commercial FES — dual-purpose: BDNF priming + bone loading (critical in peri-menopausal female).',
    },
    pills: {
      spasticity: [
        { name: 'Baclofen', dose: '10–15 mg TID', notes: 'Maintenance.' },
        { name: 'Gabapentin', dose: '600 mg TID', notes: 'Pain + spasticity dual-use.' },
      ],
      pain: [
        { name: 'Duloxetine', dose: '60 mg daily', notes: 'SNRI triple-duty: pain + mood + musculoskeletal.' },
      ],
      nutrients: [
        { name: 'Vitamin D3', dose: '4000–5000 IU daily', notes: 'Aggressive. Peri-menopausal bone loss acceleration.' },
        { name: 'Calcium citrate', dose: '600 mg BID', notes: 'Higher dose around menopause.' },
        { name: 'Vitamin K2 (MK-7)', dose: '100–200 mcg daily', notes: 'Calcium direction to bone.' },
        { name: 'Omega-3', dose: '2000 mg daily', notes: 'Cardiovascular + anti-inflammatory.' },
        { name: 'D-mannose', dose: '2g daily', notes: 'UTI prophylaxis.' },
        { name: 'Magnesium', dose: '400 mg at bedtime', notes: 'Multi-benefit.' },
      ],
      bone: [
        { name: 'Alendronate', dose: '70 mg weekly', notes: 'Start at perimenopause. SCI + menopause = compounded fracture risk.' },
      ],
      bladder: [
        { name: 'Mirabegron', dose: '25–50 mg daily', notes: 'Low anticholinergic burden.' },
      ],
      mood: [
        { name: 'Duloxetine', dose: '60 mg daily', notes: 'Already in pain stack.' },
      ],
    },
    schedule: {
      daily: 'FES cycling 30 min. Sleep 7–9 hr. Shoulder exercises.',
      weekly: 'tSCS + VR gait: 3×/week. FES cycling 4×/week. Aquatic 1×/week for shoulder relief and bone-safe exercise.',
      monthly: 'PM&R review. DEXA annually (critical window). Labs Q3 months. Gynaecological screening per schedule.',
    },
    contraindications: [
      'Active fragility fracture — pause weight-bearing',
      'Severe osteoporosis (T-score < -3.5) — reduce FES intensity',
      'HRT coordination — discuss bone protocol with endocrinologist',
    ],
    expected_score: 6.2,
  },

  {
    id: 'FP-C',
    name: 'Female Paraplegia — Long-Term Complex',
    quadrant: { sex: 'female', injury: 'paraplegia' },
    tier: 'C',
    population_estimate: 10_198,
    population_pct: '3.4%',
    profile: {
      years_since_injury: '20+',
      typical_age_range: '45–85',
      neuroplasticity_window: 'LOW — maintenance focus. Quality of life and comorbidity management',
      common_comorbidities: [
        'Severe osteoporosis (highest fracture risk in SCI population)',
        'Chronic pain (75%+)',
        'Bilateral shoulder degeneration',
        'Cardiovascular disease',
        'Depression (35–45%)',
        'Polypharmacy',
        'Chronic UTIs',
        'Pressure injury history',
        'Falls-related secondary injury (elderly onset — many in this tier)',
      ],
    },
    device_config: {
      STIMULATION: 'FES_cycling',
      THERAPY: 'aquatic_therapy',
      NEUROPLASTICITY: 'sleep_optimization',
      HARDWARE: 'commercial_fes',
    },
    rationale: {
      stimulation: 'FES cycling — systemic health maintenance. The primary goals are cardiovascular, metabolic, and bone preservation.',
      therapy: 'Aquatic therapy — the safest movement for this population. Severe osteoporosis, shoulder degeneration, and fall risk (in elderly-onset patients) make water-based exercise the only safe option for many.',
      neuroplasticity: 'Sleep optimisation. Decades of disrupted sleep, polypharmacy sedation, and pain fragment architecture. Restoring sleep is the highest-impact modifiable factor.',
      hardware: 'Commercial FES with clinical supervision. Highest-risk population for adverse events.',
    },
    pills: {
      spasticity: [
        { name: 'Baclofen', dose: '15–20 mg TID', notes: 'Maintenance. Never abrupt withdrawal.' },
        { name: 'Gabapentin', dose: '600 mg TID', notes: 'Renal-adjusted. Central pain.' },
      ],
      pain: [
        { name: 'Pregabalin', dose: '75 mg BID', notes: 'Renal-adjusted in elderly. Monitor cognition.' },
        { name: 'Amitriptyline', dose: '10 mg at bedtime', notes: 'Low-dose for pain + sleep. Extra anticholinergic caution in elderly.' },
        { name: 'Capsaicin 8% patch', dose: 'Q3 months', notes: 'Topical. No systemic burden.' },
      ],
      nutrients: [
        { name: 'Vitamin D3', dose: '4000–5000 IU daily', notes: 'Monitor serum. Toxicity risk with renal decline.' },
        { name: 'Calcium citrate', dose: '600 mg BID', notes: 'Monitor serum calcium.' },
        { name: 'Vitamin K2', dose: '200 mcg daily', notes: 'Calcium direction.' },
        { name: 'Protein supplement', dose: '25g daily', notes: 'Wound healing, muscle.' },
        { name: 'Omega-3', dose: '2000 mg daily', notes: 'Cardiovascular.' },
        { name: 'Zinc', dose: '30 mg daily', notes: 'Wound healing. Monitor copper.' },
      ],
      bone: [
        { name: 'Denosumab', dose: '60 mg SC Q6 months', notes: 'Preferred if GFR declining. Not surgery — injection.' },
      ],
      cardiovascular: [
        { name: 'Atorvastatin', dose: '20 mg at bedtime', notes: 'Adjusted for interactions.' },
      ],
      bowel: [
        { name: 'Docusate + PEG 3350', dose: 'Per program', notes: 'Consistency.' },
      ],
      bladder: [
        { name: 'Mirabegron', dose: '25 mg daily', notes: 'Reduced dose. Minimal anticholinergic.' },
      ],
      sleep: [
        { name: 'Melatonin', dose: '0.5–1 mg at 21:30', notes: 'Low dose. Safe with polypharmacy.' },
      ],
      mood: [
        { name: 'Sertraline', dose: '50 mg daily', notes: 'If indicated. Fewest interactions.' },
      ],
    },
    schedule: {
      daily: 'Sleep protocol priority. FES cycling 15–20 min low intensity. Skin checks BID.',
      weekly: 'Aquatic therapy 2×/week. Gentle seated mobility daily. Respiratory exercises if needed.',
      monthly: 'Full PM&R with pharmacy reconciliation. Labs Q3 months. DEXA annually. Falls risk assessment annually. Advance care planning.',
    },
    contraindications: [
      'GFR <30 — major dose adjustments',
      'Active pathological fracture — aquatic only',
      'Cognitive decline — simplify med stack, review anticholinergics',
      'Polypharmacy >10 medications — mandatory pharmacy reconciliation',
    ],
    expected_score: 4.0,
  },

];


// ── Protocol loader for optimizer ──────────────────────────────────────
function getProtocol(id) {
  return PROTOCOLS.find(p => p.id === id) || null;
}

function getProtocolsByQuadrant(sex, injury) {
  return PROTOCOLS.filter(p =>
    p.quadrant.sex === sex && p.quadrant.injury === injury
  );
}

function getProtocolsByTier(tier) {
  return PROTOCOLS.filter(p => p.tier === tier);
}

function getAllProtocolIds() {
  return PROTOCOLS.map(p => ({ id: p.id, name: p.name, tier: p.tier, population_pct: p.population_pct }));
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { PROTOCOLS, getProtocol, getProtocolsByQuadrant, getProtocolsByTier, getAllProtocolIds };
} else {
  window.SCI_PROTOCOLS = PROTOCOLS;
  window.getProtocol = getProtocol;
  window.getProtocolsByQuadrant = getProtocolsByQuadrant;
  window.getProtocolsByTier = getProtocolsByTier;
}
