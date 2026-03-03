"""
Acoustrode Wave Propagation Simulator — CLI & Visualization
------------------------------------------------------------
CLI frontend and publication-quality visualization for the acoustrode
simulation engine. Runs single-level or batch simulations across C1–S5
using anatomically parameterized geometry from vertebral_anatomy.py.

Usage:
    python acoustrode_sim.py                    # default: L2, 5 elements
    python acoustrode_sim.py --level C5         # cervical enlargement
    python acoustrode_sim.py --level T6 -n 7    # thoracic, 7-element array
    python acoustrode_sim.py --batch            # all common SCI levels
    python acoustrode_sim.py --batch --levels C4 C5 C6 T6 L2
    python acoustrode_sim.py --level L2 --save  # save PNG to ./output/
    python acoustrode_sim.py --level L2 --no-show  # headless render

Author: TimeLord
License: Time License v1.0
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path
from typing import List, Optional

import numpy as np
import matplotlib
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
from scipy.ndimage import gaussian_filter

from simulation_engine import (
    SimulationResult, run_simulation, run_batch, export_batch_report,
    TISSUE_PROPS,
)
from vertebral_anatomy import SCI_COMMON, ALL_LEVELS


# ── Colormaps ──────────────────────────────────────────────────────
CMAP_TISSUE = LinearSegmentedColormap.from_list(
    "tissue", ["#0a0a0a", "#1a3a4a", "#2a5a6a", "#4a8a9a", "#6aaaba"], N=256)
CMAP_WAVE = LinearSegmentedColormap.from_list(
    "wave", ["#0a0a0a", "#0a2a5a", "#0a5aaa", "#5aaaff", "#ffffff"], N=256)
CMAP_BEAT = LinearSegmentedColormap.from_list(
    "beat", ["#0a0a0a", "#2a0a0a", "#aa2a0a", "#ff8a0a", "#ffff5a"], N=256)
BG = "#0a0a0a"


def _style_ax(ax: matplotlib.axes.Axes) -> None:
    ax.set_facecolor(BG)
    ax.tick_params(colors="white", labelsize=7)
    for spine in ax.spines.values():
        spine.set_edgecolor("#333333")


def _add_colorbar(im, ax) -> None:
    cb = plt.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
    cb.ax.yaxis.set_tick_params(color="white", labelcolor="white")


def plot_single(result: SimulationResult, output_dir: Optional[Path] = None,
                show: bool = True) -> Optional[Path]:
    """Four-panel visualization for one vertebral level."""
    level = result.level
    tissue = result.tissue_map
    extent = tissue.extent_mm
    res = tissue.resolution_mm

    fig, axes = plt.subplots(1, 4, figsize=(22, 6))
    fig.patch.set_facecolor(BG)
    for ax in axes:
        _style_ax(ax)

    # ── Panel 1: Tissue speed map ──
    ax = axes[0]
    im = ax.imshow(tissue.speed, extent=extent, origin="lower",
                   cmap=CMAP_TISSUE, vmin=1400, vmax=3600)
    ax.set_title(f"{level.name} Cross-Section\nAcoustic Speed (m/s)",
                 color="white", fontsize=10, pad=8)
    ax.set_xlabel("Lateral (mm)", color="white", fontsize=8)
    ax.set_ylabel("Posterior — Anterior (mm)", color="white", fontsize=8)
    _add_colorbar(im, ax)

    # Anatomical labels
    ax.text(0, 0, "cord", color="cyan", fontsize=7, ha="center", va="center")
    ax.text(0, level.csf_radius_mm * 0.7, "CSF",
            color="lightblue", fontsize=7, ha="center", va="center")

    # ── Panel 2: Acoustic intensity ──
    ax = axes[1]
    ac = np.abs(result.acoustic_field) ** 2
    ac = ac / ac.max() if ac.max() > 0 else ac
    im = ax.imshow(ac, extent=extent, origin="lower", cmap=CMAP_WAVE, vmin=0, vmax=1)
    freq_mhz = result.parameters["acoustic_freq_hz"] / 1e6
    ax.set_title(f"Acoustic Field Intensity\n{freq_mhz:.3f} MHz focused array",
                 color="white", fontsize=10, pad=8)
    ax.set_xlabel("Lateral (mm)", color="white", fontsize=8)
    _add_colorbar(im, ax)

    # ── Panel 3: Electric intensity ──
    ax = axes[2]
    el = np.abs(result.electric_field) ** 2
    el = el / el.max() if el.max() > 0 else el
    im = ax.imshow(el, extent=extent, origin="lower", cmap=CMAP_WAVE, vmin=0, vmax=1)
    efreq_mhz = result.parameters["electric_freq_hz"] / 1e6
    ax.set_title(f"Electric Field Intensity\n{efreq_mhz:.6f} MHz offset array",
                 color="white", fontsize=10, pad=8)
    ax.set_xlabel("Lateral (mm)", color="white", fontsize=8)
    _add_colorbar(im, ax)

    # ── Panel 4: Beat envelope (focal point) ──
    ax = axes[3]
    beat_smooth = gaussian_filter(result.beat_field, sigma=2)
    im = ax.imshow(beat_smooth, extent=extent, origin="lower",
                   cmap=CMAP_BEAT, vmin=0, vmax=1)
    beat_hz = result.parameters["beat_freq_hz"]
    ax.set_title(f"Interference Focal Point\n{beat_hz:.0f} Hz beat envelope",
                 color="white", fontsize=10, pad=8)
    ax.set_xlabel("Lateral (mm)", color="white", fontsize=8)
    _add_colorbar(im, ax)

    # Cord and dura boundaries (elliptical)
    theta = np.linspace(0, 2 * np.pi, 200)
    cord_ap, cord_lr = level.cord_radius_mm
    if cord_ap > 0 and cord_lr > 0:
        ax.plot(cord_lr * np.cos(theta), cord_ap * np.sin(theta),
                "w--", linewidth=0.8, alpha=0.5, label="cord boundary")
    csf_r = level.csf_radius_mm
    ax.plot(csf_r * np.cos(theta), csf_r * np.sin(theta),
            color="#aaaaff", linewidth=0.5, linestyle=":", alpha=0.4, label="dura")

    # Focal peak marker
    px, py = result.focal_peak_mm
    ax.plot(px, py, "+", color="#ffff00", markersize=12, markeredgewidth=1.5)
    ax.text(px + 2, py + 2,
            f"FWHM ~{result.fwhm_mm:.2f} mm\nStrehl {result.strehl_ratio:.1f}",
            color="#ffff00", fontsize=8)

    # Transducer element positions
    for elem in result.acoustic_array.elements:
        ax.plot(elem.x_mm, elem.y_mm, "s", color="#ff8800", markersize=6,
                markeredgecolor="white", markeredgewidth=0.5)
    ax.text(0, result.acoustic_array.elements[2].y_mm - 3,
            "acoustrode array", color="#ff8800", fontsize=7, ha="center")

    ax.legend(fontsize=6, loc="upper right",
              labelcolor="white", facecolor="#1a1a1a", edgecolor="#333333")

    plt.suptitle(
        f"Acoustrode Interference Simulation — {level.name} ({level.region.title()}) "
        f"Spinal Column Cross-Section\n"
        f"Tissue geometry from published vertebral morphometry "
        f"(Panjabi, Berry, Tan, Ko)",
        color="white", fontsize=11, y=1.01,
    )

    plt.tight_layout()

    saved_path: Optional[Path] = None
    if output_dir is not None:
        output_dir.mkdir(parents=True, exist_ok=True)
        fname = f"acoustrode_{level.name}.png"
        saved_path = output_dir / fname
        fig.savefig(saved_path, dpi=180, bbox_inches="tight", facecolor=BG)
        print(f"Saved: {saved_path}")

    if show:
        plt.show()
    else:
        plt.close(fig)

    return saved_path


def print_summary(result: SimulationResult) -> None:
    lv = result.level
    p = result.parameters
    print(f"\n{'═' * 60}")
    print(f"  {lv.name} ({lv.region}) — {p['n_elements']}-element array")
    print(f"  Acoustic: {p['acoustic_freq_hz'] / 1e6:.3f} MHz")
    print(f"  Electric: {p['electric_freq_hz'] / 1e6:.6f} MHz")
    print(f"  Beat:     {p['beat_freq_hz']:.0f} Hz")
    print(f"  Grid:     {p['grid_size']}×{p['grid_size']} "
          f"({p['resolution_mm']:.2f} mm/px, {p['domain_mm']:.1f} mm domain)")
    print(f"  Cord:     {lv.cord_ap_mm:.1f}×{lv.cord_lr_mm:.1f} mm "
          f"(AP×LR)")
    print(f"  Focal:    ({result.focal_peak_mm[0]:.2f}, "
          f"{result.focal_peak_mm[1]:.2f}) mm")
    print(f"  FWHM:     {result.fwhm_mm:.3f} mm")
    print(f"  Strehl:   {result.strehl_ratio:.1f}")
    print(f"{'═' * 60}\n")


def parse_args(argv: Optional[List[str]] = None) -> argparse.Namespace:
    p = argparse.ArgumentParser(
        description="Acoustrode wave interference simulator",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    p.add_argument("--level", default="L2",
                   help="Vertebral level (C1–S5). Default: L2")
    p.add_argument("-n", "--elements", type=int, default=5,
                   help="Transducer elements per array. Default: 5")
    p.add_argument("--acoustic-freq", type=float, default=1.0e6,
                   help="Acoustic frequency in Hz. Default: 1e6")
    p.add_argument("--electric-freq", type=float, default=1.000200e6,
                   help="Electric frequency in Hz. Default: 1.0002e6")
    p.add_argument("--resolution", type=float, default=0.15,
                   help="Grid resolution in mm. Default: 0.15")
    p.add_argument("--batch", action="store_true",
                   help="Run across multiple SCI-common levels")
    p.add_argument("--levels", nargs="+", default=None,
                   help="Levels for batch mode (default: SCI_COMMON)")
    p.add_argument("--save", action="store_true",
                   help="Save PNG to ./output/")
    p.add_argument("--output-dir", type=str, default="output",
                   help="Output directory for saved images. Default: ./output")
    p.add_argument("--no-show", action="store_true",
                   help="Don't open matplotlib window (headless)")
    p.add_argument("--json", type=str, default=None,
                   help="Export batch JSON report to this path")
    return p.parse_args(argv)


def main(argv: Optional[List[str]] = None) -> None:
    args = parse_args(argv)
    out_dir = Path(args.output_dir) if args.save else None
    show = not args.no_show

    if args.no_show:
        matplotlib.use("Agg")

    if args.batch:
        levels = args.levels or SCI_COMMON
        print(f"Batch simulation: {', '.join(levels)}")
        results = run_batch(
            levels=levels,
            n_elements=args.elements,
            acoustic_freq=args.acoustic_freq,
            electric_freq=args.electric_freq,
            resolution_mm=args.resolution,
        )
        for r in results:
            print_summary(r)
            plot_single(r, output_dir=out_dir, show=show)
        if args.json:
            export_batch_report(results, args.json)
    else:
        level = args.level.upper()
        print(f"Simulating {level}...")
        result = run_simulation(
            level_name=level,
            n_elements=args.elements,
            acoustic_freq=args.acoustic_freq,
            electric_freq=args.electric_freq,
            resolution_mm=args.resolution,
        )
        print_summary(result)
        plot_single(result, output_dir=out_dir, show=show)

    print("Done.")


if __name__ == "__main__":
    main()
