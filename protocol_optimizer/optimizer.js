/**
 * ProtocolOptimizer — Spinal Cord Injury Recovery Protocol Optimizer
 * Evaluates 4 protocol variables to maximise ambulatory function score.
 *
 * License: Time License v1.0
 * Not medical advice. Scores are illustrative, not clinical.
 *
 * Variables:
 *   STIMULATION     — type of electrical/magnetic neuromodulation
 *   THERAPY         — rehabilitation therapy approach
 *   NEUROPLASTICITY — molecular/behavioural plasticity enhancement
 *   HARDWARE        — equipment accessibility tier
 *
 * Objective: maximise estimateAmbulatoryScore() (0–10 WISCI-II equivalent)
 *
 * Usage (browser):  window.ProtocolOptimizer
 * Usage (Node.js):  const ProtocolOptimizer = require('./optimizer.js')
 */

const DOMAINS = {
  STIMULATION: [
    {
      id: 'epidural_SCS',
      label: 'Epidural SCS',
      info: 'Implanted posterior epidural array T11–L1. Spatiotemporal patterns enable voluntary movement in complete SCI.',
      invasive: true,
      requires_surgery: true,
      operator_level: 'neurosurgeon',
      baseline_score: 9.5,
    },
    {
      id: 'transcutaneous_SCS',
      label: 'Transcutaneous SCS',
      info: 'Non-invasive surface electrode stimulation. Activates posterior spinal circuits without surgery.',
      invasive: false,
      requires_surgery: false,
      operator_level: 'trained_pt',
      baseline_score: 6.5,
    },
    {
      id: 'FES_cycling',
      label: 'FES Cycling',
      info: 'Coordinated multi-channel muscle stimulation in cycling pattern. Primary source of BDNF upregulation and cardiovascular exercise.',
      invasive: false,
      requires_surgery: false,
      operator_level: 'self_or_pt',
      baseline_score: 5.5,
    },
    {
      id: 'rTMS',
      label: 'rTMS',
      info: 'Repetitive transcranial magnetic stimulation targeting injured motor cortex. Cortical reorganisation above injury level.',
      invasive: false,
      requires_surgery: false,
      operator_level: 'trained_operator',
      baseline_score: 4.5,
    },
  ],

  THERAPY: [
    {
      id: 'locomotor_treadmill',
      label: 'Locomotor / BWSTT',
      info: 'Body-weight supported treadmill training. Repetitive stepping with manual facilitation. Core of all landmark trials.',
      intensity: 'high',
      repetitions_per_session: 2000,
      plasticity_signal: 'high',
    },
    {
      id: 'VR_gait',
      label: 'VR Gait Training',
      info: 'Virtual reality environments for gait feedback and cortical engagement. Increases adherence and cortical reorganisation signal.',
      intensity: 'moderate',
      repetitions_per_session: 1200,
      plasticity_signal: 'moderate',
    },
    {
      id: 'aquatic_therapy',
      label: 'Aquatic Therapy',
      info: 'Water buoyancy as adjustable body-weight support. Enables early mobility, reduces spasticity.',
      intensity: 'moderate',
      repetitions_per_session: 800,
      plasticity_signal: 'moderate',
    },
    {
      id: 'exoskeleton',
      label: 'Robotic Exoskeleton',
      info: 'Powered exoskeleton-assisted walking. High repetition count. Highest access barrier.',
      intensity: 'high',
      repetitions_per_session: 2500,
      plasticity_signal: 'high',
    },
  ],

  NEUROPLASTICITY: [
    {
      id: 'BDNF_exercise',
      label: 'BDNF via Aerobic Exercise',
      info: 'High-intensity aerobic (FES cycling or arm crank) immediately before stimulation. 2–3× BDNF upregulation verified.',
      mechanism: 'BDNF_upregulation',
      evidence: 'strong',
      stacks_with_stimulation: true,
    },
    {
      id: 'repetitive_task_training',
      label: 'Repetitive Task Training',
      info: '1000+ repetitions per session. Hebbian plasticity: volume drives long-term potentiation in surviving circuits.',
      mechanism: 'LTP',
      evidence: 'strong',
      stacks_with_stimulation: true,
    },
    {
      id: 'sleep_optimization',
      label: 'Sleep Optimisation',
      info: 'Slow-wave sleep consolidates motor memory from rehabilitation sessions. 7–9 hr, consistent schedule, 18–20°C.',
      mechanism: 'memory_consolidation',
      evidence: 'strong',
      stacks_with_stimulation: false,
    },
    {
      id: 'sensory_enrichment',
      label: 'Sensory Enrichment',
      info: 'Varied textures, surfaces, proprioceptive loads during therapy. Diversifies spinal sensory circuit training signal.',
      mechanism: 'sensory_diversity',
      evidence: 'preliminary',
      stacks_with_stimulation: true,
    },
  ],

  HARDWARE: [
    {
      id: 'implanted_medtronic',
      label: 'Implanted Medtronic',
      info: 'Medtronic Intellis or Restore platform. Requires neurosurgery. Highest efficacy for eSCS.',
      cost_usd: 60000,
      access: 'clinical_only',
      surgery_required: true,
      diy_possible: false,
    },
    {
      id: 'commercial_fes',
      label: 'Commercial FES (RT300/Rehamove)',
      info: 'Restorative Therapies RT300 or Hasomed Rehamove. Clinical-grade. FDA-cleared. $8k–$15k.',
      cost_usd: 12000,
      access: 'clinic_or_home',
      surgery_required: false,
      diy_possible: false,
    },
    {
      id: 'open_source_stim',
      label: 'Open-Source Stimulator',
      info: 'Arduino-based tSCS or FES cycling builds. Community verified. ~$200–$2000. Requires technical setup.',
      cost_usd: 1000,
      access: 'home',
      surgery_required: false,
      diy_possible: true,
    },
    {
      id: 'exoskeleton_suit',
      label: 'Exoskeleton Suit',
      info: 'Commercial powered exoskeleton (Ekso, ReWalk, Lokomat). High repetition count but $30k–$150k and clinic-only.',
      cost_usd: 80000,
      access: 'clinic_only',
      surgery_required: false,
      diy_possible: false,
    },
  ],
};

/**
 * COMPATIBILITY RULES
 * Each rule is a function (assignment) → boolean.
 * false = this combination fails the feasibility check.
 */
const CLAUSES = [
  {
    name: 'eSCS requires implanted hardware',
    description: 'Epidural SCS cannot function without an implanted electrode array. Hardware must be implanted_medtronic or equivalent.',
    check: (a) =>
      a.STIMULATION.id !== 'epidural_SCS' ||
      a.HARDWARE.id === 'implanted_medtronic',
  },
  {
    name: 'rTMS requires trained operator — incompatible with DIY home setting',
    description: 'rTMS devices require trained clinical operators. Open-source DIY hardware does not include a TMS coil.',
    check: (a) =>
      a.STIMULATION.id !== 'rTMS' ||
      a.HARDWARE.id !== 'open_source_stim',
  },
  {
    name: 'Exoskeleton therapy requires clinic hardware',
    description: 'Robotic exoskeleton therapy requires commercial exoskeleton hardware accessed in a clinic.',
    check: (a) =>
      a.THERAPY.id !== 'exoskeleton' ||
      a.HARDWARE.id === 'exoskeleton_suit',
  },
  {
    name: 'FES cycling requires FES hardware (commercial or DIY)',
    description: 'FES cycling stimulation requires dedicated FES hardware. Implanted Medtronic or exoskeleton suit alone do not provide FES cycling.',
    check: (a) =>
      a.STIMULATION.id !== 'FES_cycling' ||
      (a.HARDWARE.id === 'commercial_fes' || a.HARDWARE.id === 'open_source_stim'),
  },
  {
    name: 'Sleep optimisation always compatible (no hardware dependency)',
    description: 'Sleep optimisation is a lifestyle protocol with no hardware requirement.',
    check: (_a) => true,
  },
  {
    name: 'BDNF exercise requires FES or other aerobic capacity',
    description: 'BDNF upregulation via exercise requires that a FES cycling or active aerobic therapy be present to generate the aerobic stimulus.',
    check: (a) =>
      a.NEUROPLASTICITY.id !== 'BDNF_exercise' ||
      (a.STIMULATION.id === 'FES_cycling' ||
        a.THERAPY.id === 'locomotor_treadmill' ||
        a.THERAPY.id === 'exoskeleton'),
  },
  {
    name: 'High-plasticity stimulation stacks with high-repetition therapies',
    description: 'eSCS and tSCS achieve peak outcomes when combined with high-repetition therapies (locomotor treadmill or exoskeleton). Lower repetition therapies with invasive hardware are a resource mismatch.',
    check: (a) =>
      !(
        (a.STIMULATION.id === 'epidural_SCS' || a.STIMULATION.id === 'transcutaneous_SCS') &&
        a.THERAPY.id === 'aquatic_therapy' &&
        a.NEUROPLASTICITY.id !== 'BDNF_exercise'
      ),
  },
];

/**
 * Estimate ambulatory function score (0–10, WISCI-II equivalent)
 * based on selection compatibility quality, not just feasibility.
 */
function estimateAmbulatoryScore(assignment) {
  const s = assignment.STIMULATION;
  const t = assignment.THERAPY;
  const n = assignment.NEUROPLASTICITY;

  let score = s.baseline_score;

  // Therapy repetition bonus
  const repFactor = t.repetitions_per_session / 2500;
  score *= (0.7 + 0.3 * repFactor);

  // High-plasticity signal from therapy
  if (t.plasticity_signal === 'high') score += 0.5;
  else if (t.plasticity_signal === 'moderate') score += 0.2;

  // Neuroplasticity bonus
  if (n.evidence === 'strong' && n.stacks_with_stimulation) score += 0.6;
  else if (n.evidence === 'strong') score += 0.4;
  else if (n.evidence === 'moderate') score += 0.2;

  // BDNF stack bonus (multiplicative)
  if (n.id === 'BDNF_exercise' && (
    assignment.STIMULATION.id === 'FES_cycling' ||
    assignment.STIMULATION.id === 'transcutaneous_SCS' ||
    assignment.STIMULATION.id === 'epidural_SCS'
  )) score += 0.7;

  // Sleep consolidation always adds
  if (n.id === 'sleep_optimization') score += 0.3;

  return Math.min(10, parseFloat(score.toFixed(2)));
}

class ProtocolOptimizer {
  constructor() {
    this.domains = DOMAINS;
    this.rules = CLAUSES;
  }

  _checkRules(assignment) {
    return CLAUSES.every((c) => c.check(assignment));
  }

  solve() {
    const results = [];
    for (const S of DOMAINS.STIMULATION) {
      for (const T of DOMAINS.THERAPY) {
        for (const N of DOMAINS.NEUROPLASTICITY) {
          for (const H of DOMAINS.HARDWARE) {
            const assignment = {
              STIMULATION: S,
              THERAPY: T,
              NEUROPLASTICITY: N,
              HARDWARE: H,
            };
            if (!this._checkRules(assignment)) continue;
            const score = estimateAmbulatoryScore(assignment);
            const violated = CLAUSES.filter((c) => !c.check(assignment)).map((c) => c.name);
            results.push({ assignment, score, feasible: true, violated });
          }
        }
      }
    }
    return results.sort((a, b) => b.score - a.score);
  }

  optimal() {
    const r = this.solve();
    return r.length ? r[0] : null;
  }

  getDomains() { return DOMAINS; }
  getRules() { return CLAUSES; }
  allCombinations() { return 4 * 4 * 4 * 4; }
  infeasible() { return this.allCombinations() - this.solve().length; }
}

// Export for both browser and Node.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ProtocolOptimizer, DOMAINS, CLAUSES, estimateAmbulatoryScore };
} else {
  window.ProtocolOptimizer = ProtocolOptimizer;
  window.PROTOCOL_OPTIMIZER_DOMAINS = DOMAINS;
  window.PROTOCOL_OPTIMIZER_RULES = CLAUSES;
}
