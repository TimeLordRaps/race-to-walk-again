"""
diy_fes_bike.py — Minimum viable DIY stationary FES cycling setup

FES cycling is not complicated. Here is what it is:
  1. Bike that doesn't move (stationary or on a trainer)
  2. Crank angle sensor — tells you WHERE in the pedal rotation you are
  3. Surface electrodes on quads (and optionally hamstrings, glutes)
  4. Stimulator — delivers timed electrical pulses to trigger contractions
  5. Microcontroller — reads crank angle, fires stimulator channels in sequence

That's it. The field makes it sound like a $40,000 device (Reck MOTOmed: $12,000+).
It isn't. The biology is simple: quads contract at 0–90° crank, relax 90–180°,
other leg quads fire 180–270°. Your legs already know this. You did it for 15 years.

Author: Tyler Roost (The TimeLord)
Date: 2026-02-23
"""

from __future__ import annotations
import math
from dataclasses import dataclass, field
from typing import Literal


# ---------------------------------------------------------------------------
# PARTS LIST — minimum viable, then upgrade path
# ---------------------------------------------------------------------------

@dataclass
class Part:
    name: str
    function: str
    min_spec: str
    budget_option: str
    budget_cost_usd: float
    upgrade_option: str
    upgrade_cost_usd: float
    source: str
    critical: bool = True
    notes: str = ""


PARTS = [
    Part(
        name="Stationary bike / trainer",
        function="Holds the cranks. Provides resistance. Keeps you stable.",
        min_spec="Any bike on a magnetic trainer OR cheap recumbent stationary bike",
        budget_option="Used upright bike (Facebook Marketplace) + $30 mag trainer",
        budget_cost_usd=60.0,
        upgrade_option="Used recumbent stationary bike — easier transfers from chair",
        upgrade_cost_usd=120.0,
        source="Facebook Marketplace, Craigslist, thrift stores",
        notes="Recumbent is better for SCI — lower transfer height, natural leg position. "
              "Upright works too. Add a back support bar if needed.",
    ),
    Part(
        name="Foot cages / straps",
        function="Feet stay on pedals when legs don't grip. Non-negotiable for SCI.",
        min_spec="Velcro closure, rigid cage, adjustable strap",
        budget_option="BOA cycling shoe cages + velcro ankle straps",
        budget_cost_usd=25.0,
        upgrade_option="Custom ortho foot cradles (3D printable — STL in /hardware/)",
        upgrade_cost_usd=15.0,
        source="Amazon, any bike shop",
        notes="Also need hip strap / lap belt if trunk control is impaired.",
    ),
    Part(
        name="Surface electrodes",
        function="Couple stimulation current to muscle without penetrating skin.",
        min_spec="4×4 inch self-adhesive, reusable, carbon/rubber. At least 4 channels.",
        budget_option="Axelgaard PALS Platinum 4×4\" (pack of 4 pairs)",
        budget_cost_usd=28.0,
        upgrade_option="Same — electrodes are not the limiting factor",
        upgrade_cost_usd=28.0,
        source="axelgaard.com, Amazon",
        notes="Placement (each session): RIGHT quad: rectus femoris (mid-thigh), vastus lateralis. "
              "LEFT quad: same. That's 4 channels = minimum cycling. Add hamstrings + glutes for 6-8ch.",
    ),
    Part(
        name="FES stimulator",
        function="Generates the biphasic charge-balanced pulses that trigger muscle contractions.",
        min_spec="Biphasic symmetric, 0–120mA, 1–100Hz, 100–500μs pulse width, ≥4 channels",
        budget_option="Zynex NexWave (used, 2-ch) × 2 units — each ~$60–100 used",
        budget_cost_usd=160.0,
        upgrade_option="RehaMove 3 (Hasomed) — open API, 8 channels, clinical grade",
        upgrade_cost_usd=800.0,
        source="eBay for used Zynex; hasomed.de for RehaMove",
        critical=True,
        notes="TENS units (cheap Amazon) usually max at 80mA and 250μs — borderline for quads, "
              "works for some people, fails for others. Try TENS first ($30) before buying more. "
              "If quads visibly contract — you're done. If not — need proper FES unit. "
              "Arduino-based DIY stimulator IS possible (OpenStim project) but requires "
              "safety isolation circuit — see /hardware/stimulator_diy.md",
    ),
    Part(
        name="Crank angle sensor",
        function="Tells the controller where in the pedal rotation the crank is. "
                 "This is what makes the stimulation coordinated, not random.",
        min_spec="Hall effect sensor + neodymium magnet on crank arm. 12-bit resolution preferred.",
        budget_option="5× Hall effect sensors (A3144) + 5× 6mm neodymium magnets",
        budget_cost_usd=8.0,
        upgrade_option="AS5048A magnetic rotary encoder (SPI, 14-bit, 0.022° resolution)",
        upgrade_cost_usd=18.0,
        source="Amazon, AliExpress, Adafruit",
        notes="Budget: glue magnet to crank arm, Hall sensor in fixed position, "
              "reads HIGH when magnet passes. Five sensors = 5 positions per revolution = 72° resolution. "
              "Good enough to distinguish quad-on vs quad-off phase. "
              "Upgrade: single encoder on bottom bracket axle = continuous angle. Much cleaner.",
    ),
    Part(
        name="Microcontroller",
        function="Reads crank angle, runs timing logic, fires stimulator triggers.",
        min_spec="Arduino Nano or Mega. 5V digital outputs. ≥4 PWM pins.",
        budget_option="Arduino Nano clone (USB-C)",
        budget_cost_usd=12.0,
        upgrade_option="Raspberry Pi Zero 2W — adds logging, WiFi, Python control loop",
        upgrade_cost_usd=15.0,
        source="Amazon, AliExpress ($3–5 for clone Nanos)",
        notes="The Nano runs the fes_controller.ino firmware in /firmware/. "
              "Reads Hall sensors → determines crank angle → fires digital output pins "
              "that trigger the stimulator's external trigger inputs (or manual channel switches).",
    ),
    Part(
        name="Relay / optocoupler board",
        function="Electrically isolates the Arduino (5V logic) from the stimulator. SAFETY.",
        min_spec="4-channel optocoupler relay board, 5V trigger, 250V isolation",
        budget_option="SainSmart 4-channel optocoupler relay board",
        budget_cost_usd=9.0,
        upgrade_option="Same — this part is fine at budget tier",
        upgrade_cost_usd=9.0,
        source="Amazon, AliExpress",
        critical=True,
        notes="DO NOT connect Arduino directly to stimulator outputs. "
              "Optical isolation protects against ground loops through your body. "
              "This is not optional. It's $9.",
    ),
    Part(
        name="Power supply",
        function="Powers Arduino + relay board. Stimulator has its own supply.",
        min_spec="5V 2A USB wall adapter or power bank",
        budget_option="Any phone charger / USB power bank",
        budget_cost_usd=0.0,
        upgrade_option="12V 3A DC adapter (if using external relay with coil voltage)",
        upgrade_cost_usd=12.0,
        source="Already have one",
        critical=False,
    ),
    Part(
        name="Trunk / back support",
        function="Maintains upright posture when core is affected.",
        min_spec="Rigid back support attached to bike seat post. Lap belt.",
        budget_option="Foam camping pad cut + zip-tied to seat back. Climbing harness lap belt.",
        budget_cost_usd=15.0,
        upgrade_option="3D printed custom back support + automotive seat belt buckle",
        upgrade_cost_usd=30.0,
        source="Hardware store + climbing shop",
        critical=False,
        notes="Check trunk control first — many AIS-C patients have enough. "
              "Add support only if needed.",
    ),
]


def print_bom():
    total_budget = sum(p.budget_cost_usd for p in PARTS)
    total_upgrade = sum(p.upgrade_cost_usd for p in PARTS)

    print("=" * 72)
    print("DIY FES CYCLING SETUP — MINIMUM VIABLE PARTS LIST")
    print("=" * 72)

    for i, p in enumerate(PARTS, 1):
        flag = " [CRITICAL]" if p.critical else ""
        print(f"\n{i}. {p.name.upper()}{flag}")
        print(f"   WHY: {p.function}")
        print(f"   SPEC: {p.min_spec}")
        print(f"   BUDGET: {p.budget_option} — ${p.budget_cost_usd:.0f}")
        print(f"   UPGRADE: {p.upgrade_option} — ${p.upgrade_cost_usd:.0f}")
        print(f"   SOURCE: {p.source}")
        if p.notes:
            print(f"   NOTE: {p.notes}")

    print()
    print("=" * 72)
    print(f"TOTAL — BUDGET BUILD:  ${total_budget:.0f}")
    print(f"TOTAL — UPGRADE BUILD: ${total_upgrade:.0f}")
    print()
    print("For comparison:")
    print("  MOTOmed Viva2 (commercial FES bike):     $12,000–$16,000")
    print("  RT300 FES Ergometer (Restorative Therapies): $14,000+")
    print("  Reck MOTOMED (clinical):                 $20,000+")
    print()
    print(f"  This build vs commercial:  ${total_budget:.0f} vs $14,000+")
    print(f"  Cost ratio:  {14000/total_budget:.0f}:1")
    print("=" * 72)


# ---------------------------------------------------------------------------
# CRANK TIMING ALGORITHM
# The actual logic that makes FES cycling work
# ---------------------------------------------------------------------------

# Crank angle convention: 0° = right pedal at top dead center (12 o'clock)
# Rotation direction: forward (clockwise when viewed from right side)

STIMULATION_WINDOWS = {
    # channel: (muscle, leg, on_angle, off_angle, intensity_pct)
    # Intensity follows a bell curve within the window (ramp up, peak, ramp down)
    "ch1_R_quad": ("quadriceps", "right", 350, 90,  100),   # right quad: TDC → 90°
    "ch2_L_quad": ("quadriceps", "left",  170, 270, 100),   # left quad: 180° offset
    "ch3_R_ham":  ("hamstrings", "right", 90,  190,  70),   # optional: right hamstring
    "ch4_L_ham":  ("hamstrings", "left",  270, 360,  70),   # optional: left hamstring
    "ch5_R_glute":("gluteus",    "right", 310, 50,   60),   # optional: right glute
    "ch6_L_glute":("gluteus",    "left",  130, 230,  60),   # optional: left glute
}


def angle_in_window(angle: float, on: float, off: float) -> bool:
    """Check if crank angle is within stimulation window (handles wraparound)."""
    angle = angle % 360
    if on <= off:
        return on <= angle <= off
    else:  # wraps around 0/360
        return angle >= on or angle <= off


def stimulation_intensity(angle: float, on: float, off: float, max_pct: float) -> float:
    """
    Intensity envelope within the stimulation window.
    Ramps up over first 15°, holds, ramps down over last 15°.
    Prevents jerk at onset/offset — smoother contraction.
    """
    if not angle_in_window(angle, on, off):
        return 0.0

    # Normalize angle within window to 0–1
    angle = angle % 360
    if on <= off:
        window_size = off - on
        pos = (angle - on) / window_size
    else:
        window_size = (360 - on) + off
        if angle >= on:
            pos = (angle - on) / window_size
        else:
            pos = (360 - on + angle) / window_size

    ramp = 15 / (window_size if window_size > 0 else 1)
    if pos < ramp:
        envelope = pos / ramp
    elif pos > (1 - ramp):
        envelope = (1 - pos) / ramp
    else:
        envelope = 1.0

    return max_pct * max(0.0, min(1.0, envelope))


def compute_all_channels(crank_angle_deg: float, active_channels: list[str] | None = None) -> dict:
    """
    Given crank angle, compute stimulation intensity (0–100%) for all channels.
    Returns dict channel → intensity pct.
    Used by firmware to set actual mA output.
    """
    if active_channels is None:
        active_channels = list(STIMULATION_WINDOWS.keys())

    result = {}
    for ch, (muscle, leg, on, off, max_pct) in STIMULATION_WINDOWS.items():
        if ch in active_channels:
            result[ch] = stimulation_intensity(crank_angle_deg, on, off, max_pct)
        else:
            result[ch] = 0.0
    return result


def print_cycle_pattern():
    """Print the full stimulation pattern for one revolution."""
    print("\nSTIMULATION PATTERN — ONE FULL CRANK REVOLUTION")
    print(f"{'Angle':>6}°  {'R_quad':>8}  {'L_quad':>8}  {'R_ham':>7}  {'L_ham':>7}  {'R_glute':>8}  {'L_glute':>8}")
    print("-" * 72)
    channels_2ch = ["ch1_R_quad", "ch2_L_quad"]
    channels_6ch = list(STIMULATION_WINDOWS.keys())
    for deg in range(0, 360, 15):
        ch = compute_all_channels(deg, channels_6ch)
        r_q = ch["ch1_R_quad"]
        l_q = ch["ch2_L_quad"]
        r_h = ch["ch3_R_ham"]
        l_h = ch["ch4_L_ham"]
        r_g = ch["ch5_R_glute"]
        l_g = ch["ch6_L_glute"]
        bar_r = "█" * int(r_q / 20)
        bar_l = "▒" * int(l_q / 20)
        print(f"  {deg:>4}°   {r_q:>6.0f}%  {l_q:>6.0f}%  {r_h:>5.0f}%  {l_h:>5.0f}%  {r_g:>6.0f}%  {l_g:>6.0f}%  {bar_r}{bar_l}")


def print_minimal_2ch_pattern():
    print("\nMINIMUM 2-CHANNEL PATTERN (just both quads — enough to start)")
    print(f"{'Angle':>6}°  {'RIGHT quad':>12}  {'LEFT quad':>12}")
    print("-" * 40)
    for deg in range(0, 360, 30):
        ch = compute_all_channels(deg, ["ch1_R_quad", "ch2_L_quad"])
        rq = ch["ch1_R_quad"]
        lq = ch["ch2_L_quad"]
        bar = ("R:" + "█" * int(rq / 20)).ljust(8) + ("L:" + "▒" * int(lq / 20))
        print(f"  {deg:>4}°   {rq:>10.0f}%  {lq:>10.0f}%   {bar}")


if __name__ == "__main__":
    print_bom()
    print_cycle_pattern()
    print_minimal_2ch_pattern()
    print()
    print("FIRMWARE: see /firmware/fes_controller_arduino.ino")
    print("HARDWARE: see /hardware/stimulator_diy.md + /hardware/wiring_diagram.svg")
    print("SAFETY:   see /SAFETY.md — read before powering anything")
    print()
    print("Start with 2 channels (both quads).")
    print("Add hamstrings after 2 weeks when quad timing is consistent.")
    print("Add glutes if cadence above 40rpm and quad control is solid.")
    print("Target training dose: 30 min × 3–5 sessions/week.")
    print("That's the dose that drives BDNF. That's the dose that starts the signal.")
