/**
 * Pure TypeScript circuit & signal physics engine for OSU ENGR 201 / 202 / 203.
 * Every 3D scene, oscilloscope trace, Bode plot, s-plane map, and KaTeX formula
 * reads from these deterministic solvers.
 */

export interface OhmResult {
  currentA: number;
  currentMa: number;
  powerW: number;
  isOverheated: boolean;
  heatRatio: number; // 0..2 clamped ratio against ratedW
}

export interface ParallelKclResult {
  i1A: number;
  i2A: number;
  iTotalA: number;
  rEqOhm: number;
  p1W: number;
  p2W: number;
  pTotalW: number;
}

export interface DividerTheveninResult {
  vTh: number;
  rTh: number;
  vOutNoLoad: number;
  vOutLoaded: number;
  iLoadMa: number;
  dropPercent: number;
}

export type OpAmpMode = 'inverting' | 'non-inverting' | 'differential';

export interface OpAmpResult {
  idealGain: number;
  vOutIdeal: number;
  vOutClamped: number;
  isClipped: boolean;
}

export type PhasorElementMode = 'R' | 'L' | 'C';

export interface PhasorResult {
  omega: number;
  reactanceOhm: number;
  impedanceMagOhm: number;
  /** Phase of current relative to voltage (radians): 0 for R, -pi/2 for L, +pi/2 for C */
  currentPhaseRad: number;
  currentPhaseDeg: number;
  currentPeakA: number;
}

export interface BodePoint {
  freqHz: number;
  magLinear: number;
  magDb: number;
  phaseRad: number;
  phaseDeg: number;
}

export interface RcBodeResult {
  cutoffHz: number;
  tauSec: number;
  curve: BodePoint[];
}

export interface InductorKickbackResult {
  iSteadyA: number;
  iCoilA: number;
  vSwitchNodeV: number;
  vPeakV: number;
  tauSec: number;
  isDangerous: boolean;
}

export type DampingRegime = 'underdamped' | 'critically-damped' | 'overdamped';

export interface ComplexPole {
  re: number;
  im: number;
}

export interface RlcSecondOrderResult {
  omega0: number;
  zeta: number;
  regime: DampingRegime;
  poles: [ComplexPole, ComplexPole];
  overshootPercent: number;
  settlingTime2PctSec: number;
  stepResponse: (t: number) => number;
}

const IEC_DIGIT_COLORS = [
  '#111827', // 0 Black
  '#92400e', // 1 Brown
  '#dc2626', // 2 Red
  '#f97316', // 3 Orange
  '#eab308', // 4 Yellow
  '#16a34a', // 5 Green
  '#2563eb', // 6 Blue
  '#9333ea', // 7 Violet
  '#6b7280', // 8 Gray
  '#f8fafc', // 9 White
];

/**
 * Computes standard 4-band resistor color hex codes from resistance in Ohms.
 */
export function getResistorColorBands(ohms: number): [string, string, string, string] {
  const safeOhms = Math.max(1, Math.round(ohms));
  const exp = Math.max(0, Math.floor(Math.log10(safeOhms)) - 1);
  const scaled = Math.round(safeOhms / Math.pow(10, exp));
  const d1 = Math.min(9, Math.max(0, Math.floor(scaled / 10)));
  const d2 = Math.min(9, Math.max(0, scaled % 10));
  const multIdx = Math.min(9, Math.max(0, exp));
  return [
    IEC_DIGIT_COLORS[d1],
    IEC_DIGIT_COLORS[d2],
    IEC_DIGIT_COLORS[multIdx],
    '#d4af37', // ±5% Gold tolerance band
  ];
}

/**
 * ENGR 201: Ohm's Law & Resistor Power Dissipation
 */
export function solveOhm(voltageV: number, resistanceOhm: number, ratedW = 0.25): OhmResult {
  const safeR = Math.max(0.1, resistanceOhm);
  const currentA = voltageV / safeR;
  const powerW = voltageV * currentA;
  const isOverheated = powerW > ratedW;
  const heatRatio = Math.min(2, powerW / Math.max(0.01, ratedW));
  return {
    currentA,
    currentMa: currentA * 1000,
    powerW,
    isOverheated,
    heatRatio,
  };
}

/**
 * ENGR 201: KCL & KVL on a 2-branch parallel resistive network
 */
export function solveParallelKcl(voltageV: number, r1Ohm: number, r2Ohm: number): ParallelKclResult {
  const sr1 = Math.max(0.1, r1Ohm);
  const sr2 = Math.max(0.1, r2Ohm);
  const i1A = voltageV / sr1;
  const i2A = voltageV / sr2;
  const iTotalA = i1A + i2A;
  const rEqOhm = (sr1 * sr2) / (sr1 + sr2);
  return {
    i1A,
    i2A,
    iTotalA,
    rEqOhm,
    p1W: voltageV * i1A,
    p2W: voltageV * i2A,
    pTotalW: voltageV * iTotalA,
  };
}

/**
 * ENGR 201: Voltage Divider, Loading Effect & Thevenin Equivalent
 */
export function solveDividerThevenin(
  vIn: number,
  r1Ohm: number,
  r2Ohm: number,
  rLoadOhm: number | null
): DividerTheveninResult {
  const sr1 = Math.max(1, r1Ohm);
  const sr2 = Math.max(1, r2Ohm);
  const vTh = vIn * (sr2 / (sr1 + sr2));
  const rTh = (sr1 * sr2) / (sr1 + sr2);
  const vOutNoLoad = vTh;

  if (rLoadOhm === null || !Number.isFinite(rLoadOhm)) {
    return {
      vTh,
      rTh,
      vOutNoLoad,
      vOutLoaded: vOutNoLoad,
      iLoadMa: 0,
      dropPercent: 0,
    };
  }

  const srLoad = Math.max(1, rLoadOhm);
  const vOutLoaded = vTh * (srLoad / (rTh + srLoad));
  const iLoadMa = (vOutLoaded / srLoad) * 1000;
  const dropPercent = vOutNoLoad === 0 ? 0 : ((vOutNoLoad - vOutLoaded) / vOutNoLoad) * 100;

  return {
    vTh,
    rTh,
    vOutNoLoad,
    vOutLoaded,
    iLoadMa,
    dropPercent,
  };
}

/**
 * ENGR 201: Ideal Operational Amplifier with Supply Rail Saturation
 */
export function solveOpAmp(
  mode: OpAmpMode,
  vIn: number,
  rInOhm: number,
  rFOhm: number,
  vRail: number,
  vInRef = 0
): OpAmpResult {
  const srIn = Math.max(1, rInOhm);
  const srF = Math.max(1, rFOhm);
  const safeRail = Math.max(0.5, Math.abs(vRail));

  let idealGain = 1;
  let vOutIdeal = 0;

  if (mode === 'inverting') {
    idealGain = -srF / srIn;
    vOutIdeal = idealGain * vIn;
  } else if (mode === 'non-inverting') {
    idealGain = 1 + srF / srIn;
    vOutIdeal = idealGain * vIn;
  } else {
    idealGain = srF / srIn;
    vOutIdeal = idealGain * (vIn - vInRef);
  }

  const vOutClamped = Math.max(-safeRail, Math.min(safeRail, vOutIdeal));
  const isClipped = Math.abs(vOutIdeal) > safeRail + 1e-9;

  return {
    idealGain,
    vOutIdeal,
    vOutClamped,
    isClipped,
  };
}

/**
 * ENGR 202: Sinusoidal Steady-State Phasor & Complex Impedance Z(jω)
 */
export function solvePhasor(
  vPeak: number,
  freqHz: number,
  mode: PhasorElementMode,
  value: number
): PhasorResult {
  const omega = 2 * Math.PI * Math.max(0.1, freqHz);
  const safeVal = Math.max(1e-9, value);

  let reactanceOhm = 0;
  let impedanceMagOhm = safeVal;
  let currentPhaseRad = 0;

  if (mode === 'R') {
    reactanceOhm = 0;
    impedanceMagOhm = safeVal;
    currentPhaseRad = 0;
  } else if (mode === 'L') {
    reactanceOhm = omega * safeVal;
    impedanceMagOhm = Math.max(1e-6, reactanceOhm);
    currentPhaseRad = -Math.PI / 2; // Current lags voltage by 90 deg
  } else {
    reactanceOhm = -1 / (omega * safeVal);
    impedanceMagOhm = Math.max(1e-6, Math.abs(reactanceOhm));
    currentPhaseRad = Math.PI / 2; // Current leads voltage by 90 deg
  }

  return {
    omega,
    reactanceOhm,
    impedanceMagOhm,
    currentPhaseRad,
    currentPhaseDeg: (currentPhaseRad * 180) / Math.PI,
    currentPeakA: vPeak / impedanceMagOhm,
  };
}

/**
 * ENGR 202: Single-frequency evaluation of 1st-order RC Lowpass / Highpass Filter
 */
export function evaluateRcFilterAt(
  rOhm: number,
  cFarad: number,
  mode: 'lowpass' | 'highpass',
  freqHz: number
): BodePoint {
  const tau = Math.max(1e-12, rOhm * cFarad);
  const cutoffHz = 1 / (2 * Math.PI * tau);
  const ratio = Math.max(1e-6, freqHz) / cutoffHz;

  const magLinear =
    mode === 'lowpass'
      ? 1 / Math.sqrt(1 + ratio * ratio)
      : ratio / Math.sqrt(1 + ratio * ratio);

  const phaseRad =
    mode === 'lowpass' ? -Math.atan(ratio) : Math.PI / 2 - Math.atan(ratio);

  return {
    freqHz,
    magLinear,
    magDb: 20 * Math.log10(Math.max(1e-6, magLinear)),
    phaseRad,
    phaseDeg: (phaseRad * 180) / Math.PI,
  };
}

/**
 * ENGR 202: Passive RC Filter Log-Spaced Bode Plot
 */
export function computeRcBode(
  rOhm: number,
  cFarad: number,
  mode: 'lowpass' | 'highpass',
  fMinHz = 1,
  fMaxHz = 1e5,
  points = 100
): RcBodeResult {
  const tauSec = Math.max(1e-12, rOhm * cFarad);
  const cutoffHz = 1 / (2 * Math.PI * tauSec);
  const logMin = Math.log10(Math.max(0.1, fMinHz));
  const logMax = Math.log10(Math.max(fMinHz * 10, fMaxHz));
  const count = Math.max(2, points);

  const curve: BodePoint[] = [];
  for (let i = 0; i < count; i++) {
    const frac = i / (count - 1);
    const freqHz = Math.pow(10, logMin + frac * (logMax - logMin));
    curve.push(evaluateRcFilterAt(rOhm, cFarad, mode, freqHz));
  }

  return { cutoffHz, tauSec, curve };
}

/**
 * ENGR 203: First-order RC Step Response v_C(t) = V_step * (1 - e^(-t / RC))
 */
export function solveRcStep(vStep: number, rOhm: number, cFarad: number, tSec: number): number {
  if (tSec <= 0) return 0;
  const tau = Math.max(1e-12, rOhm * cFarad);
  return vStep * (1 - Math.exp(-tSec / tau));
}

/**
 * ENGR 203: Inductive Flyback Transient when Relay Coil Switches Off
 * Demonstrates why inductive relay coils require a flyback (freewheeling) diode.
 */
export function solveInductorKickback(
  vSupply: number,
  rCoilOhm: number,
  lHenry: number,
  hasFlybackDiode: boolean,
  tAfterOpenSec: number
): InductorKickbackResult {
  const safeR = Math.max(1, rCoilOhm);
  const safeL = Math.max(1e-4, lHenry);
  const iSteadyA = vSupply / safeR;

  if (hasFlybackDiode) {
    const vDiode = 0.7;
    const tauSec = safeL / (safeR + 1.5);
    const t = Math.max(0, tAfterOpenSec);
    const decay = Math.exp(-t / tauSec);
    const iCoilA = iSteadyA * decay;
    const vPeakV = vSupply + vDiode;
    const vSwitchNodeV = vSupply + vDiode * decay;
    return {
      iSteadyA,
      iCoilA,
      vSwitchNodeV,
      vPeakV,
      tauSec,
      isDangerous: false,
    };
  }

  // Without flyback diode: switch opens into high parasitic resistance (~4.5 kOhm)
  const rOpenParasitic = 4500;
  const tauSec = safeL / rOpenParasitic;
  const t = Math.max(0, tAfterOpenSec);
  const decay = Math.exp(-t / tauSec);
  const iCoilA = iSteadyA * decay;
  const vInducedPeak = iSteadyA * rOpenParasitic;
  const vPeakV = vSupply + vInducedPeak;
  const vSwitchNodeV = vSupply + vInducedPeak * decay;

  return {
    iSteadyA,
    iCoilA,
    vSwitchNodeV,
    vPeakV,
    tauSec,
    isDangerous: vPeakV > 60,
  };
}

/**
 * ENGR 203: Second-Order RLC / Canonical Transfer Function
 * H(s) = ω0^2 / (s^2 + 2 ζ ω0 s + ω0^2)
 */
export function solveRlcSecondOrder(omega0: number, zeta: number): RlcSecondOrderResult {
  const w0 = Math.max(0.1, omega0);
  const z = Math.max(0.02, zeta);

  let regime: DampingRegime;
  let poles: [ComplexPole, ComplexPole];
  let overshootPercent = 0;
  let stepResponse: (t: number) => number;

  if (z < 0.995) {
    regime = 'underdamped';
    const wd = w0 * Math.sqrt(1 - z * z);
    const sigma = -z * w0;
    poles = [
      { re: sigma, im: wd },
      { re: sigma, im: -wd },
    ];
    overshootPercent = Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)) * 100;
    const phi = Math.acos(z);
    stepResponse = (t: number) => {
      if (t <= 0) return 0;
      return 1 - (Math.exp(sigma * t) / Math.sqrt(1 - z * z)) * Math.sin(wd * t + phi);
    };
  } else if (z <= 1.005) {
    regime = 'critically-damped';
    poles = [
      { re: -w0, im: 0 },
      { re: -w0, im: 0 },
    ];
    overshootPercent = 0;
    stepResponse = (t: number) => {
      if (t <= 0) return 0;
      return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    };
  } else {
    regime = 'overdamped';
    const rad = w0 * Math.sqrt(z * z - 1);
    const s1 = -z * w0 + rad; // slower pole (closer to origin, still < 0)
    const s2 = -z * w0 - rad; // faster pole
    poles = [
      { re: s1, im: 0 },
      { re: s2, im: 0 },
    ];
    overshootPercent = 0;
    stepResponse = (t: number) => {
      if (t <= 0) return 0;
      return 1 - (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s2 - s1);
    };
  }

  const settlingTime2PctSec =
    regime === 'overdamped' ? 4 / Math.abs(poles[0].re) : 4 / (z * w0);

  return {
    omega0: w0,
    zeta: z,
    regime,
    poles,
    overshootPercent,
    settlingTime2PctSec,
    stepResponse,
  };
}
