import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AlertTriangle, Cpu, ShieldCheck, Wrench, Zap } from 'lucide-react';
import { ENGR_SLIDES } from './slidesData';
import {
  computeRcBode,
  evaluateRcFilterAt,
  solveDividerThevenin,
  solveInductorKickback,
  solveOhm,
  solveOpAmp,
  solveParallelKcl,
  solvePhasor,
  solveRcStep,
  solveRlcSecondOrder,
  type OpAmpMode,
  type PhasorElementMode,
} from '../../engine/circuitPhysics';
import { LabStageEnvironment } from '../../three/LabStageEnvironment';
import {
  MobileRobotCutaway3D,
  type RobotSubsystem,
} from '../../three/components/MobileRobotCutaway3D';
import {
  DividerTheveninScene,
  KclKvlScene,
  OhmCircuitScene,
} from './scenes/DcCircuitLabScene';
import { GalvanicIsolationScene, OpAmpScene } from './scenes/IsolationOpAmpScene';
import { Phasor3DScene, RcFilter3DScene } from './scenes/PhasorFilterScene';
import {
  FlybackTransientScene,
  LaplaceSPlaneScene,
  RcTransientScene,
} from './scenes/TransientLaplaceScene';
import { OscilloscopeCanvas } from '../../components/OscilloscopeCanvas';
import { MathFormula } from '../../components/MathFormula';
import {
  CourseTagBadge,
  FaultButton,
  LabMetricTile,
  LabSegmented,
  LabSlider,
} from '../../components/LabControls';
import { CapstoneQuizPanel } from './CapstoneQuizPanel';

interface Engr201CourseViewProps {
  currentIndex: number;
  resetCounter: number;
  onSelectSlide: (idx: number) => void;
  onSelectCourse?: (courseId: string) => void;
}

export function Engr201CourseView({
  currentIndex,
  resetCounter,
  onSelectSlide,
  onSelectCourse,
}: Engr201CourseViewProps) {
  const slide = ENGR_SLIDES[currentIndex];

  // === Interactive Lab States across all 12 Slides ===
  // Slide 1: Robot Overview
  const [robotSub, setRobotSub] = useState<RobotSubsystem>('all');

  // Slide 2: Ohm's Law & Power
  const [ohmVoltage, setOhmVoltage] = useState(24);
  const [ohmResistance, setOhmResistance] = useState(2200);

  // Slide 3: KCL & KVL Parallel
  const [kclVoltage, setKclVoltage] = useState(24);
  const [kclR1, setKclR1] = useState(12);
  const [kclR2, setKclR2] = useState(6);

  // Slide 4: Voltage Divider & Thevenin
  const [divR1, setDivR1] = useState(10000);
  const [divR2, setDivR2] = useState(1500);
  const [divLoadEnabled, setDivLoadEnabled] = useState(true);
  const [divRLoad, setDivRLoad] = useState(10000);
  const [showThevenin, setShowThevenin] = useState(false);

  // Slide 5: Opto-Isolation & Dry Contact
  const [mcuPowered, setMcuPowered] = useState(true);
  const [relayCmd, setRelayCmd] = useState(true);

  // Slide 6: Op-Amp
  const [opMode, setOpMode] = useState<OpAmpMode>('non-inverting');
  const [opVinPeak, setOpVinPeak] = useState(0.45);
  const [opRf, setOpRf] = useState(10000);
  const [opRail, setOpRail] = useState(3.3);

  // Slide 7: AC Phasor
  const [phasorMode, setPhasorMode] = useState<PhasorElementMode>('L');
  const [phasorFreq, setPhasorFreq] = useState(50);

  // Slide 8: RC Filter + Bode
  const [filterMode, setFilterMode] = useState<'lowpass' | 'highpass'>('lowpass');
  const [filterR, setFilterR] = useState(10000);
  const [filterCuF, setFilterCuF] = useState(1.0);
  const [filterScopeView, setFilterScopeView] = useState<'bode' | 'time'>('bode');

  // Slide 9: 1st-Order RC Transient
  const [rcR, setRcR] = useState(10000);
  const [rcCuF, setRcCuF] = useState(10);
  const [rcCursor, setRcCursor] = useState(0.35);

  // Slide 10: Inductor Flyback Diode
  const [flybackSwitchClosed, setFlybackSwitchClosed] = useState(true);
  const [hasFlybackDiode, setHasFlybackDiode] = useState(true);
  const [flybackTimeAfterOpen, setFlybackTimeAfterOpen] = useState(0);
  const [flybackSpikeIntensity, setFlybackSpikeIntensity] = useState(0);

  // Slide 11: 2nd-Order RLC & Laplace s-Plane
  const [rlcZeta, setRlcZeta] = useState(0.25);
  const [rlcOmega0, setRlcOmega0] = useState(6.0);

  // Reset parameters when user hits Reset (R)
  useEffect(() => {
    if (resetCounter === 0) return;
    setRobotSub('all');
    setOhmVoltage(24);
    setOhmResistance(2200);
    setKclVoltage(24);
    setKclR1(12);
    setKclR2(6);
    setDivR1(10000);
    setDivR2(1500);
    setDivLoadEnabled(true);
    setDivRLoad(10000);
    setShowThevenin(false);
    setMcuPowered(true);
    setRelayCmd(true);
    setOpMode('non-inverting');
    setOpVinPeak(0.45);
    setOpRf(10000);
    setOpRail(3.3);
    setPhasorMode('L');
    setPhasorFreq(50);
    setFilterMode('lowpass');
    setFilterR(10000);
    setFilterCuF(1.0);
    setRcR(10000);
    setRcCuF(10);
    setFlybackSwitchClosed(true);
    setHasFlybackDiode(true);
    setFlybackTimeAfterOpen(0);
    setFlybackSpikeIntensity(0);
    setRlcZeta(0.25);
    setRlcOmega0(6.0);
  }, [resetCounter]);

  // Animate Slide 9 RC charging cycle cursor smoothly
  useEffect(() => {
    if (slide.id !== 'rc-transient') return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const cycleSec = 4.2;
      const frac = ((now - start) / 1000 % cycleSec) / cycleSec;
      setRcCursor(frac);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [slide.id]);

  // Animate Slide 10 inductive flyback transient decay when switch opens
  useEffect(() => {
    if (slide.id !== 'inductor-flyback' || flybackSwitchClosed) {
      setFlybackTimeAfterOpen(0);
      setFlybackSpikeIntensity(0);
      return;
    }
    let rafId = 0;
    const openedAt = performance.now();
    const tick = (now: number) => {
      const elapsedSec = (now - openedAt) / 1000;
      // Map 1.4s real animation to physical decay window
      const physScale = hasFlybackDiode ? 0.005 : 0.00018;
      setFlybackTimeAfterOpen(elapsedSec * physScale);
      const flash = Math.max(0, 1 - elapsedSec / 1.2);
      setFlybackSpikeIntensity(flash);
      if (elapsedSec < 2.2) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [slide.id, flybackSwitchClosed, hasFlybackDiode]);

  // === Derived Physics Calculations ===
  const ohmRes = useMemo(() => solveOhm(ohmVoltage, ohmResistance, 0.25), [ohmVoltage, ohmResistance]);
  const kclRes = useMemo(() => solveParallelKcl(kclVoltage, kclR1, kclR2), [kclVoltage, kclR1, kclR2]);
  const divRes = useMemo(
    () => solveDividerThevenin(24, divR1, divR2, divLoadEnabled ? divRLoad : null),
    [divR1, divR2, divLoadEnabled, divRLoad]
  );
  const opRes = useMemo(
    () => solveOpAmp(opMode, opVinPeak, 1000, opRf, opRail, 0),
    [opMode, opVinPeak, opRf, opRail]
  );
  const phasorRes = useMemo(() => {
    const val = phasorMode === 'R' ? 50 : phasorMode === 'L' ? 0.15 : 68e-6;
    return solvePhasor(12, phasorFreq, phasorMode, val);
  }, [phasorMode, phasorFreq]);

  const bodeRes = useMemo(
    () => computeRcBode(filterR, filterCuF * 1e-6, filterMode, 1, 10000, 100),
    [filterR, filterCuF, filterMode]
  );

  const rcTauSec = (rcR * rcCuF * 1e-6);
  const rcWindowSec = 0.6; // 600ms oscilloscope window
  const rcCurrentT = rcCursor * rcWindowSec;
  const rcVCapNow = solveRcStep(5, rcR, rcCuF * 1e-6, rcCurrentT);

  const kickbackRes = useMemo(
    () => solveInductorKickback(24, 120, 0.1, hasFlybackDiode, flybackTimeAfterOpen),
    [hasFlybackDiode, flybackTimeAfterOpen]
  );

  const rlcRes = useMemo(() => solveRlcSecondOrder(rlcOmega0, rlcZeta), [rlcOmega0, rlcZeta]);

  // === Slide-specific Live KaTeX Formula (multi-line wrapped for zero horizontal overflow) ===
  const liveFormulaLatex = useMemo(() => {
    switch (slide.id) {
      case 'overview':
        return String.raw`\begin{aligned}
\text{201: }& V = IR,\; P = VI \quad \longrightarrow \quad \text{202: } Z(j\omega) = R + j\omega L + \tfrac{1}{j\omega C} \\
\text{203: }& H(s) = \frac{\omega_0^2}{s^2 + 2\zeta\omega_0 s + \omega_0^2}
\end{aligned}`;
      case 'ohm-power':
        return String.raw`\begin{aligned}
I &= \frac{V}{R} = \frac{${ohmVoltage.toFixed(1)}}{${ohmResistance}} = ${ohmRes.currentMa.toFixed(1)}\,\text{mA} \\
P &= \frac{V^2}{R} = ${ohmRes.powerW.toFixed(3)}\,\text{W}
\end{aligned}`;
      case 'kcl-kvl':
        return String.raw`\begin{aligned}
I_{\text{total}} &= I_1 + I_2 = \frac{${kclVoltage}}{${kclR1}} + \frac{${kclVoltage}}{${kclR2}} \\
&= ${kclRes.i1A.toFixed(2)} + ${kclRes.i2A.toFixed(2)} = ${kclRes.iTotalA.toFixed(2)}\,\text{A}
\end{aligned}`;
      case 'divider-thevenin':
        return String.raw`\begin{aligned}
V_{\text{th}} &= ${divRes.vTh.toFixed(2)}\,\text{V},\quad R_{\text{th}} = R_1 \parallel R_2 = ${(divRes.rTh / 1000).toFixed(2)}\,\text{k}\Omega \\
V_{\text{out}} &= V_{\text{th}}\frac{R_L}{R_{\text{th}} + R_L} = ${divRes.vOutLoaded.toFixed(2)}\,\text{V}
\end{aligned}`;
      case 'opto-isolation':
        return String.raw`\begin{aligned}
V_{\text{MCU}} &\perp\!\!\!\perp V_{\text{Load}} \;\;(\text{Galvanic Isolation, No Shared GND}) \\
\text{Fail-Safe: }& V_{\text{MCU}} = 0 \implies \text{NO Dry Contact} = \text{OPEN}
\end{aligned}`;
      case 'op-amp': {
        const expr =
          opMode === 'inverting'
            ? String.raw`A_v = -\frac{R_f}{R_{\text{in}}} = ${opRes.idealGain.toFixed(1)}`
            : opMode === 'non-inverting'
            ? String.raw`A_v = 1 + \frac{R_f}{R_{\text{in}}} = ${opRes.idealGain.toFixed(1)}`
            : String.raw`A_v = \frac{R_f}{R_{\text{in}}} = ${opRes.idealGain.toFixed(1)}`;
        return String.raw`\begin{aligned}
&${expr} \\
V_{\text{out}} &= \text{clamp}\!\left(${opRes.vOutIdeal.toFixed(2)}\text{V},\,\pm ${opRail.toFixed(1)}\text{V}\right) = ${opRes.vOutClamped.toFixed(2)}\,\text{V}
\end{aligned}`;
      }
      case 'ac-phasor': {
        const zStr =
          phasorMode === 'R'
            ? `Z = R = 50\\,\\Omega`
            : phasorMode === 'L'
            ? `Z = j\\omega L = j${phasorRes.impedanceMagOhm.toFixed(1)}\\,\\Omega`
            : `Z = \\frac{1}{j\\omega C} = -j${phasorRes.impedanceMagOhm.toFixed(1)}\\,\\Omega`;
        return String.raw`${zStr},\quad \angle I - \angle V = ${phasorRes.currentPhaseDeg > 0 ? '+' : ''}${phasorRes.currentPhaseDeg.toFixed(0)}^\circ`;
      }
      case 'rc-filter-bode':
        return String.raw`\begin{aligned}
f_c &= \frac{1}{2\pi R C} = ${bodeRes.cutoffHz.toFixed(1)}\,\text{Hz} \\
|H(j\omega_c)| &= \frac{1}{\sqrt{2}} \approx -3.01\,\text{dB}
\end{aligned}`;
      case 'rc-transient':
        return String.raw`\begin{aligned}
\tau &= RC = ${(rcTauSec * 1000).toFixed(0)}\,\text{ms},\quad 5\tau = ${(rcTauSec * 5000).toFixed(0)}\,\text{ms} \\
v_C(t) &= 5\left(1 - e^{-t/\tau}\right)
\end{aligned}`;
      case 'inductor-flyback':
        return hasFlybackDiode
          ? String.raw`\begin{aligned}
v_L &= L\frac{di}{dt} \xrightarrow{\text{续流钳位}} V_{\text{peak}} = V_{cc} + 0.7 \\
&= ${kickbackRes.vPeakV.toFixed(1)}\,\text{V}\;\;(\text{Safe} < 60\,\text{V})
\end{aligned}`
          : String.raw`\begin{aligned}
v_L &= L\frac{di}{dt} \xrightarrow{\text{无续流保护!}} V_{\text{peak}} \approx ${kickbackRes.vPeakV.toFixed(0)}\,\text{V} \\
&\gg 60\,\text{V MOSFET Breakdown!}
\end{aligned}`;
      case 'rlc-laplace':
        return String.raw`\begin{aligned}
H(s) &= \frac{${(rlcOmega0 * rlcOmega0).toFixed(1)}}{s^2 + ${(2 * rlcZeta * rlcOmega0).toFixed(2)}s + ${(rlcOmega0 * rlcOmega0).toFixed(1)}} \\
\zeta &= ${rlcZeta.toFixed(2)},\quad M_p = ${rlcRes.overshootPercent.toFixed(1)}\%
\end{aligned}`;
      default:
        return String.raw`\text{ENGR 201 (DC)} + \text{202 (AC)} + \text{203 (Laplace)}`;
    }
  }, [
    slide.id,
    ohmVoltage,
    ohmResistance,
    ohmRes,
    kclVoltage,
    kclR1,
    kclR2,
    kclRes,
    divRes,
    opMode,
    opRes,
    opRail,
    phasorMode,
    phasorRes,
    filterR,
    filterCuF,
    bodeRes,
    rcTauSec,
    hasFlybackDiode,
    kickbackRes,
    rlcOmega0,
    rlcZeta,
    rlcRes,
  ]);

  // === Slide-specific Oscilloscope / Bode Plot ===
  const renderInstrument = () => {
    if (slide.id === 'op-amp') {
      return (
        <OscilloscopeCanvas
          mode="waveform"
          title="REALTIME OSCILLOSCOPE · OP-AMP INPUT vs AMPLIFIED / CLIPPED OUTPUT"
          yMin={-(opRail + 1.2)}
          yMax={opRail + 1.2}
          yUnit="V"
          xLabel="Time →"
          referenceLines={[
            { yValue: opRail, color: '#fb7185', label: `+V_rail (+${opRail.toFixed(1)}V)` },
            { yValue: -opRail, color: '#fb7185', label: `-V_rail (-${opRail.toFixed(1)}V)` },
          ]}
          channels={[
            {
              label: `CH1 V_in (${opVinPeak.toFixed(2)}Vp)`,
              color: '#22d3ee',
              dashed: true,
              sample: (x, t) => opVinPeak * Math.sin(x * Math.PI * 4 - t * 2.8),
            },
            {
              label: `CH2 V_out (${opRes.isClipped ? 'CLIPPED!' : 'Linear'})`,
              color: opRes.isClipped ? '#fb7185' : '#10b981',
              sample: (x, t) => {
                const vin = opVinPeak * Math.sin(x * Math.PI * 4 - t * 2.8);
                return solveOpAmp(opMode, vin, 1000, opRf, opRail, 0).vOutClamped;
              },
            },
          ]}
        />
      );
    }

    if (slide.id === 'ac-phasor') {
      return (
        <OscilloscopeCanvas
          mode="waveform"
          title={`AC STEADY-STATE SCOPE · f = ${phasorFreq}Hz · Phase Shift = ${phasorRes.currentPhaseDeg}°`}
          yMin={-14}
          yMax={14}
          yUnit=""
          xLabel="ωt →"
          channels={[
            {
              label: 'CH1 Voltage V(t) (12Vp)',
              color: '#22d3ee',
              sample: (x, t) => 12 * Math.sin(x * Math.PI * 4 - t * (1.2 + phasorFreq / 35)),
            },
            {
              label: 'CH2 Current I(t) (scaled)',
              color: '#f59e0b',
              sample: (x, t) =>
                9 *
                Math.sin(
                  x * Math.PI * 4 - t * (1.2 + phasorFreq / 35) + phasorRes.currentPhaseRad
                ),
            },
          ]}
        />
      );
    }

    if (slide.id === 'rc-filter-bode') {
      if (filterScopeView === 'bode') {
        return (
          <OscilloscopeCanvas
            mode="bode"
            title={`BODE PLOT · ${filterMode.toUpperCase()} RC FILTER (fc = ${bodeRes.cutoffHz.toFixed(1)}Hz)`}
            cutoffHz={bodeRes.cutoffHz}
            curve={bodeRes.curve}
            signalFreqHz={5}
            noiseFreqHz={600}
          />
        );
      }
      const sigEval = evaluateRcFilterAt(filterR, filterCuF * 1e-6, filterMode, 5);
      const noiseEval = evaluateRcFilterAt(filterR, filterCuF * 1e-6, filterMode, 600);
      return (
        <OscilloscopeCanvas
          mode="waveform"
          title="TIME-DOMAIN FILTER SCOPE · 5Hz 按键有效信号 + 600Hz 抖动毛刺"
          yMin={-2.2}
          yMax={2.2}
          yUnit="V"
          xLabel="Time →"
          channels={[
            {
              label: 'CH1 Raw Input (5Hz + 600Hz噪声)',
              color: '#f59e0b',
              dashed: true,
              sample: (x, t) =>
                1.2 * Math.sin(x * Math.PI * 2 - t * 2.0) +
                0.55 * Math.sin(x * Math.PI * 28 - t * 18),
            },
            {
              label: 'CH2 Filtered Output',
              color: '#10b981',
              sample: (x, t) =>
                1.2 *
                  sigEval.magLinear *
                  Math.sin(x * Math.PI * 2 - t * 2.0 + sigEval.phaseRad) +
                0.55 *
                  noiseEval.magLinear *
                  Math.sin(x * Math.PI * 28 - t * 18 + noiseEval.phaseRad),
            },
          ]}
        />
      );
    }

    if (slide.id === 'rc-transient') {
      return (
        <OscilloscopeCanvas
          mode="waveform"
          title={`1ST-ORDER RC STEP RESPONSE · τ = ${(rcTauSec * 1000).toFixed(0)}ms (窗口 0–600ms)`}
          yMin={-0.3}
          yMax={5.8}
          yUnit="V"
          xLabel="0 → 600ms"
          animate={false}
          cursorXNorm={rcCursor}
          referenceLines={[
            { yValue: 5.0, color: '#64748b', label: 'V_step = 5.0V' },
            { yValue: 5 * 0.632, color: '#f59e0b', label: '1τ = 63.2% (3.16V)' },
          ]}
          channels={[
            {
              label: 'CH1 Ideal Step Input (5V)',
              color: '#94a3b8',
              dashed: true,
              sample: (x) => (x > 0.02 ? 5 : 0),
            },
            {
              label: 'CH2 Capacitor v_C(t)',
              color: '#22d3ee',
              sample: (x) => solveRcStep(5, rcR, rcCuF * 1e-6, Math.max(0, x - 0.02) * rcWindowSec),
            },
          ]}
        />
      );
    }

    if (slide.id === 'inductor-flyback') {
      const yMax = hasFlybackDiode ? 80 : 1050;
      return (
        <OscilloscopeCanvas
          mode="waveform"
          title={
            hasFlybackDiode
              ? 'MOSFET DRAIN VOLTAGE · 续流二极管安全钳位 (Peak 24.7V)'
              : '⚠ MOSFET DRAIN VOLTAGE · 无续流保护千伏反峰 (Peak > 900V!)'
          }
          yMin={-10}
          yMax={yMax}
          yUnit="V"
          xLabel="Switch Open Event →"
          animate={false}
          referenceLines={[
            { yValue: 60, color: '#fb7185', label: '60V MOSFET 击穿红线' },
            { yValue: 24, color: '#38bdf8', label: '24V 电源母线' },
          ]}
          channels={[
            {
              label: hasFlybackDiode ? 'CH1 V_DS (Protected)' : 'CH1 V_DS (UNPROTECTED SPIKE!)',
              color: hasFlybackDiode ? '#10b981' : '#fb7185',
              sample: (x) => {
                if (flybackSwitchClosed || x < 0.25) return 0.2; // Switch ON pulls drain near GND
                const tWindow = hasFlybackDiode ? 0.008 : 0.00025;
                const tAfter = ((x - 0.25) / 0.75) * tWindow;
                return solveInductorKickback(24, 120, 0.1, hasFlybackDiode, tAfter).vSwitchNodeV;
              },
            },
          ]}
        />
      );
    }

    if (slide.id === 'rlc-laplace') {
      return (
        <OscilloscopeCanvas
          mode="waveform"
          title={`2ND-ORDER RLC STEP RESPONSE · ζ = ${rlcZeta.toFixed(2)} · Overshoot = ${rlcRes.overshootPercent.toFixed(1)}%`}
          yMin={-0.1}
          yMax={1.75}
          yUnit=""
          xLabel="t = 0 → 3.5s"
          animate={false}
          referenceLines={[
            { yValue: 1.0, color: '#64748b', label: '目标稳态 1.0' },
          ]}
          channels={[
            {
              label: `CH1 y(t) [${rlcRes.regime}]`,
              color: rlcRes.regime === 'underdamped' ? '#f59e0b' : '#10b981',
              sample: (x) => rlcRes.stepResponse(x * 3.5),
            },
          ]}
        />
      );
    }

    return null;
  };

  // === Slide-specific Right Panel Interactive Controls ===
  const renderControls = () => {
    switch (slide.id) {
      case 'overview':
        return (
          <LabSegmented<RobotSubsystem>
            label="透视高亮移动机器人子系统"
            value={robotSub}
            onChange={setRobotSub}
            options={[
              { value: 'all', label: '全机总览' },
              { value: '201', label: '201 供电/隔离' },
              { value: '202', label: '202 滤波/传感' },
              { value: '203', label: '203 电机/总线' },
            ]}
          />
        );

      case 'ohm-power':
        return (
          <div className="space-y-3">
            <LabSlider
              label="直流电源电压 V"
              valueDisplay={`${ohmVoltage.toFixed(1)} V`}
              min={3.3}
              max={24}
              step={0.1}
              value={ohmVoltage}
              onChange={setOhmVoltage}
              accent="amber"
            />
            <LabSlider
              label="限流电阻 R"
              valueDisplay={ohmResistance >= 1000 ? `${(ohmResistance / 1000).toFixed(2)} kΩ` : `${ohmResistance} Ω`}
              min={50}
              max={5000}
              step={50}
              value={ohmResistance}
              onChange={setOhmResistance}
              accent="cyan"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="回路电流 I"
                value={`${ohmRes.currentMa.toFixed(1)} mA`}
                status="normal"
              />
              <LabMetricTile
                label="耗散功率 P (额定0.25W)"
                value={`${ohmRes.powerW.toFixed(3)} W`}
                sub={ohmRes.isOverheated ? '超过 1/4W 额定值，冒烟烧毁！' : '温升安全'}
                status={ohmRes.isOverheated ? 'danger' : 'good'}
              />
            </div>
            <FaultButton
              active={ohmRes.isOverheated}
              onClick={() => {
                setOhmVoltage(24);
                setOhmResistance(100);
              }}
            >
              <Zap className="w-3.5 h-3.5" />
              一键复现新手烧电阻事故（24V / 100Ω）
            </FaultButton>
          </div>
        );

      case 'kcl-kvl':
        return (
          <div className="space-y-3">
            <LabSlider
              label="电池母线电压 V_bus"
              valueDisplay={`${kclVoltage.toFixed(0)} V`}
              min={12}
              max={28}
              step={1}
              value={kclVoltage}
              onChange={setKclVoltage}
              accent="amber"
            />
            <LabSlider
              label="支路1（Jetson+LiDAR 等效 R1）"
              valueDisplay={`${kclR1} Ω`}
              min={4}
              max={48}
              step={2}
              value={kclR1}
              onChange={setKclR1}
              accent="cyan"
            />
            <LabSlider
              label="支路2（双轮电机等效 R2）"
              valueDisplay={`${kclR2} Ω`}
              min={2}
              max={36}
              step={1}
              value={kclR2}
              onChange={setKclR2}
              accent="emerald"
            />
            <div className="grid grid-cols-3 gap-2">
              <LabMetricTile label="I1 计算域" value={`${kclRes.i1A.toFixed(2)} A`} />
              <LabMetricTile label="I2 电机域" value={`${kclRes.i2A.toFixed(2)} A`} status="good" />
              <LabMetricTile
                label="总电流 I总"
                value={`${kclRes.iTotalA.toFixed(2)} A`}
                sub={`${kclRes.pTotalW.toFixed(0)} W`}
                status={kclRes.iTotalA > 8 ? 'warn' : 'normal'}
              />
            </div>
          </div>
        );

      case 'divider-thevenin':
        return (
          <div className="space-y-3">
            <LabSegmented<'raw' | 'thevenin'>
              label="电路视图模式"
              value={showThevenin ? 'thevenin' : 'raw'}
              onChange={(v) => setShowThevenin(v === 'thevenin')}
              options={[
                { value: 'raw', label: '原始 R1/R2 分压电路' },
                { value: 'thevenin', label: '戴维南等效黑盒 (Vth, Rth)' },
              ]}
            />
            <LabSlider
              label="上分压电阻 R1 (24V 输入)"
              valueDisplay={`${(divR1 / 1000).toFixed(1)} kΩ`}
              min={2000}
              max={100000}
              step={2000}
              value={divR1}
              onChange={setDivR1}
            />
            <LabSlider
              label="下分压电阻 R2"
              valueDisplay={`${(divR2 / 1000).toFixed(1)} kΩ`}
              min={500}
              max={20000}
              step={500}
              value={divR2}
              onChange={setDivR2}
              accent="amber"
            />
            <LabSlider
              label={`后级负载阻值 R_load ${divLoadEnabled ? '' : '(已断开)'}`}
              valueDisplay={divLoadEnabled ? `${(divRLoad / 1000).toFixed(1)} kΩ` : '∞ (空载)'}
              min={1000}
              max={100000}
              step={1000}
              value={divRLoad}
              onChange={(v) => {
                setDivLoadEnabled(true);
                setDivRLoad(v);
              }}
              accent="rose"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="空载 V_th / 内阻 R_th"
                value={`${divRes.vTh.toFixed(2)}V / ${(divRes.rTh / 1000).toFixed(1)}kΩ`}
              />
              <LabMetricTile
                label="带载实测 V_out"
                value={`${divRes.vOutLoaded.toFixed(2)} V`}
                sub={`电压跌落 -${divRes.dropPercent.toFixed(1)}%`}
                status={divRes.dropPercent > 15 ? 'danger' : 'good'}
              />
            </div>
            <FaultButton
              variant="action"
              active={!divLoadEnabled}
              onClick={() => setDivLoadEnabled((v) => !v)}
            >
              {divLoadEnabled ? '断开后级负载（对比空载电压）' : '重新接入 MCU ADC 负载'}
            </FaultButton>
          </div>
        );

      case 'opto-isolation':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="控制侧 MCU 状态"
                value={mcuPowered ? '3.3V 正常在线' : '0V 断电/死机'}
                status={mcuPowered ? 'good' : 'danger'}
              />
              <LabMetricTile
                label="24V 工业负载侧状态"
                value={mcuPowered && relayCmd ? '干接点闭合触发中' : '常开释放 · 安全断开'}
                sub="强弱电无共地"
                status="good"
              />
            </div>
            <FaultButton
              variant="action"
              active={relayCmd && mcuPowered}
              onClick={() => setRelayCmd((v) => !v)}
            >
              <Cpu className="w-3.5 h-3.5" />
              {relayCmd ? '撤销 MCU 触发指令（断开干接点）' : 'MCU 下发外设闭合触发指令'}
            </FaultButton>
            <FaultButton
              variant="danger"
              active={!mcuPowered}
              onClick={() => setMcuPowered((v) => !v)}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {mcuPowered ? '注入故障：切断控制板供电 / 模拟死机' : '恢复控制板 3.3V 供电'}
            </FaultButton>
          </div>
        );

      case 'op-amp':
        return (
          <div className="space-y-3">
            <LabSegmented<OpAmpMode>
              label="运放拓扑模式 (R_in = 1.0 kΩ)"
              value={opMode}
              onChange={setOpMode}
              options={[
                { value: 'non-inverting', label: '同相放大' },
                { value: 'inverting', label: '反相放大' },
                { value: 'differential', label: '差分放大' },
              ]}
            />
            <LabSlider
              label="传感器输入峰值 V_in"
              valueDisplay={`${opVinPeak.toFixed(2)} V`}
              min={0.05}
              max={1.2}
              step={0.05}
              value={opVinPeak}
              onChange={setOpVinPeak}
              accent="cyan"
            />
            <LabSlider
              label="反馈电阻 R_f"
              valueDisplay={`${(opRf / 1000).toFixed(1)} kΩ`}
              min={1000}
              max={20000}
              step={500}
              value={opRf}
              onChange={setOpRf}
              accent="amber"
            />
            <LabSlider
              label="运放供电轨 ±V_rail"
              valueDisplay={`±${opRail.toFixed(1)} V`}
              min={2.5}
              max={12.0}
              step={0.1}
              value={opRail}
              onChange={setOpRail}
              accent="emerald"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile label="理论增益 Av" value={`${opRes.idealGain.toFixed(1)} x`} />
              <LabMetricTile
                label="输出状态"
                value={opRes.isClipped ? '⚠ 电源轨削波' : '线性放大正常'}
                sub={`峰值 ${opRes.vOutClamped.toFixed(2)} V`}
                status={opRes.isClipped ? 'danger' : 'good'}
              />
            </div>
          </div>
        );

      case 'ac-phasor':
        return (
          <div className="space-y-3">
            <LabSegmented<PhasorElementMode>
              label="切换交流元件观察 3D 相量夹角"
              value={phasorMode}
              onChange={setPhasorMode}
              options={[
                { value: 'R', label: '纯电阻 R (0°)' },
                { value: 'L', label: '纯电感 L (-90°)' },
                { value: 'C', label: '纯电容 C (+90°)' },
              ]}
            />
            <LabSlider
              label="交流信号频率 f"
              valueDisplay={`${phasorFreq} Hz`}
              min={10}
              max={120}
              step={5}
              value={phasorFreq}
              onChange={setPhasorFreq}
              accent="cyan"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="复阻抗模长 |Z(jω)|"
                value={`${phasorRes.impedanceMagOhm.toFixed(1)} Ω`}
              />
              <LabMetricTile
                label="电流相对相位"
                value={`${phasorRes.currentPhaseDeg > 0 ? '+' : ''}${phasorRes.currentPhaseDeg}°`}
                sub={
                  phasorMode === 'L'
                    ? '感性：电流滞后电压'
                    : phasorMode === 'C'
                    ? '容性：电流超前电压'
                    : '阻性：同相无偏移'
                }
                status="normal"
              />
            </div>
          </div>
        );

      case 'rc-filter-bode':
        return (
          <div className="space-y-3">
            <LabSegmented<'lowpass' | 'highpass'>
              label="无源滤波器拓扑"
              value={filterMode}
              onChange={setFilterMode}
              options={[
                { value: 'lowpass', label: '低通 Low-Pass（消抖）' },
                { value: 'highpass', label: '高通 High-Pass（隔直）' },
              ]}
            />
            <LabSegmented<'bode' | 'time'>
              label="左下角仪器视图"
              value={filterScopeView}
              onChange={setFilterScopeView}
              options={[
                { value: 'bode', label: '波特图 (dB / 相位)' },
                { value: 'time', label: '示波器 (消噪实测)' },
              ]}
            />
            <LabSlider
              label="电阻 R"
              valueDisplay={`${(filterR / 1000).toFixed(1)} kΩ`}
              min={1000}
              max={50000}
              step={1000}
              value={filterR}
              onChange={setFilterR}
            />
            <LabSlider
              label="电容 C"
              valueDisplay={`${filterCuF.toFixed(2)} μF`}
              min={0.05}
              max={4.7}
              step={0.05}
              value={filterCuF}
              onChange={setFilterCuF}
              accent="amber"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="-3dB 截止频率 fc"
                value={`${bodeRes.cutoffHz.toFixed(1)} Hz`}
                status="good"
              />
              <LabMetricTile
                label="600Hz 噪声衰减"
                value={`${evaluateRcFilterAt(filterR, filterCuF * 1e-6, filterMode, 600).magDb.toFixed(1)} dB`}
              />
            </div>
          </div>
        );

      case 'rc-transient':
        return (
          <div className="space-y-3">
            <LabSlider
              label="上拉/线缆电阻 R"
              valueDisplay={`${(rcR / 1000).toFixed(1)} kΩ`}
              min={2000}
              max={40000}
              step={1000}
              value={rcR}
              onChange={setRcR}
            />
            <LabSlider
              label="寄生/滤波电容 C"
              valueDisplay={`${rcCuF.toFixed(1)} μF`}
              min={1}
              max={25}
              step={1}
              value={rcCuF}
              onChange={setRcCuF}
              accent="amber"
            />
            <div className="grid grid-cols-3 gap-2">
              <LabMetricTile label="时间常数 τ" value={`${(rcTauSec * 1000).toFixed(0)} ms`} />
              <LabMetricTile label="99.3% 建立 5τ" value={`${(rcTauSec * 5000).toFixed(0)} ms`} status="warn" />
              <LabMetricTile label="实时 v_C(t)" value={`${rcVCapNow.toFixed(2)} V`} status="good" />
            </div>
          </div>
        );

      case 'inductor-flyback':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="续流二极管 1N4007"
                value={hasFlybackDiode ? '已并联保护' : '⚠ 已拔掉！'}
                status={hasFlybackDiode ? 'good' : 'danger'}
              />
              <LabMetricTile
                label="开关关断反峰 V_peak"
                value={`${kickbackRes.vPeakV.toFixed(1)} V`}
                sub={kickbackRes.isDangerous ? '击穿 60V MOSFET!' : '安全钳位 < 25V'}
                status={kickbackRes.isDangerous ? 'danger' : 'good'}
              />
            </div>
            <FaultButton
              variant="action"
              active={!flybackSwitchClosed}
              onClick={() => setFlybackSwitchClosed((v) => !v)}
            >
              <Zap className="w-3.5 h-3.5" />
              {flybackSwitchClosed ? '点击断开 MOSFET 开关（触发电感瞬态）' : '重新闭合 MOSFET 蓄能（恢复 200mA）'}
            </FaultButton>
            <FaultButton
              variant="danger"
              active={!hasFlybackDiode}
              onClick={() => {
                setHasFlybackDiode((v) => !v);
                setFlybackSwitchClosed(true);
              }}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {hasFlybackDiode ? '拔掉续流二极管（做危险反峰对比实验）' : '重新焊回续流二极管 1N4007'}
            </FaultButton>
          </div>
        );

      case 'rlc-laplace':
        return (
          <div className="space-y-3">
            <LabSlider
              label="阻尼比 ζ（拖动观察 3D 极点轨迹）"
              valueDisplay={`${rlcZeta.toFixed(2)} (${
                rlcRes.regime === 'underdamped'
                  ? '欠阻尼'
                  : rlcRes.regime === 'critically-damped'
                  ? '临界阻尼'
                  : '过阻尼'
              })`}
              min={0.08}
              max={2.0}
              step={0.02}
              value={rlcZeta}
              onChange={setRlcZeta}
              accent="amber"
            />
            <LabSlider
              label="无阻尼自然频率 ω₀"
              valueDisplay={`${rlcOmega0.toFixed(1)} rad/s`}
              min={3.0}
              max={10.0}
              step={0.5}
              value={rlcOmega0}
              onChange={setRlcOmega0}
              accent="cyan"
            />
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setRlcZeta(0.18)}
                className="px-2 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 text-[11px] font-mono text-amber-200 hover:bg-amber-500/15 cursor-pointer"
              >
                无终端电阻 (ζ=0.18)
              </button>
              <button
                type="button"
                onClick={() => setRlcZeta(0.71)}
                className="px-2 py-1.5 rounded-lg bg-slate-900 border border-cyan-500/40 text-[11px] font-mono text-cyan-200 hover:bg-cyan-500/15 cursor-pointer"
              >
                最优工程 (ζ=0.71)
              </button>
              <button
                type="button"
                onClick={() => setRlcZeta(1.0)}
                className="px-2 py-1.5 rounded-lg bg-slate-900 border border-emerald-500/40 text-[11px] font-mono text-emerald-200 hover:bg-emerald-500/15 cursor-pointer"
              >
                临界无超调 (ζ=1.0)
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="最大超调量 Mp"
                value={`${rlcRes.overshootPercent.toFixed(1)} %`}
                status={rlcRes.overshootPercent > 20 ? 'warn' : 'good'}
              />
              <LabMetricTile
                label="2% 稳定时间 Ts"
                value={`${rlcRes.settlingTime2PctSec.toFixed(2)} s`}
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // === Single Persistent R3F 3D Scene Router ===
  const render3DScene = () => {
    switch (slide.id) {
      case 'overview':
      case 'capstone-quiz':
        return (
          <MobileRobotCutaway3D
            highlight={slide.id === 'capstone-quiz' ? 'all' : robotSub}
            onSelectSubsystem={setRobotSub}
          />
        );
      case 'ohm-power':
        return (
          <OhmCircuitScene
            voltageV={ohmVoltage}
            resistanceOhm={ohmResistance}
            result={ohmRes}
          />
        );
      case 'kcl-kvl':
        return (
          <KclKvlScene
            voltageV={kclVoltage}
            r1Ohm={kclR1}
            r2Ohm={kclR2}
            result={kclRes}
          />
        );
      case 'divider-thevenin':
        return (
          <DividerTheveninScene
            vIn={24}
            r1Ohm={divR1}
            r2Ohm={divR2}
            rLoadOhm={divLoadEnabled ? divRLoad : null}
            showThevenin={showThevenin}
            result={divRes}
          />
        );
      case 'opto-isolation':
        return (
          <GalvanicIsolationScene
            mcuPowered={mcuPowered}
            commandActive={relayCmd}
          />
        );
      case 'op-amp':
        return (
          <OpAmpScene
            mode={opMode}
            rInOhm={1000}
            rFOhm={opRf}
            result={opRes}
          />
        );
      case 'ac-phasor':
        return (
          <Phasor3DScene
            mode={phasorMode}
            freqHz={phasorFreq}
            phasor={phasorRes}
          />
        );
      case 'rc-filter-bode':
        return (
          <RcFilter3DScene
            mode={filterMode}
            rOhm={filterR}
            cMicroF={filterCuF}
            cutoffHz={bodeRes.cutoffHz}
          />
        );
      case 'rc-transient':
        return (
          <RcTransientScene
            rOhm={rcR}
            cMicroF={rcCuF}
            chargeRatio={rcVCapNow / 5}
            vCapNow={rcVCapNow}
          />
        );
      case 'inductor-flyback':
        return (
          <FlybackTransientScene
            switchClosed={flybackSwitchClosed}
            hasFlybackDiode={hasFlybackDiode}
            kickback={kickbackRes}
            spikeIntensity={flybackSpikeIntensity}
          />
        );
      case 'rlc-laplace':
        return <LaplaceSPlaneScene rlc={rlcRes} />;
      default:
        return null;
    }
  };

  const isCapstone = slide.id === 'capstone-quiz';

  return (
    <div className="h-full w-full p-3 lg:p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 overflow-hidden">
      {/* LEFT STAGE: Persistent Single WebGL Canvas (+ Live Oscilloscope on Scope Slides) */}
      <section
        className={`${
          isCapstone ? 'hidden lg:flex lg:col-span-4' : 'flex lg:col-span-7 xl:col-span-8'
        } flex-col gap-3 min-h-0 h-full`}
      >
        {/* 3D WebGL Interactive Lab Viewport */}
        <div
          className={`relative w-full rounded-2xl overflow-hidden border border-cyan-500/25 bg-[#060913] shadow-[0_0_32px_rgba(8,47,73,0.45)] ${
            slide.hasScope ? 'flex-[1.35] min-h-[240px]' : 'flex-1 min-h-[300px]'
          }`}
        >
          {/* Floating Corner Telemetry Pill */}
          <div className="absolute top-3 left-3 z-10 pointer-events-none flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-slate-950/80 border border-cyan-500/30 text-[10px] font-mono text-cyan-300 backdrop-blur-md">
              WEBGL 3D LAB · 拖拽旋转 / 滚轮缩放
            </span>
          </div>

          <Canvas
            dpr={[1, 2]}
            camera={{ position: slide.cameraPosition ?? [0, 2.8, 5.6], fov: 44 }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
          >
            <LabStageEnvironment
              cameraPosition={slide.cameraPosition ?? [0, 2.8, 5.6]}
              cameraTarget={slide.cameraTarget ?? [0, 0, 0]}
              resetCounter={resetCounter}
            />
            {render3DScene()}
          </Canvas>
        </div>

        {/* Optional Bottom 60fps Oscilloscope / Bode Plotter */}
        {slide.hasScope && (
          <div className="flex-1 min-h-[190px] max-h-[270px] w-full">{renderInstrument()}</div>
        )}
      </section>

      {/* RIGHT STAGE: Narrative, Live KaTeX Formulas, Controls & Engineering Link (or Capstone Quiz) */}
      <section
        className={`${
          isCapstone ? 'col-span-1 lg:col-span-8' : 'col-span-1 lg:col-span-5 xl:col-span-4'
        } min-h-0 h-full overflow-hidden`}
      >
        {isCapstone ? (
          <CapstoneQuizPanel
            onJumpToSlide={onSelectSlide}
            onSelectCourse={onSelectCourse}
          />
        ) : (
          <div className="h-full rounded-2xl border border-cyan-500/20 bg-slate-950/80 backdrop-blur-md p-4 lg:p-5 flex flex-col gap-3.5 overflow-y-auto">
            {/* Title Block */}
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <CourseTagBadge tag={slide.courseTag} />
                <span className="text-[11px] font-mono text-slate-500">
                  SLIDE {slide.index.toString().padStart(2, '0')} / {ENGR_SLIDES.length}
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-100 leading-snug">{slide.title}</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{slide.subtitle}</p>
            </div>

            {/* Live Dynamic KaTeX Formula Card */}
            <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-cyan-500/25 shadow-inner text-[13px]">
              <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-400/80 mb-0.5">
                Live Equation · 参数实时联动
              </div>
              <MathFormula latex={liveFormulaLatex} />
            </div>

            {/* Interactive Hardware Controls */}
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
              <div className="text-[11px] font-mono font-semibold text-slate-300 uppercase tracking-wider">
                实验参数控制台
              </div>
              {renderControls()}
            </div>

            {/* Key Takeaways */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono font-semibold text-slate-400 uppercase tracking-wider">
                核心物理直觉
              </div>
              <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                {slide.keyTakeaways.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Embodied AI & Robotics Engineering Mapping Callout */}
            <div className="mt-auto p-3.5 rounded-xl bg-gradient-to-br from-amber-950/35 to-slate-900/80 border border-amber-500/35">
              <div className="flex flex-wrap items-center gap-1.5 text-amber-300 text-xs font-semibold leading-snug">
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 shrink-0">
                  {slide.engineeringLink.badge}
                </span>
                <span>{slide.engineeringLink.title}</span>
              </div>
              <p className="text-xs text-amber-100/85 mt-1.5 leading-relaxed">
                {slide.engineeringLink.summary}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
