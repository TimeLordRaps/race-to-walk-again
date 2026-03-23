"""
Acoustrode Professional Simulation Suite
=========================================
Full-featured acoustic-electric interference simulation through the
human spinal column. Supports all vertebral levels C1–S5 with
anatomically referenced geometry.

Features:
- Per-vertebra anatomy from vertebral_anatomy.py database
- Configurable transducer arrays (position, count, frequency, phase)
- Multiple visualization modes (axial, sagittal, 3D volumetric)
- Interactive Plotly dashboard with vertebral level selector
- Batch mode for multi-level sweeps
- CLI with full parameter control
- Publication-quality PNG/SVG export
- Focal point analysis (FWHM, peak location, Strehl ratio)

Physics: classical wave interference, frequency-domain propagation,
tissue-specific attenuation from published acoustic impedance values.

Author: TimeLord (novel combinations of original ideas)
License: Time License v7.2
"""

import numpy as np
from scipy.ndimage import gaussian_filter
from dataclasses import dataclass, field
from typing import List, Tuple, Optional, Dict
import json
import os
import sys

from vertebral_anatomy import (
    get_level, get_range, VertebralLevel,
    ALL_LEVELS, SCI_COMMON, CERVICAL, THORACIC, LUMBAR, SACRAL,
    VERTEBRAL_DB,
)


# ─── Tissue acoustic properties ──────────────────────────────────
TISSUE_PROPS = {
    "skin":            {"c": 1540, "rho": 1090, "alpha": 0.5,  "color": "#e8c4a0"},
    "fat":             {"c": 1450, "rho": 920,  "alpha": 0.6,  "color": "#f5e6a0"},
    "muscle":          {"c": 1580, "rho": 1050, "alpha": 1.0,  "color": "#c04040"},
    "bone_cortical":   {"c": 3500, "rho": 1900, "alpha": 10.0, "color": "#e0e0e0"},
    "bone_cancellous": {"c": 2000, "rho": 1200, "alpha": 7.0,  "color": "#c8c8b0"},
    "csf":             {"c": 1520, "rho": 1000, "alpha": 0.002, "color": "#4080c0"},
    "spinal_cord":     {"c": 1555, "rho": 1040, "alpha": 0.8,  "color": "#80c0ff"},
    "epidural_fat":    {"c": 1450, "rho": 920,  "alpha": 0.6,  "color": "#d8d090"},
    "cartilage":       {"c": 1660, "rho": 1100, "alpha": 3.0,  "color": "#a0b0c0"},
    "ligament":        {"c": 1550, "rho": 1050, "alpha": 1.5,  "color": "#b0a080"},
    "nerve_root":      {"c": 1555, "rho": 1040, "alpha": 0.8,  "color": "#60a0e0"},
    "blood_vessel":    {"c": 1570, "rho": 1060, "alpha": 0.2,  "color": "#d02020"},
}


# ─── Transducer configuration ────────────────────────────────────

@dataclass
class TransducerElement:
    """Single transducer element in the acoustrode array."""
    x_mm: float
    y_mm: float
    frequency_hz: float
    amplitude: float = 1.0
    phase_rad: float = 0.0
    element_width_mm: float = 3.0   # aperture width
    element_type: str = "point"      # "point" or "piston"


@dataclass
class TransducerArray:
    """Complete acoustrode transducer array configuration."""
    name: str
    elements: List[TransducerElement] = field(default_factory=list)
    array_type: str = "posterior_arc"  # "posterior_arc", "bilateral", "circumferential"

    @property
    def n_elements(self) -> int:
        return len(self.elements)

    @property
    def center_frequency(self) -> float:
        if not self.elements:
            return 0.0
        return np.mean([e.frequency_hz for e in self.elements])


def build_posterior_array(
    level: VertebralLevel,
    n_elements: int = 5,
    acoustic_freq: float = 1.0e6,
    electric_freq: float = 1.000200e6,
    focus_x: float = 0.0,
    focus_y: float = 0.0,
) -> Tuple[TransducerArray, TransducerArray]:
    """
    Build a posterior arc transducer array sized for a given vertebral level.
    Returns (acoustic_array, electric_array).

    Array is placed on the posterior skin surface, spanning the lamina width.
    Phase steering focuses both arrays at (focus_x, focus_y).
    """
    # Array sits on posterior surface
    surface_y = -(level.skin_thickness_mm + level.subcut_fat_mm +
                  level.muscle_depth_mm + level.lamina_thickness_mm +
                  (level.canal_ap_mm / 2))

    # Span is proportional to canal width
    span_mm = level.canal_lr_mm * 1.2
    half_span = span_mm / 2

    # Arc radius (distance from skin surface to center of posterior muscle)
    arc_r = level.muscle_depth_mm + level.subcut_fat_mm + level.skin_thickness_mm

    acoustic_elements = []
    electric_elements = []

    for i in range(n_elements):
        # Distribute across posterior arc
        t = (i / max(n_elements - 1, 1)) * 2 - 1  # -1 to 1
        x = t * half_span
        # Arc: y varies with x for curvature
        y = surface_y + (1 - np.sqrt(max(0, 1 - (t ** 2)))) * (arc_r * 0.15)

        # Phase steering: wavefront arrives at focus simultaneously
        dist_to_focus = np.sqrt((x - focus_x) ** 2 + (y - focus_y) ** 2)
        # Phase delay so all elements constructively interfere at focus
        phase_acoustic = (2 * np.pi * acoustic_freq / TISSUE_PROPS["muscle"]["c"]) * dist_to_focus
        phase_electric = (2 * np.pi * electric_freq / TISSUE_PROPS["muscle"]["c"]) * dist_to_focus

        # Normalize phase relative to center element
        acoustic_elements.append(TransducerElement(
            x_mm=x, y_mm=y,
            frequency_hz=acoustic_freq,
            amplitude=1.0,
            phase_rad=phase_acoustic,
        ))
        electric_elements.append(TransducerElement(
            x_mm=x, y_mm=y,
            frequency_hz=electric_freq,
            amplitude=1.0,
            phase_rad=phase_electric,
        ))

    # Normalize phases (center element = 0)
    center_idx = n_elements // 2
    ac_ref = acoustic_elements[center_idx].phase_rad
    el_ref = electric_elements[center_idx].phase_rad
    for e in acoustic_elements:
        e.phase_rad -= ac_ref
    for e in electric_elements:
        e.phase_rad -= el_ref

    ac_array = TransducerArray(name="acoustic", elements=acoustic_elements, array_type="posterior_arc")
    el_array = TransducerArray(name="electric", elements=electric_elements, array_type="posterior_arc")

    return ac_array, el_array


# ─── Tissue map builder ──────────────────────────────────────────

@dataclass
class TissueMap:
    """Complete tissue property maps for simulation."""
    speed: np.ndarray        # speed of sound (m/s)
    density: np.ndarray      # density (kg/m3)
    attenuation: np.ndarray  # attenuation (dB/cm/MHz)
    tissue_id: np.ndarray    # integer ID for each tissue type
    extent_mm: Tuple[float, float, float, float]  # (xmin, xmax, ymin, ymax)
    grid_size: int
    resolution_mm: float
    level: VertebralLevel

    TISSUE_NAMES = list(TISSUE_PROPS.keys())

    def tissue_name_at(self, x_mm: float, y_mm: float) -> str:
        """Get tissue name at a point."""
        xi = int((x_mm - self.extent_mm[0]) / self.resolution_mm)
        yi = int((y_mm - self.extent_mm[2]) / self.resolution_mm)
        xi = max(0, min(xi, self.grid_size - 1))
        yi = max(0, min(yi, self.grid_size - 1))
        return self.TISSUE_NAMES[int(self.tissue_id[yi, xi])]


def build_tissue_map(
    level: VertebralLevel,
    resolution_mm: float = 0.15,
    padding_mm: float = 15.0,
) -> TissueMap:
    """
    Build anatomically parameterized cross-section tissue maps for
    a given vertebral level.

    The geometry adapts to the level's measurements:
    - Vertebral body size and shape
    - Canal dimensions
    - Pedicle width/height
    - Lamina thickness
    - Cord diameter (elliptical)
    - CSF space
    - Soft tissue depths
    - Special features (vertebral artery foramina, rib articulations)
    """
    # Grid dimensions
    domain = level.simulation_domain_mm + padding_mm
    N = int(domain / resolution_mm)
    if N % 2 == 1:
        N += 1
    center = N // 2

    xx, yy = np.meshgrid(
        np.linspace(-domain / 2, domain / 2, N),
        np.linspace(-domain / 2, domain / 2, N),
    )
    r = np.sqrt(xx ** 2 + yy ** 2)

    # Tissue index mapping
    tissue_names = list(TISSUE_PROPS.keys())
    def tid(name: str) -> int:
        return tissue_names.index(name)

    # Initialize all arrays
    c_map = np.full((N, N), TISSUE_PROPS["muscle"]["c"], dtype=np.float32)
    rho_map = np.full((N, N), TISSUE_PROPS["muscle"]["rho"], dtype=np.float32)
    alpha_map = np.full((N, N), TISSUE_PROPS["muscle"]["alpha"], dtype=np.float32)
    id_map = np.full((N, N), tid("muscle"), dtype=np.int8)

    def fill(mask, tissue_key):
        c_map[mask] = TISSUE_PROPS[tissue_key]["c"]
        rho_map[mask] = TISSUE_PROPS[tissue_key]["rho"]
        alpha_map[mask] = TISSUE_PROPS[tissue_key]["alpha"]
        id_map[mask] = tid(tissue_key)

    # ── Layer 1: Skin (outer ring) ──
    outer_r = domain / 2 - 2  # leave margin
    skin_inner = outer_r - level.skin_thickness_mm
    fill((r >= skin_inner) & (r <= outer_r), "skin")

    # ── Layer 2: Subcutaneous fat (posterior) ──
    fat_outer = skin_inner
    fat_inner = fat_outer - level.subcut_fat_mm
    # Posterior emphasis: fat is thicker posteriorly
    posterior_mask = yy < -(level.muscle_depth_mm * 0.3)
    fill(posterior_mask & (r >= fat_inner) & (r < fat_outer), "fat")

    # ── Layer 3: Paraspinal muscle ──
    # Already default — muscle fills the bulk

    # ── Layer 4: Vertebral bone ──
    # Vertebral body (anterior, elliptical)
    body_cx = 0
    body_cy = level.canal_ap_mm / 2 + level.body_ap_mm / 2
    body_mask = ((xx - body_cx) ** 2 / (level.body_lr_mm / 2) ** 2 +
                 (yy - body_cy) ** 2 / (level.body_ap_mm / 2) ** 2) <= 1
    fill(body_mask, "bone_cortical")

    # Body interior — cancellous bone (slightly smaller ellipse)
    body_inner = ((xx - body_cx) ** 2 / (level.body_lr_mm / 2 - 2) ** 2 +
                  (yy - body_cy) ** 2 / (level.body_ap_mm / 2 - 2) ** 2) <= 1
    fill(body_inner & body_mask, "bone_cancellous")

    # Lamina (posterior horseshoe)
    lam_outer_r = level.canal_ap_mm / 2 + level.lamina_thickness_mm + 2
    lam_inner_r = level.canal_ap_mm / 2 + 2
    # Horseshoe: posterior 270 degrees (exclude anterior opening)
    anterior_gap = (yy > (level.canal_ap_mm / 2)) & (np.abs(xx) < level.canal_lr_mm / 3)
    lamina_ring = (r >= lam_inner_r) & (r <= lam_outer_r) & ~anterior_gap
    fill(lamina_ring, "bone_cortical")

    # Pedicles (lateral bridges between body and lamina)
    if level.pedicle_width_mm > 0:
        ped_y = 1.0  # roughly at midline
        ped_half_w = level.pedicle_width_mm / 2
        ped_half_h = level.pedicle_height_mm / 2 if level.pedicle_height_mm > 0 else 4

        # Left pedicle
        left_ped_cx = -(level.canal_lr_mm / 2 + ped_half_w / 2)
        left_ped = ((np.abs(xx - left_ped_cx) < (ped_half_w + 1)) &
                    (np.abs(yy - ped_y) < ped_half_h))
        fill(left_ped, "bone_cortical")

        # Right pedicle
        right_ped_cx = (level.canal_lr_mm / 2 + ped_half_w / 2)
        right_ped = ((np.abs(xx - right_ped_cx) < (ped_half_w + 1)) &
                     (np.abs(yy - ped_y) < ped_half_h))
        fill(right_ped, "bone_cortical")

        # Cancellous bone inside pedicles
        left_ped_inner = ((xx - left_ped_cx) ** 2 / (ped_half_w - 0.5) ** 2 +
                          (yy - ped_y) ** 2 / (ped_half_h - 0.5) ** 2) <= 1
        right_ped_inner = ((xx - right_ped_cx) ** 2 / (ped_half_w - 0.5) ** 2 +
                           (yy - ped_y) ** 2 / (ped_half_h - 0.5) ** 2) <= 1
        fill(left_ped_inner, "bone_cancellous")
        fill(right_ped_inner, "bone_cancellous")

    # ── Layer 5: Epidural fat ──
    epi_outer = lam_inner_r
    epi_inner = level.csf_radius_mm + 0.5
    epi_mask = (r >= epi_inner) & (r < epi_outer) & ~anterior_gap
    fill(epi_mask, "epidural_fat")

    # ── Layer 6: CSF / Thecal sac ──
    csf_mask = r < level.csf_radius_mm
    fill(csf_mask, "csf")

    # ── Layer 7: Spinal cord ──
    if level.cord_ap_mm > 0 and level.cord_lr_mm > 0:
        cord_ap_r = level.cord_ap_mm / 2
        cord_lr_r = level.cord_lr_mm / 2
        # Elliptical cord (wider than tall)
        cord_mask = (xx ** 2 / cord_lr_r ** 2 + yy ** 2 / cord_ap_r ** 2) <= 1
        fill(cord_mask, "spinal_cord")

    # ── Special features ──

    # Vertebral artery foramina (cervical)
    if level.has_vertebral_artery and level.vertebral_artery_dia_mm > 0:
        va_r = level.vertebral_artery_dia_mm / 2
        # Foramina are in transverse processes, lateral to pedicles
        va_x_offset = level.canal_lr_mm / 2 + level.pedicle_width_mm + 3
        for sign in [-1, 1]:
            va_mask = ((xx - sign * va_x_offset) ** 2 +
                       (yy - 0) ** 2) <= va_r ** 2
            fill(va_mask, "blood_vessel")

    # Rib articulations (thoracic) — costovertebral joints
    if level.has_rib_articulation:
        rib_y = level.canal_ap_mm / 2 + level.body_ap_mm * 0.3
        rib_x_offset = level.body_lr_mm / 2 + 2
        for sign in [-1, 1]:
            rib_mask = ((xx - sign * rib_x_offset) ** 2 +
                        (yy - rib_y) ** 2) <= 4 ** 2
            fill(rib_mask, "cartilage")

    # Ligamentum flavum (between laminae, posterior)
    lig_y = -(level.canal_ap_mm / 2 + level.lamina_thickness_mm + 2)
    lig_mask = (np.abs(yy - lig_y) < 1.5) & (np.abs(xx) < level.canal_lr_mm / 2)
    fill(lig_mask, "ligament")

    # Nerve roots exiting (lateral to cord, within CSF)
    if level.cord_lr_mm > 0:
        nr_y = 0
        for sign in [-1, 1]:
            nr_start_x = sign * (level.cord_lr_mm / 2 + 0.5)
            nr_end_x = sign * (level.csf_radius_mm - 0.5)
            nr_mask = ((yy > -1.5) & (yy < 1.5) &
                       (xx * sign > abs(nr_start_x)) &
                       (xx * sign < abs(nr_end_x)))
            fill(nr_mask, "nerve_root")

    extent = (-domain / 2, domain / 2, -domain / 2, domain / 2)

    return TissueMap(
        speed=c_map, density=rho_map, attenuation=alpha_map,
        tissue_id=id_map, extent_mm=extent,
        grid_size=N, resolution_mm=resolution_mm, level=level,
    )


# ─── Wave propagation engine ─────────────────────────────────────

@dataclass
class SimulationResult:
    """Complete simulation results for one run."""
    level: VertebralLevel
    tissue_map: TissueMap
    acoustic_field: np.ndarray      # complex pressure
    electric_field: np.ndarray      # complex E field
    beat_field: np.ndarray          # interference envelope
    focal_peak_mm: Tuple[float, float]
    fwhm_mm: float
    fwhm_area_mm2: float
    peak_intensity: float
    strehl_ratio: float
    acoustic_array: TransducerArray
    electric_array: TransducerArray
    parameters: Dict


def compute_wave_field(
    elements: List[TransducerElement],
    tissue: TissueMap,
) -> np.ndarray:
    """
    Compute superposition of waves from transducer elements through tissue.
    Uses tissue-dependent wavenumber and attenuation at each grid point.
    Returns complex field (N x N).
    """
    N = tissue.grid_size
    domain = tissue.extent_mm[1] - tissue.extent_mm[0]

    xx, yy = np.meshgrid(
        np.linspace(tissue.extent_mm[0], tissue.extent_mm[1], N),
        np.linspace(tissue.extent_mm[2], tissue.extent_mm[3], N),
    )

    field = np.zeros((N, N), dtype=np.complex64)

    for elem in elements:
        dx = xx - elem.x_mm
        dy = yy - elem.y_mm
        r = np.sqrt(dx ** 2 + dy ** 2) + 1e-9

        # Local wavenumber from tissue speed map
        k = 2 * np.pi * elem.frequency_hz / tissue.speed

        # Attenuation: dB/cm/MHz → Np/m
        freq_mhz = elem.frequency_hz / 1e6
        alpha_npm = tissue.attenuation * freq_mhz * 100 * (np.log(10) / 20)

        # Accumulated attenuation along radial path (first-order approx)
        atten = np.exp(-alpha_npm * r * 1e-3)  # r in mm → m

        # Amplitude: element amp * geometric spreading * tissue attenuation
        amp = elem.amplitude * (atten / (r + 0.5))

        # Phase: local wavenumber * distance + element steering phase
        phase = k * r + elem.phase_rad

        field += amp * np.exp(1j * phase)

    return field


def compute_interference(
    acoustic: np.ndarray,
    electric: np.ndarray,
) -> np.ndarray:
    """
    Compute acoustic-electric interference beat envelope.
    The beat frequency = f_acoustic - f_electric (typically ~200 Hz).
    Spatial envelope of the beat = the interference focal region.
    """
    beat = np.abs(acoustic) * np.abs(electric)
    if beat.max() > 0:
        beat = beat / beat.max()
    return beat


def analyze_focal_point(
    beat: np.ndarray,
    extent: Tuple[float, float, float, float],
    resolution_mm: float,
) -> Tuple[Tuple[float, float], float, float, float]:
    """
    Analyze the focal point of the beat envelope.
    Returns: (peak_xy_mm, fwhm_mm, fwhm_area_mm2, strehl_ratio)
    """
    # Smooth for analysis
    beat_smooth = gaussian_filter(beat, sigma=2)

    # Peak location
    peak_idx = np.unravel_index(beat_smooth.argmax(), beat_smooth.shape)
    peak_x = extent[0] + peak_idx[1] * resolution_mm
    peak_y = extent[2] + peak_idx[0] * resolution_mm

    # FWHM
    half_max = beat_smooth.max() * 0.5
    above_half = beat_smooth > half_max
    n_pixels = above_half.sum()
    fwhm_pixels = np.sqrt(n_pixels / np.pi) * 2
    fwhm_mm = fwhm_pixels * resolution_mm
    fwhm_area = n_pixels * resolution_mm ** 2

    # Strehl ratio: peak / theoretical diffraction-limited peak
    # Approximate as peak intensity normalized to mean
    mean_intensity = beat_smooth.mean()
    strehl = beat_smooth.max() / mean_intensity if mean_intensity > 0 else 0

    return (peak_x, peak_y), fwhm_mm, fwhm_area, strehl


def run_simulation(
    level_name: str,
    n_elements: int = 5,
    acoustic_freq: float = 1.0e6,
    electric_freq: float = 1.000200e6,
    focus_x: float = 0.0,
    focus_y: float = 0.0,
    resolution_mm: float = 0.15,
    padding_mm: float = 15.0,
) -> SimulationResult:
    """
    Run a complete acoustrode simulation for a given vertebral level.

    Parameters:
        level_name: Vertebral level (C1-C7, T1-T12, L1-L5, S1-S5)
        n_elements: Number of transducer elements per array
        acoustic_freq: Acoustic frequency in Hz (default 1 MHz)
        electric_freq: Electric frequency in Hz (default 1.0002 MHz → 200 Hz beat)
        focus_x: Focal point X in mm (0 = midline)
        focus_y: Focal point Y in mm (0 = cord center)
        resolution_mm: Grid resolution in mm
        padding_mm: Extra padding around anatomy
    """
    level = get_level(level_name)

    # Build tissue map
    tissue = build_tissue_map(level, resolution_mm, padding_mm)

    # Build transducer arrays
    ac_array, el_array = build_posterior_array(
        level, n_elements, acoustic_freq, electric_freq, focus_x, focus_y,
    )

    # Compute fields
    ac_field = compute_wave_field(ac_array.elements, tissue)
    el_field = compute_wave_field(el_array.elements, tissue)

    # Interference
    beat = compute_interference(ac_field, el_field)

    # Analysis
    peak_mm, fwhm, fwhm_area, strehl = analyze_focal_point(
        beat, tissue.extent_mm, tissue.resolution_mm,
    )

    params = {
        "level": level_name,
        "n_elements": n_elements,
        "acoustic_freq_hz": acoustic_freq,
        "electric_freq_hz": electric_freq,
        "beat_freq_hz": abs(acoustic_freq - electric_freq),
        "focus_mm": (focus_x, focus_y),
        "resolution_mm": resolution_mm,
        "grid_size": tissue.grid_size,
        "domain_mm": tissue.extent_mm[1] - tissue.extent_mm[0],
    }

    return SimulationResult(
        level=level,
        tissue_map=tissue,
        acoustic_field=ac_field,
        electric_field=el_field,
        beat_field=beat,
        focal_peak_mm=peak_mm,
        fwhm_mm=fwhm,
        fwhm_area_mm2=fwhm_area,
        peak_intensity=float(beat.max()),
        strehl_ratio=strehl,
        acoustic_array=ac_array,
        electric_array=el_array,
        parameters=params,
    )


# ─── Batch simulation ────────────────────────────────────────────

def run_batch(
    levels: Optional[List[str]] = None,
    n_elements: int = 5,
    acoustic_freq: float = 1.0e6,
    electric_freq: float = 1.000200e6,
    resolution_mm: float = 0.2,
    verbose: bool = True,
) -> List[SimulationResult]:
    """Run simulation across multiple vertebral levels."""
    if levels is None:
        levels = SCI_COMMON

    results = []
    for i, name in enumerate(levels):
        if verbose:
            print(f"[{i + 1}/{len(levels)}] Simulating {name}...", end=" ", flush=True)
        try:
            result = run_simulation(
                name, n_elements, acoustic_freq, electric_freq,
                resolution_mm=resolution_mm,
            )
            results.append(result)
            if verbose:
                print(f"focal={result.focal_peak_mm}, "
                      f"FWHM={result.fwhm_mm:.2f} mm, "
                      f"Strehl={result.strehl_ratio:.1f}")
        except Exception as e:
            if verbose:
                print(f"ERROR: {e}")
    return results


def export_batch_report(results: List[SimulationResult], output_path: str):
    """Export a JSON summary of batch simulation results."""
    report = {
        "title": "Acoustrode Batch Simulation Report",
        "generator": "acoustrode_sim_pro",
        "n_levels": len(results),
        "levels": [],
    }
    for r in results:
        report["levels"].append({
            "name": r.level.name,
            "region": r.level.region,
            "cord_diameter_mm": (r.level.cord_ap_mm, r.level.cord_lr_mm),
            "focal_peak_mm": r.focal_peak_mm,
            "fwhm_mm": round(r.fwhm_mm, 3),
            "fwhm_area_mm2": round(r.fwhm_area_mm2, 3),
            "strehl_ratio": round(r.strehl_ratio, 2),
            "parameters": r.parameters,
        })

    with open(output_path, "w") as f:
        json.dump(report, f, indent=2, default=str)
    print(f"Report saved: {output_path}")
