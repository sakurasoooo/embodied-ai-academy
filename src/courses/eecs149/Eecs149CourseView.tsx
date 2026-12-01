import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AlertTriangle, ShieldAlert, ShieldCheck, Wrench, Zap } from 'lucide-react';
import { EECS149_QUIZ_QUESTIONS, EECS149_SLIDES } from './slidesData';
import {
  analyzeIsrLatency,
  analyzeRealTimeSchedule,
  evaluateDoorHsm,
  evaluateWatchdogSystem,
  simulateBackoffAndShadow,
  simulateCanArbitration,
  simulateHybridBraking,
  simulatePriorityInversion,
  simulateTimeTriggeredLease,
  verifyElevatorLtl,
  type DoorHsmEvent,
  type DoorHsmSnapshot,
  type PeriodicTaskSpec,
  type SchedulingPolicy,
} from '../../engine/cpsEngine';
import { LabStageEnvironment } from '../../three/LabStageEnvironment';
import {
  CpsOverviewScene,
  HsmStatechartScene,
  type CpsPillar,
} from './scenes/CpsOverviewAndHsmScene';
import {
  HybridBrakingScene,
  IsrConcurrencyScene,
} from './scenes/HybridAndConcurrencyScene';
import {
  PriorityInversionScene,
  RmsEdfScene,
} from './scenes/RtosSchedulingScene';
import {
  CanArbitrationScene,
  LtlVerificationScene,
  MqttShadowScene,
  TimeTriggeredLeaseScene,
  WatchdogBitmapScene,
} from './scenes/DistributedCanAndFaultScene';
import { OscilloscopeCanvas } from '../../components/OscilloscopeCanvas';
import {
  LogicAnalyzerCanvas,
  type GanttCell,
} from '../../components/LogicAnalyzerCanvas';
import { MathFormula } from '../../components/MathFormula';
import {
  CourseTagBadge,
  FaultButton,
  LabMetricTile,
  LabSegmented,
  LabSlider,
} from '../../components/LabControls';
import { CourseQuizPanel } from '../../components/CourseQuizPanel';

interface Eecs149CourseViewProps {
  currentIndex: number;
  resetCounter: number;
  onSelectSlide: (idx: number) => void;
  onSelectCourse: (courseId: string) => void;
}

const INITIAL_HSM: DoorHsmSnapshot = {
  state: 'OPEN_DWELL',
  dwellElapsedSec: 1,
  reopenCount: 0,
  doorOpeningRatio: 1,
  motionInhibited: true,
  lastTransitionReason: '当前处于开门驻留态（可测试计时关门、光幕防夹或紧急抢占）',
};

export function Eecs149CourseView({
  currentIndex,
  resetCounter,
  onSelectSlide,
  onSelectCourse,
}: Eecs149CourseViewProps) {
  const slide = EECS149_SLIDES[currentIndex];

  // Slide 1: CPS Overview
  const [cpsPillar, setCpsPillar] = useState<CpsPillar>('all');

  // Slide 2: HSM Statechart
  const [hsmSnap, setHsmSnap] = useState<DoorHsmSnapshot>(INITIAL_HSM);
  const [dwellTargetSec, setDwellTargetSec] = useState(3);
  const [fireAlarm, setFireAlarm] = useState(false);

  // Slide 3: Hybrid Braking
  const [v0Mps, setV0Mps] = useState(2.0);
  const [initialGapM, setInitialGapM] = useState(2.0);
  const [reactionDelayMs, setReactionDelayMs] = useState(250);
  const [brakeDecel, setBrakeDecel] = useState(2.2);
  const [brakeCursor, setBrakeCursor] = useState(0.45);

  // Slide 4: ISR Concurrency
  const [isrArch, setIsrArch] = useState<'fat-isr' | 'ring-buffer'>('fat-isr');
  const [packetRateHz, setPacketRateHz] = useState(400);
  const [isrWorkMs, setIsrWorkMs] = useState(3.2);

  // Slide 5: RMS vs EDF
  const [schedPolicy, setSchedPolicy] = useState<SchedulingPolicy>('RMS');
  const [t1Wcet, setT1Wcet] = useState(2);
  const [t2Wcet, setT2Wcet] = useState(3);
  const [t3Wcet, setT3Wcet] = useState(3);

  // Slide 6: Priority Inversion
  const [pipEnabled, setPipEnabled] = useState(false);

  // Slide 7: CAN Arbitration
  const [canIdA, setCanIdA] = useState(0x080);
  const [canIdB, setCanIdB] = useState(0x1a4);
  const [canIdC, setCanIdC] = useState(0x3f0);

  // Slide 8: Event vs Time-Triggered Lease
  const [ttMode, setTtMode] = useState<'event-triggered' | 'time-triggered'>('event-triggered');
  const [dropStopFrame, setDropStopFrame] = useState(true);
  const [leaseTimeoutMs, setLeaseTimeoutMs] = useState(350);

  // Slide 9: Watchdog Bitmap
  const [wdStrategy, setWdStrategy] = useState<'isr-kick' | 'bitmap-kick'>('isr-kick');
  const [taskAlive, setTaskAlive] = useState({ io: true, fsm: true, comm: false });

  // Slide 10: MQTT Shadow & Backoff
  const [fleetCount, setFleetCount] = useState(120);
  const [useJitterBackoff, setUseJitterBackoff] = useState(false);
  const [outageSec, setOutageSec] = useState(60);

  // Slide 11: LTL Model Checking
  const [allowGlitch, setAllowGlitch] = useState(false);

  // Reset all parameters on Reset (R)
  useEffect(() => {
    if (resetCounter === 0) return;
    setCpsPillar('all');
    setHsmSnap(INITIAL_HSM);
    setDwellTargetSec(3);
    setFireAlarm(false);
    setV0Mps(2.0);
    setInitialGapM(2.0);
    setReactionDelayMs(250);
    setBrakeDecel(2.2);
    setIsrArch('fat-isr');
    setPacketRateHz(400);
    setIsrWorkMs(3.2);
    setSchedPolicy('RMS');
    setT1Wcet(2);
    setT2Wcet(3);
    setT3Wcet(3);
    setPipEnabled(false);
    setCanIdA(0x080);
    setCanIdB(0x1a4);
    setCanIdC(0x3f0);
    setTtMode('event-triggered');
    setDropStopFrame(true);
    setLeaseTimeoutMs(350);
    setWdStrategy('isr-kick');
    setTaskAlive({ io: true, fsm: true, comm: false });
    setFleetCount(120);
    setUseJitterBackoff(false);
    setOutageSec(60);
    setAllowGlitch(false);
  }, [resetCounter]);

  // Playback animation for Slide 3 Hybrid Braking
  useEffect(() => {
    if (slide.id !== 'hybrid-braking') return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const cycleSec = 4.5;
      setBrakeCursor((((now - start) / 1000) % cycleSec) / cycleSec);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [slide.id]);

  // === Derived CPS Solvers ===
  const brakeRes = useMemo(
    () => simulateHybridBraking(v0Mps, initialGapM, reactionDelayMs, brakeDecel, 3.6, 0.04),
    [v0Mps, initialGapM, reactionDelayMs, brakeDecel]
  );

  const isrRes = useMemo(
    () => analyzeIsrLatency(packetRateHz, isrWorkMs, Math.min(1.6, isrWorkMs * 0.48), 16),
    [packetRateHz, isrWorkMs]
  );

  const periodicTasks: PeriodicTaskSpec[] = useMemo(
    () => [
      { id: 'T1', name: '电机控制', wcetMs: t1Wcet, periodMs: 6, color: '#22d3ee' },
      { id: 'T2', name: '状态机', wcetMs: t2Wcet, periodMs: 8, color: '#f59e0b' },
      { id: 'T3', name: '通信遥测', wcetMs: t3Wcet, periodMs: 12, color: '#10b981' },
    ],
    [t1Wcet, t2Wcet, t3Wcet]
  );

  const schedRes = useMemo(
    () => analyzeRealTimeSchedule(periodicTasks, schedPolicy, 24),
    [periodicTasks, schedPolicy]
  );

  const pipRes = useMemo(() => simulatePriorityInversion(pipEnabled), [pipEnabled]);

  const canRes = useMemo(
    () =>
      simulateCanArbitration([
        { id: 'A', name: '急停节点', id11Bit: canIdA, color: '#fb7185' },
        { id: 'B', name: '底盘驱动', id11Bit: canIdB, color: '#22d3ee' },
        { id: 'C', name: '环境传感', id11Bit: canIdC, color: '#f59e0b' },
      ]),
    [canIdA, canIdB, canIdC]
  );

  const leaseRes = useMemo(
    () => simulateTimeTriggeredLease(ttMode, dropStopFrame, leaseTimeoutMs),
    [ttMode, dropStopFrame, leaseTimeoutMs]
  );

  const wdRes = useMemo(
    () => evaluateWatchdogSystem(wdStrategy, taskAlive, 500),
    [wdStrategy, taskAlive]
  );

  const backoffRes = useMemo(
    () => simulateBackoffAndShadow(fleetCount, useJitterBackoff, outageSec, 45),
    [fleetCount, useJitterBackoff, outageSec]
  );

  const ltlRes = useMemo(() => verifyElevatorLtl(allowGlitch), [allowGlitch]);

  // Helper to dispatch HSM events cleanly
  const fireHsmEvent = (ev: DoorHsmEvent, nextFire = fireAlarm, obstacle = false) => {
    setHsmSnap((prev) =>
      evaluateDoorHsm(prev, ev, {
        dwellTargetSec,
        obstacleDetected: obstacle,
        fireEmergency: nextFire,
      })
    );
  };

  // === Slide-specific 2-Line Live KaTeX Formulas ===
  const liveFormulaLatex = useMemo(() => {
    switch (slide.id) {
      case 'cps-overview':
        return String.raw`\begin{aligned}
\text{CPS} &= \text{Discrete Logic (HSM / LTL)} \times \dot{x}=f(x,u) \\
\text{Safety} &= \text{Value Correct} \;\wedge\; \text{Timing Deterministic}
\end{aligned}`;
      case 'hsm-statechart':
        return String.raw`\begin{aligned}
\text{State} &= \texttt{${hsmSnap.state.replace(/_/g, '\\_')}},\;\; \text{dwell} = ${hsmSnap.dwellElapsedSec}/${dwellTargetSec}\,\text{s} \\
\text{fire} &\implies \texttt{EMERGENCY\_HOLD}\;\;(\text{Preempt})
\end{aligned}`;
      case 'hybrid-braking':
        return String.raw`\begin{aligned}
d_{\text{stop}} &= v_0 \tau_{\text{delay}} + \frac{v_0^2}{2a} = ${brakeRes.delayDistanceM.toFixed(2)} + ${brakeRes.brakingDistanceM.toFixed(2)} = ${brakeRes.totalStoppingDistanceM.toFixed(2)}\,\text{m} \\
\text{Margin} &= d_0 - d_{\text{stop}} = ${brakeRes.minGapM >= 0 ? '+' : ''}${brakeRes.minGapM.toFixed(2)}\,\text{m}
\end{aligned}`;
      case 'isr-concurrency':
        return isrArch === 'fat-isr'
          ? String.raw`\begin{aligned}
T_{\text{pkt}} &= \frac{1000}{${packetRateHz}} = ${isrRes.packetPeriodMs.toFixed(2)}\,\text{ms},\quad T_{\text{ISR}} = ${isrWorkMs.toFixed(1)}\,\text{ms} \\
\text{Drop Rate} &= ${isrRes.fatIsrDropRatePct.toFixed(1)}\%\;\;(\text{Jitter} = ${isrRes.fatMaxJitterMs.toFixed(1)}\,\text{ms})
\end{aligned}`
          : String.raw`\begin{aligned}
T_{\text{ISR,top}} &= 0.02\,\text{ms} \ll T_{\text{pkt}} = ${isrRes.packetPeriodMs.toFixed(2)}\,\text{ms} \\
\rho_{\text{worker}} &= ${isrRes.workerUtilization.toFixed(2)},\quad \text{RingBuffer Depth} = ${isrRes.ringBufferDepth}/16
\end{aligned}`;
      case 'rms-edf':
        return String.raw`\begin{aligned}
U &= \sum_{i=1}^3 \frac{C_i}{T_i} = ${(schedRes.totalUtilization * 100).toFixed(1)}\%,\quad U_{\text{RMS}}(3) = ${(schedRes.rmsLiuLaylandBound * 100).toFixed(1)}\% \\
\text{Policy: } &\text{${schedPolicy}} \implies \text{Deadline Misses} = ${schedRes.deadlineMissCount}
\end{aligned}`;
      case 'priority-inversion':
        return pipEnabled
          ? String.raw`\begin{aligned}
\text{PIP: } &\text{prio}_{\text{eff}}(T_L) \leftarrow \text{prio}(T_H) = 3 \\
T_H \text{ Finish} &= t_{${pipRes.thCompletionTick}} \le D_H = t_{${pipRes.thDeadlineTick}}\;\;(\text{Safe!})
\end{aligned}`
          : String.raw`\begin{aligned}
\text{Inversion: } &T_M\;(\text{P2}) \text{ preempts } T_L\;(\text{Mutex}) \\
T_H \text{ Finish} &= t_{${pipRes.thCompletionTick}} > D_H = t_{${pipRes.thDeadlineTick}}\;\;(\text{MISS!})
\end{aligned}`;
      case 'can-arbitration':
        return String.raw`\begin{aligned}
\text{Bus Bit} &= \bigwedge_{i \in \text{Active}} \text{TX}_i \quad (0 = \text{Dominant},\; 1 = \text{Recessive}) \\
\text{Winner} &= \texttt{${canRes.winnerHex}},\quad T_{\text{frame}} \approx ${canRes.frameDurationUs.toFixed(0)}\,\mu\text{s}
\end{aligned}`;
      case 'time-triggered-lease':
        return ttMode === 'event-triggered'
          ? String.raw`\begin{aligned}
\text{Event-Triggered: } &\text{Drop}(\texttt{STOP}) \implies v(t) \equiv v_0\;\;(\text{Runaway!}) \\
\text{No Lease TTL} &\implies \text{Infinite Failure Window}
\end{aligned}`
          : String.raw`\begin{aligned}
\text{Time-Triggered Lease: } &t - t_{\text{last\_rx}} > ${leaseTimeoutMs}\,\text{ms} \implies v \leftarrow 0 \\
t_{\text{safe\_halt}} &= ${(leaseRes.safeStopTimeSec ?? 0).toFixed(2)}\,\text{s}\;\;(\text{Bounded Fail-Safe})
\end{aligned}`;
      case 'watchdog-bitmap':
        return String.raw`\begin{aligned}
\text{Kick Gate: } &(\texttt{0b${wdRes.observedMask.toString(2).padStart(3, '0')}} \;\&\; \texttt{0b111}) \stackrel{?}{=} \texttt{0b111} \\
\text{Outcome: } &\text{${wdRes.hardwareResetTriggered ? 'Hardware Reset @ 500ms' : wdRes.zombieHangDetected ? 'Zombie Hang (ISR Masked!)' : 'All Tasks Healthy'}}
\end{aligned}`;
      case 'mqtt-shadow-backoff':
        return useJitterBackoff
          ? String.raw`\begin{aligned}
t_{\text{retry}} &\sim \text{Uniform}\!\left(0,\; \min(T_{\max},\; T_0 \cdot 2^k)\right) \\
\text{Peak Load} &= ${backoffRes.peakBucketLoad}\,\text{req/s} \le 45\,\text{req/s}\;\;(\text{Broker Safe})
\end{aligned}`
          : String.raw`\begin{aligned}
t_{\text{retry}} &\equiv 2.0\,\text{s} \implies \text{Thundering Herd Collision!} \\
\text{Peak Load} &= ${backoffRes.peakBucketLoad}\,\text{req/s} \gg 45\,\text{req/s}\;\;(\text{Overload!})
\end{aligned}`;
      case 'ltl-verification':
        return String.raw`\begin{aligned}
\varphi_{\text{safety}} &= \mathbf{G}\,\neg(\text{DriveMoving} \wedge \text{DoorOpen}) \\
\text{Model Check: } &\text{${ltlRes.safetySatisfied ? 'VERIFIED (24 states, 0 violations)' : `VIOLATED @ Step t${ltlRes.violatedAtStep}!`}}
\end{aligned}`;
      default:
        return String.raw`\text{EECS 149 (CPS / Formal)} + \text{CMU 18-649 (RTOS / CAN / Fault-Tolerant)}`;
    }
  }, [
    slide.id,
    hsmSnap,
    dwellTargetSec,
    brakeRes,
    isrArch,
    packetRateHz,
    isrWorkMs,
    isrRes,
    schedRes,
    schedPolicy,
    pipEnabled,
    pipRes,
    canRes,
    ttMode,
    leaseTimeoutMs,
    leaseRes,
    wdRes,
    useJitterBackoff,
    backoffRes,
    ltlRes,
  ]);

  // === Slide-specific Bottom Instrument (Oscilloscope or LogicAnalyzerCanvas) ===
  const renderInstrument = () => {
    if (slide.id === 'hybrid-braking') {
      return (
        <OscilloscopeCanvas
          mode="waveform"
          title={`HYBRID BRAKING TRAJECTORY · d_stop=${brakeRes.totalStoppingDistanceM.toFixed(2)}m · ${
            brakeRes.collision ? 'COLLISION!' : 'SAFE STOP'
          }`}
          yMin={-0.2}
          yMax={Math.max(3.2, initialGapM + 0.5)}
          yUnit=""
          xLabel="t = 0 → 3.6s"
          animate={false}
          cursorXNorm={brakeCursor}
          referenceLines={[
            { yValue: 0, color: '#fb7185', label: '0.0m 障碍物碰撞红线' },
          ]}
          channels={[
            {
              label: 'CH1 距障间隙 gap(t) [m]',
              color: brakeRes.collision ? '#fb7185' : '#22d3ee',
              sample: (x) => {
                const idx = Math.min(
                  brakeRes.trajectory.length - 1,
                  Math.floor(x * (brakeRes.trajectory.length - 1))
                );
                return brakeRes.trajectory[idx].gapM;
              },
            },
            {
              label: 'CH2 机器人速度 v(t) [m/s]',
              color: '#f59e0b',
              dashed: true,
              sample: (x) => {
                const idx = Math.min(
                  brakeRes.trajectory.length - 1,
                  Math.floor(x * (brakeRes.trajectory.length - 1))
                );
                return brakeRes.trajectory[idx].velocityMps;
              },
            },
          ]}
        />
      );
    }

    if (slide.id === 'isr-concurrency') {
      const isFat = isrArch === 'fat-isr';
      const duty = isFat
        ? Math.min(0.98, isrWorkMs / Math.max(0.5, isrRes.packetPeriodMs))
        : 0.06;
      return (
        <OscilloscopeCanvas
          mode="waveform"
          title={
            isFat
              ? `FAT ISR TIMING · IRQ MASKED ${isrRes.fatIsrCpuPct.toFixed(0)}% OF TIME (DROPS ${isrRes.fatIsrDropRatePct.toFixed(0)}%)`
              : 'LEAN ISR + RINGBUFFER · 20μs TOP-HALF PULSES (ZERO HARDWARE IRQ DROPS)'
          }
          yMin={-0.2}
          yMax={1.45}
          yUnit=""
          xLabel="Hardware IRQ Timeline →"
          channels={[
            {
              label: 'CH1 IRQ Pin Pulses',
              color: '#22d3ee',
              dashed: true,
              sample: (x, t) => (((x * 6 - t * 0.9) % 1 + 1) % 1 < 0.08 ? 1.15 : 0),
            },
            {
              label: isFat ? 'CH2 ISR Busy (Blocks IRQs!)' : 'CH2 Lean ISR Top-Half (20μs)',
              color: isFat ? '#fb7185' : '#10b981',
              sample: (x, t) => (((x * 6 - t * 0.9) % 1 + 1) % 1 < duty ? 0.9 : 0),
            },
          ]}
        />
      );
    }

    if (slide.id === 'rms-edf') {
      const cells: GanttCell[] = schedRes.slots.map((s) => ({
        t: s.tMs,
        runningId: s.runningTaskId,
        missIds: s.deadlineMissTaskIds,
      }));
      return (
        <LogicAnalyzerCanvas
          mode="gantt"
          title={`RTOS PREEMPTIVE GANTT · ${schedPolicy} · U=${(schedRes.totalUtilization * 100).toFixed(1)}% · MISSES=${schedRes.deadlineMissCount}`}
          totalTicks={24}
          unitLabel="ms"
          lanes={periodicTasks.map((t) => ({
            id: t.id,
            label: `${t.id} ${t.name}(${t.periodMs}ms)`,
            color: t.color,
          }))}
          cells={cells}
          deadlineMarkers={[
            { tick: 6, label: 'T1 dl', color: 'rgba(34,211,238,0.45)' },
            { tick: 12, label: 'T1/T3 dl', color: 'rgba(251,113,133,0.65)' },
            { tick: 24, label: 'LCM 24ms', color: 'rgba(148,163,184,0.45)' },
          ]}
        />
      );
    }

    if (slide.id === 'priority-inversion') {
      const cells: GanttCell[] = pipRes.ticks.map((tk) => ({
        t: tk.tick,
        runningId: tk.runningTask === 'IDLE' ? null : tk.runningTask,
        blockedId: tk.thBlocked ? 'TH' : null,
        boostedId: tk.effectivePrioTL === 3 ? 'TL' : null,
        mutexHolderId: tk.mutexHolder,
        missIds: tk.thDeadlineMissedHere ? ['TH'] : [],
      }));
      return (
        <LogicAnalyzerCanvas
          mode="gantt"
          title={`PRIORITY INVERSION ANALYZER · ${
            pipEnabled ? 'PRIORITY INHERITANCE ON (SAFE ✓)' : 'INHERITANCE OFF (TH MISSES DEADLINE!)'
          }`}
          totalTicks={15}
          unitLabel="t"
          lanes={[
            { id: 'TH', label: 'T_H 高优控制', color: '#22d3ee' },
            { id: 'TM', label: 'T_M 中优日志', color: '#f59e0b' },
            { id: 'TL', label: 'T_L 持锁低优', color: '#10b981' },
          ]}
          cells={cells}
          deadlineMarkers={[
            { tick: pipRes.thDeadlineTick, label: 'T_H Deadline', color: '#fb7185' },
          ]}
        />
      );
    }

    if (slide.id === 'can-arbitration') {
      return (
        <LogicAnalyzerCanvas
          mode="can-bits"
          title={`CAN 11-BIT NON-DESTRUCTIVE ARBITRATION · WINNER = ${canRes.winnerHex} (0=DOMINANT, 1=RECESSIVE)`}
          result={canRes}
        />
      );
    }

    if (slide.id === 'time-triggered-lease') {
      return (
        <OscilloscopeCanvas
          mode="waveform"
          title={`ACTUATOR VELOCITY RESPONSE · ${
            leaseRes.actuatorRunaway
              ? '⚠ DROPPED STOP -> RUNAWAY!'
              : '✓ LEASE TIMEOUT -> SAFE AUTO-STOP'
          }`}
          yMin={-0.15}
          yMax={1.35}
          yUnit=""
          xLabel="t = 0 → 3.2s"
          animate={false}
          referenceLines={[
            { yValue: 1.0, color: '#64748b', label: 'Target Run = 1.0' },
          ]}
          channels={[
            {
              label: 'CH1 Controller Intent (Stop @ 1.6s)',
              color: '#94a3b8',
              dashed: true,
              sample: (x) => {
                const t = x * 3.2;
                return t >= 0.25 && t < 1.6 ? 1.0 : 0;
              },
            },
            {
              label: leaseRes.actuatorRunaway
                ? 'CH2 Motor Speed (RUNAWAY!)'
                : 'CH2 Motor Speed (Safe Lease Halt)',
              color: leaseRes.actuatorRunaway ? '#fb7185' : '#10b981',
              sample: (x) => leaseRes.sampleVelocity(x * 3.2),
            },
          ]}
        />
      );
    }

    if (slide.id === 'watchdog-bitmap') {
      const kicks = wdRes.watchdogKicked;
      return (
        <OscilloscopeCanvas
          mode="waveform"
          title={`HARDWARE WATCHDOG COUNTER (0 → 500ms) · ${
            wdRes.hardwareResetTriggered
              ? 'COUNTER REACHES 500ms -> SAFE RESET ✓'
              : wdRes.zombieHangDetected
              ? '⚠ ISR FALSE KICKS MASKING TASK DEADLOCK!'
              : 'NORMAL PERIODIC KICKING'
          }`}
          yMin={0}
          yMax={600}
          yUnit="ms"
          xLabel="Watchdog Timer Window →"
          animate={false}
          referenceLines={[
            { yValue: 500, color: '#fb7185', label: '500ms IWDG 硬件复位红线' },
          ]}
          channels={[
            {
              label: kicks ? 'CH1 WDT Counter (Reset by Kick)' : 'CH1 WDT Counter (Triggers Reset!)',
              color: wdRes.zombieHangDetected
                ? '#f59e0b'
                : wdRes.hardwareResetTriggered
                ? '#fb7185'
                : '#22d3ee',
              sample: (x) => {
                const tMs = x * 1000;
                if (kicks) {
                  return tMs % 200; // Periodic sawtooth never reaches 500ms
                }
                // Task hangs at t=200ms -> counter climbs straight to 500ms hardware reset!
                if (tMs < 200) return tMs;
                if (tMs < 700) return tMs - 200;
                return (tMs - 700) % 200;
              },
            },
          ]}
        />
      );
    }

    if (slide.id === 'mqtt-shadow-backoff') {
      return (
        <LogicAnalyzerCanvas
          mode="bar-histogram"
          title={`MQTT RECONNECT LOAD (${fleetCount} DEVICES) · PEAK = ${backoffRes.peakBucketLoad} REQ/S`}
          buckets={backoffRes.buckets}
          capacityLine={45}
          capacityLabel="Broker 上限 45 req/s"
          xLabel="断网恢复后时间 (0 → 20s)"
        />
      );
    }

    if (slide.id === 'ltl-verification') {
      return (
        <LogicAnalyzerCanvas
          mode="ltl-trace"
          title={`LTL MODEL CHECKER TRACE · G !(DriveMoving ∧ DoorOpen) · ${
            ltlRes.safetySatisfied ? 'SAFE (0 COUNTEREXAMPLES)' : `COUNTEREXAMPLE @ t${ltlRes.violatedAtStep}!`
          }`}
          result={ltlRes}
        />
      );
    }

    return null;
  };

  // === Slide-specific Right Panel Controls ===
  const renderControls = () => {
    switch (slide.id) {
      case 'cps-overview':
        return (
          <LabSegmented<CpsPillar>
            label="高亮信息物理系统核心域"
            value={cpsPillar}
            onChange={setCpsPillar}
            options={[
              { value: 'all', label: '闭环全景' },
              { value: 'eecs149', label: 'EECS 149 建模' },
              { value: 'rtos', label: 'RTOS 调度' },
              { value: 'cmu649', label: '18-649 容错' },
            ]}
          />
        );

      case 'hsm-statechart':
        return (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="当前激活状态"
                value={hsmSnap.state}
                sub={`防夹重开 ${hsmSnap.reopenCount} 次`}
                status={hsmSnap.state === 'EMERGENCY_HOLD' ? 'danger' : 'normal'}
              />
              <LabMetricTile
                label="牵引运行联锁"
                value={hsmSnap.motionInhibited ? '已锁止禁止运行' : '门锁闭合可运行'}
                status={hsmSnap.motionInhibited ? 'warn' : 'good'}
              />
            </div>
            <LabSlider
              label="驻留关门守卫阈值 dwellTarget"
              valueDisplay={`${dwellTargetSec} s`}
              min={2}
              max={6}
              step={1}
              value={dwellTargetSec}
              onChange={setDwellTargetSec}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => fireHsmEvent('CALL_OPEN', false, false)}
                className="px-2 py-1.5 rounded-lg bg-slate-900 border border-cyan-500/40 text-xs text-cyan-200 hover:bg-cyan-500/15 cursor-pointer"
              >
                触发开门 CALL_OPEN
              </button>
              <button
                type="button"
                onClick={() => fireHsmEvent('DOOR_FULLY_OPEN', false, false)}
                className="px-2 py-1.5 rounded-lg bg-slate-900 border border-cyan-500/40 text-xs text-cyan-200 hover:bg-cyan-500/15 cursor-pointer"
              >
                到位开满 FULLY_OPEN
              </button>
              <button
                type="button"
                onClick={() => fireHsmEvent('DWELL_TICK', false, false)}
                className="px-2 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 text-xs text-amber-200 hover:bg-amber-500/15 cursor-pointer"
              >
                推进驻留 +1s (→CLOSING)
              </button>
              <button
                type="button"
                onClick={() => fireHsmEvent('OBSTACLE', false, true)}
                className="px-2 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 text-xs text-amber-200 hover:bg-amber-500/15 cursor-pointer"
              >
                光幕阻挡 OBSTACLE
              </button>
              <button
                type="button"
                onClick={() => fireHsmEvent('DOOR_FULLY_CLOSED', false, false)}
                className="px-2 py-1.5 rounded-lg bg-slate-900 border border-emerald-500/40 text-xs text-emerald-200 hover:bg-emerald-500/15 cursor-pointer col-span-2"
              >
                门锁闭合到位 DOOR_FULLY_CLOSED
              </button>
            </div>
            <FaultButton
              active={fireAlarm}
              onClick={() => {
                const next = !fireAlarm;
                setFireAlarm(next);
                fireHsmEvent(next ? 'FIRE_ALARM' : 'RESET_NORMAL', next, false);
              }}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              {fireAlarm ? '解除紧急状态（复位至安全开门态）' : '触发超状态消防急停抢占 (FIRE_ALARM)'}
            </FaultButton>
            <div className="text-[11px] text-slate-400 font-mono leading-snug">
              日志：{hsmSnap.lastTransitionReason}
            </div>
          </div>
        );

      case 'hybrid-braking':
        return (
          <div className="space-y-2.5">
            <LabSlider
              label="巡航初速度 v₀"
              valueDisplay={`${v0Mps.toFixed(1)} m/s`}
              min={0.8}
              max={3.0}
              step={0.1}
              value={v0Mps}
              onChange={setV0Mps}
              accent="cyan"
            />
            <LabSlider
              label="传感 + 通信总延迟 τ_delay"
              valueDisplay={`${reactionDelayMs} ms`}
              min={20}
              max={700}
              step={20}
              value={reactionDelayMs}
              onChange={setReactionDelayMs}
              accent="amber"
            />
            <LabSlider
              label="最大制动减速度 a_brake"
              valueDisplay={`${brakeDecel.toFixed(1)} m/s²`}
              min={1.0}
              max={4.5}
              step={0.1}
              value={brakeDecel}
              onChange={setBrakeDecel}
              accent="emerald"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="延迟空跑 + 减速段"
                value={`${brakeRes.delayDistanceM.toFixed(2)}m + ${brakeRes.brakingDistanceM.toFixed(2)}m`}
              />
              <LabMetricTile
                label="最终安全余量"
                value={`${brakeRes.minGapM >= 0 ? '+' : ''}${brakeRes.minGapM.toFixed(2)} m`}
                sub={brakeRes.collision ? '超过 2.0m 障碍间距发生碰撞!' : '安全停稳'}
                status={brakeRes.collision ? 'danger' : 'good'}
              />
            </div>
          </div>
        );

      case 'isr-concurrency':
        return (
          <div className="space-y-3">
            <LabSegmented<'fat-isr' | 'ring-buffer'>
              label="中断服务架构对比"
              value={isrArch}
              onChange={setIsrArch}
              options={[
                { value: 'fat-isr', label: '反模式：臃肿 ISR 解析' },
                { value: 'ring-buffer', label: '推荐：极简 ISR + 环形队列' },
              ]}
            />
            <LabSlider
              label="总线到达帧率 λ"
              valueDisplay={`${packetRateHz} Hz`}
              min={100}
              max={800}
              step={50}
              value={packetRateHz}
              onChange={setPacketRateHz}
              accent="cyan"
            />
            <LabSlider
              label="单帧协议解析耗时"
              valueDisplay={`${isrWorkMs.toFixed(1)} ms`}
              min={0.4}
              max={5.0}
              step={0.2}
              value={isrWorkMs}
              onChange={setIsrWorkMs}
              accent="amber"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="最大中断屏蔽抖动"
                value={`${(isrArch === 'fat-isr' ? isrRes.fatMaxJitterMs : isrRes.leanMaxJitterMs).toFixed(2)} ms`}
                status={isrArch === 'fat-isr' ? 'danger' : 'good'}
              />
              <LabMetricTile
                label="硬件中断丢帧率"
                value={`${(isrArch === 'fat-isr' ? isrRes.fatIsrDropRatePct : isrRes.leanDropRatePct).toFixed(1)} %`}
                status={
                  (isrArch === 'fat-isr' ? isrRes.fatIsrDropRatePct : isrRes.leanDropRatePct) > 0
                    ? 'danger'
                    : 'good'
                }
              />
            </div>
          </div>
        );

      case 'rms-edf':
        return (
          <div className="space-y-2.5">
            <LabSegmented<SchedulingPolicy>
              label="RTOS 抢占调度策略"
              value={schedPolicy}
              onChange={setSchedPolicy}
              options={[
                { value: 'RMS', label: 'RMS (固定速率单调)' },
                { value: 'EDF', label: 'EDF (最早截止期优先)' },
              ]}
            />
            <LabSlider
              label="T1 电机控制 WCET (周期 6ms)"
              valueDisplay={`${t1Wcet} ms`}
              min={1}
              max={3}
              step={1}
              value={t1Wcet}
              onChange={setT1Wcet}
              accent="cyan"
            />
            <LabSlider
              label="T2 状态机 WCET (周期 8ms)"
              valueDisplay={`${t2Wcet} ms`}
              min={1}
              max={4}
              step={1}
              value={t2Wcet}
              onChange={setT2Wcet}
              accent="amber"
            />
            <LabSlider
              label="T3 通信遥测 WCET (周期 12ms)"
              valueDisplay={`${t3Wcet} ms`}
              min={1}
              max={5}
              step={1}
              value={t3Wcet}
              onChange={setT3Wcet}
              accent="emerald"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="总 CPU 利用率 U"
                value={`${(schedRes.totalUtilization * 100).toFixed(1)} %`}
                sub={`RMS 充分界 ${(schedRes.rmsLiuLaylandBound * 100).toFixed(1)}%`}
                status={schedRes.totalUtilization > 1 ? 'danger' : 'warn'}
              />
              <LabMetricTile
                label="24ms 周期内截止期错失"
                value={`${schedRes.deadlineMissCount} 次`}
                sub={schedRes.schedulable ? '全部准时完成 ✓' : '高优抢占挤压低优超时!'}
                status={schedRes.schedulable ? 'good' : 'danger'}
              />
            </div>
          </div>
        );

      case 'priority-inversion':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="T_H 被阻塞节拍数"
                value={`${pipRes.thBlockedTicks} ticks`}
                status={pipRes.deadlineMissed ? 'danger' : 'good'}
              />
              <LabMetricTile
                label="T_H 完成时刻 (截止 t8)"
                value={`t = ${pipRes.thCompletionTick}`}
                sub={pipRes.deadlineMissed ? '超过截止期触发看门狗!' : '准时满足实时约束 ✓'}
                status={pipRes.deadlineMissed ? 'danger' : 'good'}
              />
            </div>
            <FaultButton
              variant="action"
              active={pipEnabled}
              onClick={() => setPipEnabled((v) => !v)}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {pipEnabled
                ? '已启用优先级继承协议 (PIP) — 点击关闭复现故障'
                : '开启互斥锁优先级继承协议 (Priority Inheritance)'}
            </FaultButton>
          </div>
        );

      case 'can-arbitration':
        return (
          <div className="space-y-2.5">
            <LabSlider
              label="节点 A（急停节点）11-bit ID"
              valueDisplay={`0x${canIdA.toString(16).toUpperCase().padStart(3, '0')}`}
              min={0x010}
              max={0x500}
              step={16}
              value={canIdA}
              onChange={setCanIdA}
              accent="rose"
            />
            <LabSlider
              label="节点 B（底盘驱动）11-bit ID"
              valueDisplay={`0x${canIdB.toString(16).toUpperCase().padStart(3, '0')}`}
              min={0x020}
              max={0x520}
              step={16}
              value={canIdB}
              onChange={setCanIdB}
              accent="cyan"
            />
            <LabSlider
              label="节点 C（环境传感）11-bit ID"
              valueDisplay={`0x${canIdC.toString(16).toUpperCase().padStart(3, '0')}`}
              min={0x040}
              max={0x600}
              step={16}
              value={canIdC}
              onChange={setCanIdC}
              accent="amber"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="仲裁零损耗胜出者"
                value={canRes.winnerHex}
                status="good"
              />
              <LabMetricTile
                label="500kbps 单帧耗时"
                value={`${canRes.frameDurationUs.toFixed(0)} μs`}
                sub="含位填充开销"
              />
            </div>
          </div>
        );

      case 'time-triggered-lease':
        return (
          <div className="space-y-3">
            <LabSegmented<'event-triggered' | 'time-triggered'>
              label="分布式控制触发机制"
              value={ttMode}
              onChange={setTtMode}
              options={[
                { value: 'event-triggered', label: '事件触发 (单次发停)' },
                { value: 'time-triggered', label: '时间触发 (心跳租约)' },
              ]}
            />
            <LabSlider
              label="执行端心跳租约超时 Lease TTL"
              valueDisplay={`${leaseTimeoutMs} ms`}
              min={150}
              max={800}
              step={50}
              value={leaseTimeoutMs}
              onChange={setLeaseTimeoutMs}
              accent="emerald"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="执行器最终状态"
                value={leaseRes.actuatorRunaway ? '⚠ 失控常转' : '✓ 安全停机'}
                status={leaseRes.actuatorRunaway ? 'danger' : 'good'}
              />
              <LabMetricTile
                label="安全停机时刻"
                value={
                  leaseRes.safeStopTimeSec !== null
                    ? `${leaseRes.safeStopTimeSec.toFixed(2)} s`
                    : '∞ (永不停止)'
                }
                status={leaseRes.safeStopTimeSec !== null ? 'good' : 'danger'}
              />
            </div>
            <FaultButton
              active={dropStopFrame}
              onClick={() => setDropStopFrame((v) => !v)}
            >
              <Zap className="w-3.5 h-3.5" />
              {dropStopFrame ? '故障生效中：已丢弃 STOP 停止帧' : '点击注入丢包：丢弃 t=1.6s 停止帧'}
            </FaultButton>
          </div>
        );

      case 'watchdog-bitmap':
        return (
          <div className="space-y-2.5">
            <LabSegmented<'isr-kick' | 'bitmap-kick'>
              label="硬件看门狗喂狗架构"
              value={wdStrategy}
              onChange={setWdStrategy}
              options={[
                { value: 'isr-kick', label: '反模式：定时器中断喂狗' },
                { value: 'bitmap-kick', label: '推荐：三任务心跳位图' },
              ]}
            />
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { key: 'io', label: 'IO 任务' },
                  { key: 'fsm', label: 'FSM 任务' },
                  { key: 'comm', label: 'Comm 任务' },
                ] as const
              ).map((item) => {
                const ok = taskAlive[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setTaskAlive((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                    }
                    className={`px-2 py-1.5 rounded-lg border text-xs font-mono cursor-pointer transition ${
                      ok
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200'
                        : 'bg-rose-500/20 border-rose-400 text-rose-100'
                    }`}
                  >
                    {item.label}: {ok ? '活' : '死锁'}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="观测心跳位图"
                value={`0b${wdRes.observedMask.toString(2).padStart(3, '0')}`}
                sub="目标 0b111"
              />
              <LabMetricTile
                label="看门狗响应结果"
                value={
                  wdRes.hardwareResetTriggered
                    ? '✓ 500ms 硬复位'
                    : wdRes.zombieHangDetected
                    ? '⚠ 僵尸挂死!'
                    : '正常守护中'
                }
                status={
                  wdRes.hardwareResetTriggered
                    ? 'good'
                    : wdRes.zombieHangDetected
                    ? 'danger'
                    : 'normal'
                }
              />
            </div>
          </div>
        );

      case 'mqtt-shadow-backoff':
        return (
          <div className="space-y-2.5">
            <LabSegmented<'fixed' | 'jitter'>
              label="弱网恢复重连策略"
              value={useJitterBackoff ? 'jitter' : 'fixed'}
              onChange={(v) => setUseJitterBackoff(v === 'jitter')}
              options={[
                { value: 'fixed', label: '固定 2s 重试 (风暴)' },
                { value: 'jitter', label: '指数退避 + Full Jitter' },
              ]}
            />
            <LabSlider
              label="同时断网恢复的设备数量"
              valueDisplay={`${fleetCount} 台`}
              min={30}
              max={200}
              step={10}
              value={fleetCount}
              onChange={setFleetCount}
              accent="amber"
            />
            <LabSlider
              label="井道断网持续时长"
              valueDisplay={`${outageSec} s`}
              min={10}
              max={300}
              step={10}
              value={outageSec}
              onChange={setOutageSec}
              accent="cyan"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="Broker 峰值连接冲击"
                value={`${backoffRes.peakBucketLoad} req/s`}
                sub="上限 45 req/s"
                status={backoffRes.brokerOverloaded ? 'danger' : 'good'}
              />
              <LabMetricTile
                label="本地断点补传 / 幂等去重"
                value={`${backoffRes.bufferedMessages} / ${backoffRes.dedupedMessages} 帧`}
                status="normal"
              />
            </div>
          </div>
        );

      case 'ltl-verification':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="安全不变量 G!(M∧D)"
                value={ltlRes.safetySatisfied ? 'VERIFIED ✓' : 'VIOLATED ✕'}
                sub={`遍历 ${ltlRes.statesExplored} 个可达状态`}
                status={ltlRes.safetySatisfied ? 'good' : 'danger'}
              />
              <LabMetricTile
                label="活性 G(Req→F Open)"
                value={ltlRes.livenessSatisfied ? 'SATISFIED ✓' : 'BLOCKED'}
                status={ltlRes.livenessSatisfied ? 'good' : 'warn'}
              />
            </div>
            <FaultButton
              active={allowGlitch}
              onClick={() => setAllowGlitch((v) => !v)}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {allowGlitch
                ? '恢复硬件门锁联锁守护（消除反例）'
                : '注入故障：门锁传感器毛刺绕过联锁校验'}
            </FaultButton>
          </div>
        );

      default:
        return null;
    }
  };

  // === Single Persistent R3F 3D Scene Router ===
  const render3DScene = () => {
    switch (slide.id) {
      case 'cps-overview':
      case 'eecs149-capstone':
        return (
          <CpsOverviewScene
            pillar={slide.id === 'eecs149-capstone' ? 'all' : cpsPillar}
            onSelectPillar={setCpsPillar}
          />
        );
      case 'hsm-statechart':
        return <HsmStatechartScene snapshot={hsmSnap} />;
      case 'hybrid-braking':
        return (
          <HybridBrakingScene
            initialGapM={initialGapM}
            result={brakeRes}
            simCursorNorm={brakeCursor}
          />
        );
      case 'isr-concurrency':
        return <IsrConcurrencyScene architecture={isrArch} analysis={isrRes} />;
      case 'rms-edf':
        return <RmsEdfScene tasks={periodicTasks} schedule={schedRes} />;
      case 'priority-inversion':
        return <PriorityInversionScene result={pipRes} />;
      case 'can-arbitration':
        return <CanArbitrationScene result={canRes} />;
      case 'time-triggered-lease':
        return <TimeTriggeredLeaseScene result={leaseRes} />;
      case 'watchdog-bitmap':
        return <WatchdogBitmapScene alive={taskAlive} result={wdRes} />;
      case 'mqtt-shadow-backoff':
        return (
          <MqttShadowScene
            useExponentialJitter={useJitterBackoff}
            result={backoffRes}
          />
        );
      case 'ltl-verification':
        return <LtlVerificationScene result={ltlRes} />;
      default:
        return null;
    }
  };

  const isCapstone = slide.id === 'eecs149-capstone';

  return (
    <div className="h-full w-full p-3 lg:p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 overflow-hidden">
      {/* LEFT STAGE: Persistent Single WebGL Canvas (+ Bottom Logic Analyzer / Oscilloscope) */}
      <section
        className={`${
          isCapstone ? 'hidden lg:flex lg:col-span-4' : 'flex lg:col-span-7 xl:col-span-8'
        } flex-col gap-3 min-h-0 h-full`}
      >
        <div
          className={`relative w-full rounded-2xl overflow-hidden border border-cyan-500/25 bg-[#060913] shadow-[0_0_32px_rgba(8,47,73,0.45)] ${
            slide.hasScope ? 'flex-[1.35] min-h-[240px]' : 'flex-1 min-h-[300px]'
          }`}
        >
          <div className="absolute top-3 left-3 z-10 pointer-events-none flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-slate-950/80 border border-cyan-500/30 text-[10px] font-mono text-cyan-300 backdrop-blur-md">
              WEBGL 3D CPS LAB · 拖拽旋转 / 滚轮缩放
            </span>
          </div>

          <Canvas
            dpr={[1, 2]}
            camera={{ position: slide.cameraPosition ?? [0, 3.2, 6.4], fov: 44 }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
          >
            <LabStageEnvironment
              cameraPosition={slide.cameraPosition ?? [0, 3.2, 6.4]}
              cameraTarget={slide.cameraTarget ?? [0, 0.15, 0]}
              resetCounter={resetCounter}
            />
            {render3DScene()}
          </Canvas>
        </div>

        {slide.hasScope && (
          <div className="flex-1 min-h-[190px] max-h-[270px] w-full">{renderInstrument()}</div>
        )}
      </section>

      {/* RIGHT STAGE: Narrative, Live KaTeX Formulas, Controls & Engineering Mapping (or Capstone Quiz) */}
      <section
        className={`${
          isCapstone ? 'col-span-1 lg:col-span-8' : 'col-span-1 lg:col-span-5 xl:col-span-4'
        } min-h-0 h-full overflow-hidden`}
      >
        {isCapstone ? (
          <CourseQuizPanel
            courseTitle="UCB EECS 149 / CMU 18-649 通关自测"
            subtitle="覆盖层次状态机、混成制动、RMS/EDF、优先级继承、CAN 仲裁与看门狗位图；提交后可一键跳回对应 3D 实验"
            questions={EECS149_QUIZ_QUESTIONS}
            activeCourseId="ucb-eecs-149"
            onJumpToSlide={onSelectSlide}
            onSelectCourse={onSelectCourse}
          />
        ) : (
          <div className="h-full rounded-2xl border border-cyan-500/20 bg-slate-950/80 backdrop-blur-md p-4 lg:p-5 flex flex-col gap-3.5 overflow-y-auto">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <CourseTagBadge tag={slide.courseTag} />
                <span className="text-[11px] font-mono text-slate-500">
                  SLIDE {slide.index.toString().padStart(2, '0')} / {EECS149_SLIDES.length}
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-100 leading-snug">{slide.title}</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{slide.subtitle}</p>
            </div>

            <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-cyan-500/25 shadow-inner text-[13px]">
              <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-400/80 mb-0.5">
                Live Specification · 模型参数实时联动
              </div>
              <MathFormula latex={liveFormulaLatex} />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
              <div className="text-[11px] font-mono font-semibold text-slate-300 uppercase tracking-wider">
                实验参数控制台
              </div>
              {renderControls()}
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-mono font-semibold text-slate-400 uppercase tracking-wider">
                核心设计直觉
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
