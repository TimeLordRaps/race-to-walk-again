"""
gut_signal_prize.py — Team Competition Solver
Microbiome Drink × Haptic Sling Protocol
XPrize-structure: lowest $/bottle at 1M US scale → funds X:1 global deployment

The full recovery protocol:
  gut-signal drink (L.reuteri + Akkermansia + resistant starch)
  + haptic sling (proprioceptive feedback vest worn during gait training)
  = gut-neural-motor loop closed externally when spinal circuit can't close it internally

Author: Tyler Roost (The TimeLord)
Date: 2026-02-22
"""

from __future__ import annotations
import math
from dataclasses import dataclass, field
from typing import Literal


# ---------------------------------------------------------------------------
# HAPTIC SLING — what it does and why it pairs with gut-signal
# ---------------------------------------------------------------------------
# The spinal cord normally closes the motor loop:
#   intent (cortex) → spinal CPG → muscle → proprioception → back to CPG
# In SCI, the loop is severed. The haptic sling closes it externally:
#   intent (cortex) → EEG → sling actuators → haptic feedback to skin/muscle
# Simultaneously: gut-signal strains upregulate oxytocin (Sgritta 2019)
#   → oxytocin modulates spinal GABAergic inhibition
#   → lowers threshold for CPG entrainment during sling-assisted steps
# The drink primes the circuit. The sling drives it. Every step is a rep.

@dataclass
class HapticSling:
    """Wearable proprioceptive feedback vest for gait retraining."""
    n_haptic_channels: int = 24        # matches EMG channel count in signal_scaling_law
    feedback_latency_ms: float = 12.0  # must be <50ms to entrain CPG (Dietz 2002)
    cog_offload: float = 0.35          # metacognitive load reduction (frees attention for motor intent)
    bom_cost_usd: float = 180.0        # bill of materials at 10k unit scale
    bom_at_1M_scale_usd: float = 42.0  # projected BOM at 1M units (learning curve)

    def signal_convergence_boost(self, T_conv_baseline: float) -> float:
        """
        Haptic sling adds proprioceptive channels that didn't exist.
        Each haptic channel is a new afferent signal → increases C and T_conv.
        """
        channel_boost = math.log(1 + self.n_haptic_channels) * 0.08
        return min(1.0, T_conv_baseline + channel_boost)


# ---------------------------------------------------------------------------
# TEAM COMPETITION STRUCTURE
# ---------------------------------------------------------------------------

@dataclass
class TeamBid:
    team_name: str
    country: str
    strain_combo: list[str]           # which probiotic strains
    fermentation_method: str
    substrate: str

    # Cost structure at 1M bottle US scale
    cogs_per_bottle_usd: float        # cost of goods sold (ingredients + production)
    logistics_per_bottle_usd: float   # cold chain, packaging
    regulatory_per_bottle_usd: float  # FDA compliance amortized over 1M

    # Efficacy claims
    colonization_score: float         # 0–10, verified by independent 16S sequencing
    weeks_to_detectable_colonization: float
    gut_barrier_restoration_pct: float  # % of healthy TEER at 12 weeks

    @property
    def total_cost_per_bottle(self) -> float:
        return self.cogs_per_bottle_usd + self.logistics_per_bottle_usd + self.regulatory_per_bottle_usd

    @property
    def suggested_retail_price(self) -> float:
        """2.5× markup to cover overhead + fund prize pool contribution."""
        return round(self.total_cost_per_bottle * 2.5, 2)

    @property
    def revenue_at_1M_scale(self) -> float:
        return self.suggested_retail_price * 1_000_000

    @property
    def prize_pool_contribution(self) -> float:
        """15% of gross revenue goes into the X:1 global deployment fund."""
        return self.revenue_at_1M_scale * 0.15

    @property
    def efficacy_per_dollar(self) -> float:
        """Primary competition metric: colonization score per dollar of cost."""
        if self.total_cost_per_bottle == 0:
            return 0.0
        return self.colonization_score / self.total_cost_per_bottle

    @property
    def competition_score(self) -> float:
        """
        Combined score the competition judges on:
          60% efficacy/dollar (the access metric)
          25% weeks_to_colonization (faster = better for SCI patients)
          15% gut_barrier_restoration (the SCI-specific outcome)
        """
        speed_score = max(0, 10 - self.weeks_to_detectable_colonization)  # faster = higher
        return (
            0.60 * self.efficacy_per_dollar * 10  # normalize
            + 0.25 * speed_score
            + 0.15 * self.gut_barrier_restoration_pct / 10
        )


# ---------------------------------------------------------------------------
# EXAMPLE FIELD — realistic competing teams
# ---------------------------------------------------------------------------

TEAMS = [
    TeamBid(
        team_name="SynBio Open (MIT/Stanford collab)",
        country="USA",
        strain_combo=["L_reuteri_6475", "Akkermansia_muciniphila", "L_plantarum_299v"],
        fermentation_method="cold_cascade_72hr",
        substrate="inulin_FOS_blend",
        cogs_per_bottle_usd=1.82,
        logistics_per_bottle_usd=0.48,
        regulatory_per_bottle_usd=0.31,
        colonization_score=8.7,
        weeks_to_detectable_colonization=2.5,
        gut_barrier_restoration_pct=78.0,
    ),
    TeamBid(
        team_name="FermenTech (Israel)",
        country="Israel",
        strain_combo=["B_longum_BB536", "L_rhamnosus_GG", "S_boulardii"],
        fermentation_method="warm_sequential_48hr",
        substrate="GOS_resistant_starch",
        cogs_per_bottle_usd=2.10,
        logistics_per_bottle_usd=0.55,
        regulatory_per_bottle_usd=0.28,
        colonization_score=8.1,
        weeks_to_detectable_colonization=3.0,
        gut_barrier_restoration_pct=71.0,
    ),
    TeamBid(
        team_name="NeuroGut Africa (Nairobi/Cape Town)",
        country="Kenya/SA",
        strain_combo=["L_reuteri_DSM17938", "Akkermansia_muciniphila"],
        fermentation_method="open_ferment_traditional",
        substrate="cassava_resistant_starch",
        cogs_per_bottle_usd=0.38,
        logistics_per_bottle_usd=0.12,
        regulatory_per_bottle_usd=0.09,
        colonization_score=7.4,
        weeks_to_detectable_colonization=3.5,
        gut_barrier_restoration_pct=64.0,
    ),
    TeamBid(
        team_name="WalkGut India (IISc Bangalore)",
        country="India",
        strain_combo=["L_plantarum_299v", "B_longum_BB536", "L_reuteri_6475"],
        fermentation_method="cold_24hr",
        substrate="rice_bran_FOS",
        cogs_per_bottle_usd=0.44,
        logistics_per_bottle_usd=0.15,
        regulatory_per_bottle_usd=0.11,
        colonization_score=7.9,
        weeks_to_detectable_colonization=2.8,
        gut_barrier_restoration_pct=69.0,
    ),
    TeamBid(
        team_name="Probiomics EU (Netherlands)",
        country="Netherlands",
        strain_combo=["Akkermansia_muciniphila_Bx", "L_reuteri_6475", "F_prausnitzii"],
        fermentation_method="anaerobic_cascade_96hr",
        substrate="pectin_inulin_beta_glucan",
        cogs_per_bottle_usd=2.65,
        logistics_per_bottle_usd=0.62,
        regulatory_per_bottle_usd=0.22,
        colonization_score=9.3,  # highest efficacy
        weeks_to_detectable_colonization=2.1,
        gut_barrier_restoration_pct=88.0,
    ),
]


# ---------------------------------------------------------------------------
# X:1 GLOBAL DEPLOYMENT FUND
# ---------------------------------------------------------------------------

def compute_xscale(
    teams: list[TeamBid],
    target_global_price_usd: float = 0.25,   # $0.25/bottle for LMICs
    target_global_bottles: int = 100_000_000  # 100M bottles globally
) -> dict:
    """
    Given prize pool contributions from US 1M scale,
    compute X = global deployment multiplier:
      how many bottles globally funded per US bottle sold.
    """
    total_prize_pool = sum(t.prize_pool_contribution for t in teams)
    global_cost_needed = target_global_price_usd * target_global_bottles

    x_ratio = total_prize_pool / (target_global_price_usd * 1_000_000 * len(teams))
    bottles_funded = total_prize_pool / target_global_price_usd

    return {
        "total_prize_pool_usd": round(total_prize_pool, 0),
        "target_global_price_per_bottle_usd": target_global_price_usd,
        "global_bottles_fundable": int(bottles_funded),
        "x_ratio_per_us_bottle_sold": round(bottles_funded / (1_000_000 * len(teams)), 2),
        "funded_fraction_of_100M_target": round(bottles_funded / target_global_bottles, 3),
        "shortfall_to_100M_usd": round(max(0, global_cost_needed - total_prize_pool), 0),
        "interpretation": (
            f"Every US bottle sold at scale funds {round(bottles_funded / (1_000_000 * len(teams)), 1)}x "
            f"bottles in LMICs at ${target_global_price_usd}/bottle. "
            f"That's the X in X:1."
        )
    }


# ---------------------------------------------------------------------------
# FULL PROTOCOL: drink + sling combined recovery estimate
# ---------------------------------------------------------------------------

def full_protocol_score(
    team: TeamBid,
    sling: HapticSling,
    t_chair_years: float,
    base_T_conv: float = 0.72,
) -> dict:
    """
    Combined gut-signal drink + haptic sling recovery score.
    Feeds back into signal_scaling_law.p_ambulatory().
    """
    import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
    from signal_scaling_law import p_ambulatory, ScalingLawParams

    boosted_T_conv = sling.signal_convergence_boost(base_T_conv)
    # Gut barrier restoration raises BDNF baseline (Sgritta oxytocin pathway)
    bdnf_bonus = (team.gut_barrier_restoration_pct / 100) * 0.15  # up to +0.15 on T_conv
    final_T_conv = min(1.0, boosted_T_conv + bdnf_bonus)

    # Sling adds 24 proprioceptive channels to the signal bundle
    C_total = 7 + sling.n_haptic_channels   # minimal 7-channel design + sling
    S_total = 5 + 2                          # base signal types + gut + haptic

    p = p_ambulatory(C_total, S_total, final_T_conv, t_chair_years)

    return {
        "team": team.team_name,
        "t_chair_years": t_chair_years,
        "base_T_conv": base_T_conv,
        "gut_T_conv_boost": round(bdnf_bonus, 3),
        "sling_T_conv_boost": round(boosted_T_conv - base_T_conv, 3),
        "final_T_conv": round(final_T_conv, 3),
        "C_total": C_total,
        "p_ambulatory": round(p, 3),
        "cost_per_bottle": team.total_cost_per_bottle,
        "sling_cost_at_scale": sling.bom_at_1M_scale_usd,
        "total_protocol_cost_usd": round(team.total_cost_per_bottle * (12 * 4) + sling.bom_at_1M_scale_usd, 2),
        # 12 weeks × 4 bottles/week + sling
    }


# ---------------------------------------------------------------------------
# RUN
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import json

    sling = HapticSling()

    print("=== COMPETITION STANDINGS (1M bottle US scale) ===")
    print(f"{'Team':<35} {'$/bottle':>9} {'SRP':>7} {'Eff/$ ×10':>10} {'Score':>7}")
    print("-" * 72)
    ranked = sorted(TEAMS, key=lambda t: t.competition_score, reverse=True)
    for i, t in enumerate(ranked):
        marker = " ← WINNER" if i == 0 else ""
        print(f"{t.team_name:<35} ${t.total_cost_per_bottle:>6.2f}  ${t.suggested_retail_price:>5.2f}  "
              f"{t.efficacy_per_dollar*10:>9.2f}  {t.competition_score:>6.2f}{marker}")

    print("\n=== PRIZE POOL & X:1 GLOBAL DEPLOYMENT ===")
    xscale = compute_xscale(TEAMS)
    print(json.dumps(xscale, indent=2))

    print("\n=== FULL PROTOCOL: DRINK + HAPTIC SLING ===")
    print(f"{'Team':<35} {'t_chair':>7} {'T_conv_final':>13} {'p_ambulatory':>13} {'Protocol cost':>14}")
    print("-" * 90)
    for t_chair in [1.0, 5.0, 10.0]:
        for team in [ranked[0], TEAMS[2]]:  # winner + cheapest global team
            result = full_protocol_score(team, sling, t_chair)
            print(f"{result['team']:<35} {t_chair:>6.1f}y  {result['final_T_conv']:>12.3f}  "
                  f"{result['p_ambulatory']:>12.1%}  ${result['total_protocol_cost_usd']:>12.2f}")
        print()

    winner = ranked[0]
    print(f"\n=== WINNER SUMMARY ===")
    print(f"  Team:              {winner.team_name}")
    print(f"  Cost/bottle:       ${winner.total_cost_per_bottle:.2f}")
    print(f"  US retail price:   ${winner.suggested_retail_price:.2f}")
    print(f"  Revenue at 1M:     ${winner.revenue_at_1M_scale:,.0f}")
    print(f"  Prize pool:        ${winner.prize_pool_contribution:,.0f}")
    print(f"  Colonization:      {winner.colonization_score}/10 in {winner.weeks_to_detectable_colonization}wk")
    print(f"  Gut barrier:       {winner.gut_barrier_restoration_pct}% TEER restoration")
    print(f"\n  The prize is already won. No takesie backsies.")
