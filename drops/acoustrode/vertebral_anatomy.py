"""
Vertebral Anatomy Database
--------------------------
Anatomically referenced measurements for C1–S5 vertebral levels.

Sources:
- Panjabi MM et al. "Three-dimensional quantitative morphology of lumbar
  spinal ligaments." J Spinal Disord. 1991.
- Berry JL et al. "A morphometric study of human lumbar and selected
  thoracic vertebrae." Spine. 1987.
- Tan SH et al. "Quantitative three-dimensional anatomy of cervical,
  thoracic and lumbar vertebrae." Eur Spine J. 2004.
- Ko HY, Park JH et al. "Gross quantitative measurements of spinal
  cord segments in human." Spinal Cord. 2004.
- Sherman JL et al. "The MR appearance of CSF pulsations in the
  spinal canal." AJNR. 1986.

All measurements in millimeters unless stated otherwise.
Interpolated linearly where exact per-level data unavailable.

Author: TimeLord
License: Time License v7.2
"""

from dataclasses import dataclass, field
from typing import Dict, Optional, Tuple
import numpy as np


@dataclass
class VertebralLevel:
    """Complete anatomical parameters for one vertebral level."""

    # Identity
    name: str                      # e.g. "C5", "T6", "L2"
    region: str                    # "cervical", "thoracic", "lumbar", "sacral"
    index: int                     # 0-based sequential index (C1=0 ... S5=28)

    # Vertebral body (axial cross-section)
    body_ap_mm: float              # anterior-posterior diameter of vertebral body
    body_lr_mm: float              # left-right (transverse) diameter of body
    body_height_mm: float          # superior-inferior height

    # Spinal canal
    canal_ap_mm: float             # AP diameter of spinal canal
    canal_lr_mm: float             # transverse diameter of spinal canal

    # Pedicle
    pedicle_width_mm: float        # mediolateral pedicle width
    pedicle_height_mm: float       # superoinferior pedicle height

    # Lamina
    lamina_thickness_mm: float     # lamina thickness (posterior wall)

    # Spinal cord
    cord_ap_mm: float              # AP diameter of spinal cord
    cord_lr_mm: float              # transverse diameter of spinal cord

    # CSF space (thecal sac)
    csf_radius_mm: float           # approximate radius of thecal sac

    # Soft tissue depths (posterior approach)
    skin_thickness_mm: float       # skin layer
    subcut_fat_mm: float           # subcutaneous fat
    muscle_depth_mm: float         # paraspinal muscle thickness

    # Special features
    has_vertebral_artery: bool = False    # cervical: vertebral artery foramen
    vertebral_artery_dia_mm: float = 0.0
    has_rib_articulation: bool = False    # thoracic: costovertebral joint
    has_transverse_foramen: bool = False  # cervical C1-C6

    # Computed
    @property
    def total_depth_mm(self) -> float:
        """Total posterior surface to cord center distance."""
        return (self.skin_thickness_mm + self.subcut_fat_mm +
                self.muscle_depth_mm + self.lamina_thickness_mm +
                (self.canal_ap_mm - self.cord_ap_mm) / 2 +
                self.cord_ap_mm / 2)

    @property
    def simulation_domain_mm(self) -> float:
        """Recommended simulation grid size for this level."""
        return max(self.body_lr_mm, self.total_depth_mm * 2) + 30

    @property
    def cord_radius_mm(self) -> Tuple[float, float]:
        """(AP radius, LR radius) of spinal cord — elliptical."""
        return (self.cord_ap_mm / 2, self.cord_lr_mm / 2)

    @property
    def canal_radius_mm(self) -> Tuple[float, float]:
        """(AP radius, LR radius) of spinal canal — elliptical."""
        return (self.canal_ap_mm / 2, self.canal_lr_mm / 2)


# ─── Vertebral anatomy data ───────────────────────────────────────
# Each level defined with measured/interpolated values.
# Where precise per-level data is unavailable, values are linearly
# interpolated between known anchor points.

def _lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t

def _build_database() -> Dict[str, VertebralLevel]:
    """Construct the full C1-S5 vertebral anatomy database."""
    db: Dict[str, VertebralLevel] = {}
    idx = 0

    # ═══ CERVICAL (C1-C7) ═══════════════════════════════════════

    # C1 (Atlas) — unique: no body, ring-shaped
    db["C1"] = VertebralLevel(
        name="C1", region="cervical", index=idx,
        body_ap_mm=0,    # no body (anterior arch ~7mm)
        body_lr_mm=0,
        body_height_mm=0,
        canal_ap_mm=30.0,   # very large canal
        canal_lr_mm=28.0,
        pedicle_width_mm=8.0,   # lateral mass
        pedicle_height_mm=10.0,
        lamina_thickness_mm=5.0,
        cord_ap_mm=9.0,
        cord_lr_mm=11.0,
        csf_radius_mm=14.0,
        skin_thickness_mm=2.0,
        subcut_fat_mm=3.0,
        muscle_depth_mm=18.0,
        has_vertebral_artery=True,
        vertebral_artery_dia_mm=3.5,
        has_transverse_foramen=True,
    )
    idx += 1

    # C2 (Axis) — unique: dens/odontoid process
    db["C2"] = VertebralLevel(
        name="C2", region="cervical", index=idx,
        body_ap_mm=15.0,   # includes dens base
        body_lr_mm=17.0,
        body_height_mm=20.0,  # includes dens
        canal_ap_mm=20.0,
        canal_lr_mm=23.0,
        pedicle_width_mm=7.5,
        pedicle_height_mm=9.0,
        lamina_thickness_mm=5.0,
        cord_ap_mm=8.5,
        cord_lr_mm=11.5,
        csf_radius_mm=11.0,
        skin_thickness_mm=2.0,
        subcut_fat_mm=3.0,
        muscle_depth_mm=20.0,
        has_vertebral_artery=True,
        vertebral_artery_dia_mm=3.5,
        has_transverse_foramen=True,
    )
    idx += 1

    # C3-C6: gradual transitions
    c3_c6_data = [
        # (body_ap, body_lr, body_h, canal_ap, canal_lr, ped_w, ped_h, lam,
        #  cord_ap, cord_lr, csf_r, skin, fat, muscle, va_dia)
        (15.0, 18.5, 13.0, 16.0, 24.0, 5.5, 7.0, 3.5,
         8.0, 13.0, 10.5, 2.0, 3.0, 20.0, 3.2),  # C3
        (15.5, 19.5, 13.0, 15.5, 24.5, 5.5, 7.0, 3.5,
         7.5, 13.0, 10.5, 2.0, 3.5, 20.0, 3.2),  # C4
        (16.0, 21.0, 13.5, 15.0, 25.0, 5.8, 7.0, 3.5,
         7.5, 13.5, 10.0, 2.0, 3.5, 22.0, 3.0),  # C5 (cervical enlargement starts)
        (16.5, 22.0, 13.5, 14.5, 25.5, 6.0, 7.5, 3.5,
         7.5, 13.5, 10.0, 2.0, 4.0, 22.0, 3.0),  # C6 (cervical enlargement peak)
    ]
    names_c36 = ["C3", "C4", "C5", "C6"]
    for i, (name, d) in enumerate(zip(names_c36, c3_c6_data)):
        db[name] = VertebralLevel(
            name=name, region="cervical", index=idx,
            body_ap_mm=d[0], body_lr_mm=d[1], body_height_mm=d[2],
            canal_ap_mm=d[3], canal_lr_mm=d[4],
            pedicle_width_mm=d[5], pedicle_height_mm=d[6],
            lamina_thickness_mm=d[7],
            cord_ap_mm=d[8], cord_lr_mm=d[9], csf_radius_mm=d[10],
            skin_thickness_mm=d[11], subcut_fat_mm=d[12],
            muscle_depth_mm=d[13],
            has_vertebral_artery=True,
            vertebral_artery_dia_mm=d[14],
            has_transverse_foramen=(name != "C7"),
        )
        idx += 1

    # C7 — transitional
    db["C7"] = VertebralLevel(
        name="C7", region="cervical", index=idx,
        body_ap_mm=17.0,
        body_lr_mm=23.0,
        body_height_mm=14.0,
        canal_ap_mm=14.5,
        canal_lr_mm=24.0,
        pedicle_width_mm=6.5,
        pedicle_height_mm=8.0,
        lamina_thickness_mm=4.0,
        cord_ap_mm=7.0,
        cord_lr_mm=12.5,
        csf_radius_mm=10.0,
        skin_thickness_mm=2.0,
        subcut_fat_mm=4.0,
        muscle_depth_mm=24.0,
        has_vertebral_artery=True,
        vertebral_artery_dia_mm=2.8,
        has_transverse_foramen=False,  # C7 foramen transmits accessory vein only
    )
    idx += 1

    # ═══ THORACIC (T1-T12) ═════════════════════════════════════

    # Anchor values for thoracic interpolation
    t_anchors = {
        1:  (17.5, 24.0, 16.0, 14.0, 20.0, 6.5, 9.0, 4.5, 6.8, 10.0, 9.5, 2.0, 5.0, 28.0),
        4:  (20.0, 28.0, 17.0, 13.0, 18.0, 5.0, 11.0, 5.0, 6.0, 8.5,  8.5, 2.0, 6.0, 32.0),
        7:  (23.0, 32.0, 18.5, 13.5, 18.5, 5.5, 12.0, 5.0, 6.0, 8.0,  8.0, 2.0, 7.0, 35.0),
        10: (28.0, 38.0, 20.0, 14.5, 20.0, 7.0, 13.0, 4.5, 6.5, 8.5,  8.5, 2.0, 7.0, 32.0),
        12: (32.0, 42.0, 22.0, 16.0, 22.0, 8.5, 14.0, 4.0, 7.0, 9.0,  9.0, 2.0, 6.0, 30.0),
    }
    # (body_ap, body_lr, body_h, canal_ap, canal_lr, ped_w, ped_h, lam,
    #  cord_ap, cord_lr, csf_r, skin, fat, muscle)

    t_anchor_keys = sorted(t_anchors.keys())
    for t in range(1, 13):
        # Find bounding anchors
        lo = max(k for k in t_anchor_keys if k <= t)
        hi = min(k for k in t_anchor_keys if k >= t)
        if lo == hi:
            frac = 0.0
            d = t_anchors[lo]
        else:
            frac = (t - lo) / (hi - lo)
            d_lo = t_anchors[lo]
            d_hi = t_anchors[hi]
            d = tuple(_lerp(a, b, frac) for a, b in zip(d_lo, d_hi))

        name = f"T{t}"
        db[name] = VertebralLevel(
            name=name, region="thoracic", index=idx,
            body_ap_mm=d[0], body_lr_mm=d[1], body_height_mm=d[2],
            canal_ap_mm=d[3], canal_lr_mm=d[4],
            pedicle_width_mm=d[5], pedicle_height_mm=d[6],
            lamina_thickness_mm=d[7],
            cord_ap_mm=d[8], cord_lr_mm=d[9], csf_radius_mm=d[10],
            skin_thickness_mm=d[11], subcut_fat_mm=d[12],
            muscle_depth_mm=d[13],
            has_rib_articulation=True,
        )
        idx += 1

    # ═══ LUMBAR (L1-L5) ════════════════════════════════════════

    l_data = [
        # (body_ap, body_lr, body_h, canal_ap, canal_lr, ped_w, ped_h, lam,
        #  cord_ap, cord_lr, csf_r, skin, fat, muscle)
        (33.0, 43.0, 24.0, 17.0, 23.0, 8.5, 14.0, 5.0,
         7.0, 9.5, 9.5, 2.0, 8.0, 28.0),   # L1 — conus medullaris ends ~L1-L2
        (34.0, 46.0, 25.0, 16.5, 23.5, 9.0, 14.0, 5.0,
         5.0, 7.0, 9.0, 2.0, 10.0, 25.0),  # L2 — cauda equina begins
        (35.0, 48.0, 26.0, 16.0, 24.0, 10.5, 14.5, 4.5,
         3.5, 5.0, 8.5, 2.0, 12.0, 22.0),  # L3 — cauda equina
        (36.0, 49.0, 26.0, 15.5, 25.0, 12.0, 14.5, 4.0,
         2.5, 4.0, 8.0, 2.0, 14.0, 20.0),  # L4 — cauda equina
        (36.0, 50.0, 26.0, 15.0, 27.0, 15.0, 14.0, 3.5,
         1.5, 3.0, 7.5, 2.0, 15.0, 18.0),  # L5 — cauda equina (nerve roots)
    ]
    for i, d in enumerate(l_data, 1):
        name = f"L{i}"
        db[name] = VertebralLevel(
            name=name, region="lumbar", index=idx,
            body_ap_mm=d[0], body_lr_mm=d[1], body_height_mm=d[2],
            canal_ap_mm=d[3], canal_lr_mm=d[4],
            pedicle_width_mm=d[5], pedicle_height_mm=d[6],
            lamina_thickness_mm=d[7],
            cord_ap_mm=d[8], cord_lr_mm=d[9], csf_radius_mm=d[10],
            skin_thickness_mm=d[11], subcut_fat_mm=d[12],
            muscle_depth_mm=d[13],
        )
        idx += 1

    # ═══ SACRAL (S1-S5) — fused in adults ═════════════════════

    s_data = [
        # Body tapers, canal narrows to sacral hiatus
        (35.0, 48.0, 22.0, 14.0, 25.0, 14.0, 12.0, 5.0,
         0.0, 0.0, 7.0, 2.0, 16.0, 15.0),  # S1 — cauda equina
        (30.0, 45.0, 18.0, 12.0, 22.0, 12.0, 10.0, 5.0,
         0.0, 0.0, 6.0, 2.0, 16.0, 12.0),  # S2 — conus end of thecal sac
        (25.0, 40.0, 16.0, 10.0, 18.0, 0.0, 0.0, 5.0,
         0.0, 0.0, 4.0, 2.0, 15.0, 10.0),  # S3
        (20.0, 35.0, 14.0, 5.0, 10.0, 0.0, 0.0, 4.0,
         0.0, 0.0, 2.0, 2.0, 14.0, 8.0),   # S4
        (15.0, 25.0, 12.0, 3.0, 6.0, 0.0, 0.0, 3.0,
         0.0, 0.0, 1.0, 2.0, 12.0, 6.0),   # S5
    ]
    for i, d in enumerate(s_data, 1):
        name = f"S{i}"
        db[name] = VertebralLevel(
            name=name, region="sacral", index=idx,
            body_ap_mm=d[0], body_lr_mm=d[1], body_height_mm=d[2],
            canal_ap_mm=d[3], canal_lr_mm=d[4],
            pedicle_width_mm=d[5], pedicle_height_mm=d[6],
            lamina_thickness_mm=d[7],
            cord_ap_mm=d[8], cord_lr_mm=d[9], csf_radius_mm=d[10],
            skin_thickness_mm=d[11], subcut_fat_mm=d[12],
            muscle_depth_mm=d[13],
        )
        idx += 1

    return db


# ─── Module-level singleton ───────────────────────────────────────

VERTEBRAL_DB: Dict[str, VertebralLevel] = _build_database()

ALL_LEVELS = list(VERTEBRAL_DB.keys())  # C1..S5 in order

CERVICAL  = [k for k in ALL_LEVELS if k.startswith("C")]
THORACIC  = [k for k in ALL_LEVELS if k.startswith("T")]
LUMBAR    = [k for k in ALL_LEVELS if k.startswith("L")]
SACRAL    = [k for k in ALL_LEVELS if k.startswith("S")]

# SCI-relevant levels (most common injury sites)
SCI_COMMON = ["C4", "C5", "C6", "C7", "T4", "T6", "T10", "T12", "L1", "L2"]


def get_level(name: str) -> VertebralLevel:
    """Get anatomy for a vertebral level. Case-insensitive."""
    key = name.upper().strip()
    if key not in VERTEBRAL_DB:
        raise ValueError(
            f"Unknown vertebral level: {name!r}. "
            f"Valid: C1-C7, T1-T12, L1-L5, S1-S5"
        )
    return VERTEBRAL_DB[key]


def get_range(start: str, end: str) -> list:
    """Get list of VertebralLevel objects for a range (inclusive)."""
    s = get_level(start)
    e = get_level(end)
    if s.index > e.index:
        s, e = e, s
    return [VERTEBRAL_DB[k] for k in ALL_LEVELS if s.index <= VERTEBRAL_DB[k].index <= e.index]


def summary_table() -> str:
    """Print a formatted summary table of all levels."""
    lines = [
        f"{'Level':<6} {'Region':<10} {'Body AP':<8} {'Body LR':<8} "
        f"{'Canal AP':<9} {'Canal LR':<9} {'Cord AP':<8} {'Cord LR':<8} "
        f"{'CSF r':<6} {'Depth':<6}",
        "─" * 90,
    ]
    for name in ALL_LEVELS:
        v = VERTEBRAL_DB[name]
        lines.append(
            f"{v.name:<6} {v.region:<10} {v.body_ap_mm:<8.1f} {v.body_lr_mm:<8.1f} "
            f"{v.canal_ap_mm:<9.1f} {v.canal_lr_mm:<9.1f} {v.cord_ap_mm:<8.1f} "
            f"{v.cord_lr_mm:<8.1f} {v.csf_radius_mm:<6.1f} {v.total_depth_mm:<6.1f}"
        )
    return "\n".join(lines)


if __name__ == "__main__":
    print(summary_table())
    print(f"\nTotal levels: {len(ALL_LEVELS)}")
    print(f"Common SCI levels: {SCI_COMMON}")
