import { describe, expect, it } from 'vitest';
import {
  computeRcBode,
  evaluateRcFilterAt,
  getResistorColorBands,
  solveDividerThevenin,
  solveInductorKickback,
  solveOhm,
  solveOpAmp,
  solveParallelKcl,
  solvePhasor,
  solveRcStep,
  solveRlcSecondOrder,
} from './circuitPhysics';

describe('OSU ENGR 201–203 Circuit Physics Engine', () => {
  it('solves Ohm law and detects 0.25W resistor overheating', () => {
    const safe = solveOhm(5, 1000, 0.25);
    expect(safe.currentA).toBeCloseTo(0.005, 6);
    expect(safe.powerW).toBeCloseTo(0.025, 6);
    expect(safe.isOverheated).toBe(false);

    // 24V across 100 Ohm -> 240mA, 5.76W (burns a 1/4W resistor immediately)
    const burned = solveOhm(24, 100, 0.25);
    expect(burned.currentMa).toBeCloseTo(240, 3);
    expect(burned.powerW).toBeCloseTo(5.76, 4);
    expect(burned.isOverheated).toBe(true);
  });

  it('maps standard resistor values to IEC 4-band colors', () => {
    // 1000 Ohm -> Brown (1), Black (0), Red (x100), Gold
    const bands1k = getResistorColorBands(1000);
    expect(bands1k[0]).toBe('#92400e');
    expect(bands1k[1]).toBe('#111827');
    expect(bands1k[2]).toBe('#dc2626');
    expect(bands1k[3]).toBe('#d4af37');
  });

  it('conserves current via KCL in parallel resistive branches', () => {
    const res = solveParallelKcl(24, 12, 24);
    expect(res.i1A).toBeCloseTo(2, 6);
    expect(res.i2A).toBeCloseTo(1, 6);
    expect(res.iTotalA).toBeCloseTo(res.i1A + res.i2A, 6);
    expect(res.rEqOhm).toBeCloseTo(8, 6);
    expect(res.pTotalW).toBeCloseTo(72, 6);
  });

  it('computes Thevenin equivalent and loading voltage sag accurately', () => {
    // 24V -> 10k / 1.5k divider (~3.13V no-load); loading with 10k pulls it down
    const unloaded = solveDividerThevenin(24, 10_000, 1_500, null);
    expect(unloaded.vTh).toBeCloseTo(24 * (1500 / 11500), 5);
    expect(unloaded.rTh).toBeCloseTo((10_000 * 1_500) / 11_500, 4);
    expect(unloaded.dropPercent).toBe(0);

    const loaded = solveDividerThevenin(24, 10_000, 1_500, 2_000);
    expect(loaded.vOutLoaded).toBeLessThan(unloaded.vOutNoLoad);
    expect(loaded.dropPercent).toBeGreaterThan(35);
  });

  it('solves Op-Amp modes and clamps at supply rails', () => {
    const inv = solveOpAmp('inverting', 0.2, 1_000, 10_000, 5);
    expect(inv.idealGain).toBeCloseTo(-10, 6);
    expect(inv.vOutClamped).toBeCloseTo(-2, 6);
    expect(inv.isClipped).toBe(false);

    const clipped = solveOpAmp('non-inverting', 1.2, 1_000, 10_000, 5);
    expect(clipped.idealGain).toBeCloseTo(11, 6);
    expect(clipped.vOutIdeal).toBeCloseTo(13.2, 5);
    expect(clipped.vOutClamped).toBe(5);
    expect(clipped.isClipped).toBe(true);
  });

  it('computes AC phasor impedance and ±90° phase shift for L and C', () => {
    const r = solvePhasor(10, 50, 'R', 100);
    expect(r.currentPhaseDeg).toBeCloseTo(0, 6);
    expect(r.currentPeakA).toBeCloseTo(0.1, 6);

    const l = solvePhasor(10, 50, 'L', 0.1);
    expect(l.currentPhaseDeg).toBeCloseTo(-90, 6);
    expect(l.impedanceMagOhm).toBeCloseTo(2 * Math.PI * 50 * 0.1, 5);

    const c = solvePhasor(10, 50, 'C', 100e-6);
    expect(c.currentPhaseDeg).toBeCloseTo(90, 6);
    expect(c.impedanceMagOhm).toBeCloseTo(1 / (2 * Math.PI * 50 * 100e-6), 5);
  });

  it('matches exact -3.01 dB and ±45° at RC cutoff frequency f_c', () => {
    const r = 1_000;
    const c = 1e-6;
    const bode = computeRcBode(r, c, 'lowpass', 1, 100_000, 80);
    expect(bode.cutoffHz).toBeCloseTo(159.1549, 3);

    const lpAtFc = evaluateRcFilterAt(r, c, 'lowpass', bode.cutoffHz);
    expect(lpAtFc.magDb).toBeCloseTo(-3.0103, 3);
    expect(lpAtFc.phaseDeg).toBeCloseTo(-45, 4);

    const hpAtFc = evaluateRcFilterAt(r, c, 'highpass', bode.cutoffHz);
    expect(hpAtFc.magDb).toBeCloseTo(-3.0103, 3);
    expect(hpAtFc.phaseDeg).toBeCloseTo(45, 4);
  });

  it('computes 1st-order RC step response at 1*tau (~63.21%) and 5*tau (~99.33%)', () => {
    const r = 10_000;
    const c = 10e-6; // tau = 0.1s
    const tau = r * c;
    expect(solveRcStep(5, r, c, 0)).toBe(0);
    expect(solveRcStep(5, r, c, tau)).toBeCloseTo(5 * (1 - Math.exp(-1)), 5);
    expect(solveRcStep(5, r, c, 5 * tau)).toBeCloseTo(5 * (1 - Math.exp(-5)), 5);
  });

  it('demonstrates safe flyback clamping vs dangerous high-voltage inductive spike', () => {
    // 24V relay coil (120 Ohm -> 0.2A steady, 100mH)
    const protectedCase = solveInductorKickback(24, 120, 0.1, true, 0);
    expect(protectedCase.isDangerous).toBe(false);
    expect(protectedCase.vPeakV).toBeCloseTo(24.7, 3);

    const unprotectedCase = solveInductorKickback(24, 120, 0.1, false, 0);
    expect(unprotectedCase.isDangerous).toBe(true);
    expect(unprotectedCase.vPeakV).toBeGreaterThan(500);
  });

  it('solves 2nd-order RLC underdamped, critically-damped, and overdamped responses cleanly', () => {
    const under = solveRlcSecondOrder(10, 0.25);
    expect(under.regime).toBe('underdamped');
    expect(under.poles[0].re).toBeCloseTo(-2.5, 5);
    expect(under.poles[0].im).toBeGreaterThan(0);
    expect(under.overshootPercent).toBeGreaterThan(40);
    expect(under.stepResponse(0)).toBe(0);
    expect(under.stepResponse(10)).toBeCloseTo(1, 3);

    const crit = solveRlcSecondOrder(10, 1.0);
    expect(crit.regime).toBe('critically-damped');
    expect(crit.overshootPercent).toBe(0);
    expect(crit.stepResponse(0)).toBe(0);
    expect(crit.stepResponse(5)).toBeCloseTo(1, 3);

    const over = solveRlcSecondOrder(10, 1.8);
    expect(over.regime).toBe('overdamped');
    expect(over.poles[0].im).toBe(0);
    expect(over.poles[0].re).toBeLessThan(0);
    expect(over.poles[1].re).toBeLessThan(over.poles[0].re);
    expect(over.stepResponse(0)).toBe(0);
    expect(over.stepResponse(10)).toBeCloseTo(1, 3);
  });
});
