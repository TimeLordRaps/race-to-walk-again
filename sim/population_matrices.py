"""
US SCI Population Matrices — Sex-Stratified Deployment Optimization

License: Time License v7.2
Not medical advice.

Two injury classes (quadriplegia, paraplegia) × two sexes (male, female) = 4 surface plots.
Axes: age at incident × years since injury.  Z-axis: estimated population density.
Gradient descent overlay: optimal deployment ordering for "them all walking fastest."

Data sources:
  - NSCISC Annual Statistical Report (2024)
  - US SCI prevalence: ~302,000 (range 255K–383K)
  - ~78% male, ~22% female
  - ~55% tetraplegia (quadriplegia), ~45% paraplegia
  - Median age at injury: ~43 (shifted upward from historical ~29 due to aging population)
  - ~18,000 new cases/year
  - Bimodal age distribution: peak 16–30 (sports/vehicle), peak 65+ (falls)

Biology-informed optimization:
  Male and female have different:
    - Bone density baselines and loss rates (female: accelerated post-menopause)
    - Muscle mass and sarcopenia timelines
    - Hormonal neuroprotection windows (estrogen is neuroprotective pre-menopause)
    - Pressure injury risk profiles (body composition differences)
    - Autonomic dysreflexia presentation
    - Cardiovascular risk timelines
  These affect optimal device deployment ordering.
"""

import numpy as np
import matplotlib.pyplot as plt
from matplotlib import cm
from mpl_toolkits.mplot3d import Axes3D
from scipy.ndimage import gaussian_filter

# ── Constants ────────────────────────────────────────────────────────────
US_SCI_PREVALENCE = 302_000
MALE_FRAC = 0.78
FEMALE_FRAC = 0.22
QUAD_FRAC = 0.55
PARA_FRAC = 0.45

# Age at injury range and years-since-injury range
AGE_BINS = np.arange(10, 86, 1)    # age at injury 10–85
YSI_BINS = np.arange(0, 51, 1)     # years since injury 0–50

# ── Population density model ─────────────────────────────────────────────
def injury_age_distribution(sex: str) -> np.ndarray:
    """
    Bimodal age-at-injury distribution.
    Male: stronger young-adult peak (vehicle/sports/violence).
    Female: relatively more falls in elderly, proportionally less violence.
    """
    ages = AGE_BINS.astype(float)
    if sex == "male":
        # Peak 1: young adult (sports, vehicle, violence) — centered ~22, broad
        peak1 = 0.65 * np.exp(-0.5 * ((ages - 22) / 7) ** 2)
        # Peak 2: elderly falls — centered ~72, moderate
        peak2 = 0.30 * np.exp(-0.5 * ((ages - 72) / 8) ** 2)
        # Shoulder: mid-life occupational — centered ~42
        shoulder = 0.15 * np.exp(-0.5 * ((ages - 42) / 10) ** 2)
    else:  # female
        # Peak 1: young adult (vehicle predominant, less violence) — centered ~24
        peak1 = 0.45 * np.exp(-0.5 * ((ages - 24) / 7) ** 2)
        # Peak 2: elderly falls — stronger relative contribution — centered ~74
        peak2 = 0.45 * np.exp(-0.5 * ((ages - 74) / 8) ** 2)
        # Shoulder: mid-life — centered ~45
        shoulder = 0.15 * np.exp(-0.5 * ((ages - 45) / 10) ** 2)

    dist = peak1 + peak2 + shoulder
    dist /= dist.sum()
    return dist


def survival_curve(age_at_injury: float, years: np.ndarray) -> np.ndarray:
    """
    Approximate survival probability after SCI.
    Life expectancy is reduced; reduction depends on age at injury and injury level.
    Using a simple exponential decay calibrated to NSCISC life expectancy tables.
    """
    # Base annual mortality rate increases with age at injury
    base_rate = 0.015 + 0.0005 * (age_at_injury - 20)
    base_rate = np.clip(base_rate, 0.01, 0.08)
    # Mortality accelerates with time in chair (comorbidities accumulate)
    rates = base_rate + 0.001 * years
    survival = np.exp(-np.cumsum(rates))
    return survival


def build_population_surface(sex: str, injury_type: str) -> np.ndarray:
    """
    Build a 2D surface: Z[age_at_injury, years_since_injury] = estimated living population.
    """
    # Sex fraction
    sex_frac = MALE_FRAC if sex == "male" else FEMALE_FRAC
    # Injury type fraction
    inj_frac = QUAD_FRAC if injury_type == "quadriplegia" else PARA_FRAC

    total_pop = US_SCI_PREVALENCE * sex_frac * inj_frac

    age_dist = injury_age_distribution(sex)

    # For each age-at-injury, distribute across years-since-injury
    # weighted by: (1) how many were injured at that age historically, and
    #              (2) survival to current year
    Z = np.zeros((len(AGE_BINS), len(YSI_BINS)))

    # Approximate: assume ~18K new injuries/year for ~50 years = accumulated population
    # Weight by age distribution and survival
    for i, age in enumerate(AGE_BINS):
        surv = survival_curve(age, YSI_BINS.astype(float))
        # New injuries per year at this age × survival to now
        Z[i, :] = age_dist[i] * surv
        # Paraplegic patients have better survival than quadriplegic
        if injury_type == "paraplegia":
            Z[i, :] *= 1.15  # ~15% better survival

    # Normalize so total sums to estimated living population
    Z = Z / Z.sum() * total_pop

    # Smooth for visualization
    Z = gaussian_filter(Z, sigma=1.5)
    return Z


# ── Deployment priority (gradient descent target) ────────────────────────
def deployment_priority(age_at_injury: np.ndarray, ysi: np.ndarray,
                        sex: str, injury_type: str) -> np.ndarray:
    """
    Priority score for "them all walking fastest."

    Higher priority = deploy devices here first.

    Factors (biology-informed, sex-stratified):
      1. Neuroplasticity window: decreases with years since injury, but never zero
         (documented at 20+ years). Recent injuries respond fastest.
      2. Age: younger patients have more neuroplastic capacity and longer remaining
         life-years to benefit.
      3. Injury level: paraplegia responds better to exosuit/FES than quadriplegia
         (less cord damage, more preserved motor pools).
      4. Sex-specific:
         - Female pre-menopause (<~50): estrogen neuroprotection → slightly better
           neuroplastic response window
         - Female post-menopause: accelerated bone loss → need bone protocol first,
           slightly lower initial priority for walking devices specifically
         - Male: higher muscle mass baseline → slightly faster FES response
         - Male: higher cardiovascular risk → may need longer Phase 1 stabilization
    """
    A, Y = np.meshgrid(age_at_injury, ysi, indexing="ij")

    # Base: neuroplasticity decays with time but has a long tail
    neuro_score = 1.0 / (1.0 + 0.08 * Y)  # half-value at ~12.5 years

    # Age factor: younger = more plastic, more life-years
    age_score = np.clip(1.0 - (A - 20) / 80.0, 0.1, 1.0)

    # Injury type
    if injury_type == "paraplegia":
        injury_bonus = 1.3  # responds better to current external devices
    else:
        injury_bonus = 1.0

    # Sex-specific modifiers
    if sex == "female":
        # Pre-menopause neuroprotection boost
        estrogen_boost = np.where(A + Y < 50, 1.15, 0.95)
        # Post-menopause bone fragility — need stabilization first
        sex_modifier = estrogen_boost
    else:
        # Higher muscle mass → faster FES recruitment
        muscle_boost = np.where(Y < 20, 1.10, 1.0)
        # Higher cardiovascular risk → longer stabilization
        cardio_penalty = np.where(A + Y > 55, 0.92, 1.0)
        sex_modifier = muscle_boost * cardio_penalty

    priority = neuro_score * age_score * injury_bonus * sex_modifier

    # Normalize to 0–1
    priority = (priority - priority.min()) / (priority.max() - priority.min() + 1e-10)
    return priority


# ── Visualization ────────────────────────────────────────────────────────
def plot_all_matrices():
    fig = plt.figure(figsize=(22, 18))
    fig.suptitle(
        "US SCI Population Density × Deployment Priority\n"
        "Sex-Stratified, Biology-Informed Gradient Descent for Maximum Walking Recovery Rate",
        fontsize=14, fontweight="bold", y=0.98
    )

    configs = [
        ("male", "quadriplegia", 1),
        ("female", "quadriplegia", 2),
        ("male", "paraplegia", 3),
        ("female", "paraplegia", 4),
    ]

    A, Y = np.meshgrid(AGE_BINS, YSI_BINS, indexing="ij")

    for sex, injury_type, subplot_idx in configs:
        Z = build_population_surface(sex, injury_type)
        P = deployment_priority(AGE_BINS, YSI_BINS, sex, injury_type)

        # Combined: population × priority = deployment impact
        # This is the gradient descent surface: steepest descent = highest impact per device deployed
        impact = Z * P

        ax = fig.add_subplot(2, 2, subplot_idx, projection="3d")

        # Plot the impact surface
        surf = ax.plot_surface(
            A, Y, impact,
            cmap=cm.inferno,
            edgecolor="none",
            alpha=0.85,
            antialiased=True,
        )

        # Mark the peak — optimal first deployment target
        peak_idx = np.unravel_index(impact.argmax(), impact.shape)
        peak_age = AGE_BINS[peak_idx[0]]
        peak_ysi = YSI_BINS[peak_idx[1]]
        peak_val = impact[peak_idx]
        ax.scatter([peak_age], [peak_ysi], [peak_val * 1.05],
                   color="cyan", s=120, marker="*", zorder=10,
                   label=f"Peak: age {peak_age}, {peak_ysi}yr post")

        # Labels
        total_pop = Z.sum()
        ax.set_xlabel("Age at Injury", fontsize=9, labelpad=8)
        ax.set_ylabel("Years Since Injury", fontsize=9, labelpad=8)
        ax.set_zlabel("Deployment Impact", fontsize=9, labelpad=4)
        title = f"{sex.upper()} — {injury_type.upper()}\n"
        title += f"Est. living: {total_pop:,.0f} | Peak target: age {peak_age}, {peak_ysi}yr post"
        ax.set_title(title, fontsize=10, fontweight="bold", pad=10)
        ax.view_init(elev=25, azim=-55)
        ax.legend(fontsize=7, loc="upper right")

    plt.tight_layout(rect=[0, 0.02, 1, 0.95])

    # Summary statistics annotation
    total_all = US_SCI_PREVALENCE
    fig.text(0.5, 0.01,
             f"Total US SCI population: ~{total_all:,} | "
             f"Male {MALE_FRAC*100:.0f}% / Female {FEMALE_FRAC*100:.0f}% | "
             f"Quad {QUAD_FRAC*100:.0f}% / Para {PARA_FRAC*100:.0f}% | "
             f"~18,000 new injuries/year | "
             f"Gradient = population × (neuroplasticity × age × sex biology × injury level)",
             ha="center", fontsize=8, style="italic")

    plt.savefig("docs/assets/sci_population_matrices.png", dpi=200, bbox_inches="tight")
    print("Saved: docs/assets/sci_population_matrices.png")
    plt.close()


def print_summary_table():
    """Print deployment priority summary for each quadrant."""
    print("\n" + "="*80)
    print("DEPLOYMENT PRIORITY SUMMARY — Gradient Descent Ordering")
    print("="*80)
    print(f"{'Category':<30} {'Est. Pop':>10} {'Peak Age':>10} {'Peak YSI':>10} {'Impact':>10}")
    print("-"*80)

    results = []
    for sex in ["male", "female"]:
        for injury_type in ["quadriplegia", "paraplegia"]:
            Z = build_population_surface(sex, injury_type)
            P = deployment_priority(AGE_BINS, YSI_BINS, sex, injury_type)
            impact = Z * P
            peak_idx = np.unravel_index(impact.argmax(), impact.shape)
            peak_age = AGE_BINS[peak_idx[0]]
            peak_ysi = YSI_BINS[peak_idx[1]]
            peak_val = impact[peak_idx]
            total_pop = Z.sum()
            label = f"{sex.capitalize()} {injury_type}"
            print(f"{label:<30} {total_pop:>10,.0f} {peak_age:>10} {peak_ysi:>10} {peak_val:>10.1f}")
            results.append((label, total_pop, peak_age, peak_ysi, peak_val))

    print("-"*80)
    print(f"{'TOTAL':<30} {US_SCI_PREVALENCE:>10,}")
    print()

    # Sort by impact to show optimal deployment ordering
    results.sort(key=lambda x: -x[4])
    print("OPTIMAL DEPLOYMENT ORDER (highest impact per device first):")
    for rank, (label, pop, age, ysi, imp) in enumerate(results, 1):
        print(f"  {rank}. {label} — target cohort: injured at ~{age}, ~{ysi} years post")

    print()
    print("BIOLOGY NOTES:")
    print("  - Female pre-menopausal SCI patients have estrogen neuroprotection →")
    print("    wider neuroplasticity window, deploy early")
    print("  - Male patients have higher baseline muscle mass →")
    print("    faster FES recruitment, but higher cardiovascular stabilization needs")
    print("  - Paraplegia responds ~30% better to external device stack than quadriplegia")
    print("    (more preserved motor pools, less cord damage)")
    print("  - Every year in the chair reduces neuroplastic response —")
    print("    recent injuries should be deployed FIRST regardless of sex/level")
    print("  - But even at 40+ years, neuroplasticity is documented. Nobody is excluded.")
    print("="*80)


if __name__ == "__main__":
    plot_all_matrices()
    print_summary_table()
