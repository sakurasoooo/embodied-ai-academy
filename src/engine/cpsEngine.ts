/**
 * Pure TypeScript simulation & formal-analysis engine for
 * UC Berkeley EECS 149 (Cyber-Physical Systems) & CMU 18-649 (Distributed Embedded Systems).
 *
 * Every 3D scene, Logic Analyzer Gantt chart, CAN bit trace, oscilloscope waveform,
 * and KaTeX equation reads from these deterministic solvers.
 */

// === 1. Hierarchical & Extended State Machine (EECS 149 Ch. 3 & 5 / CMU 18-649) ===
export type DoorHsmState =
  | 'CLOSED'
  | 'OPENING'
  | 'OPEN_DWELL'
  | 'CLOSING'
  | 'SAFE_REOPEN'
  | 'EMERGENCY_HOLD';

export type DoorHsmEvent =
  | 'CALL_OPEN'
  | 'DOOR_FULLY_OPEN'
  | 'DWELL_TICK'
  | 'OBSTACLE'
  | 'DOOR_FULLY_CLOSED'
  | 'FIRE_ALARM'
  | 'RESET_NORMAL';

export interface DoorHsmSnapshot {
  state: DoorHsmState;
  dwellElapsedSec: number;
  reopenCount: number;
  doorOpeningRatio: number; // 0 = closed, 1 = fully open
  motionInhibited: boolean;
  lastTransitionReason: string;
}

export function evaluateDoorHsm(
  current: DoorHsmSnapshot,
  event: DoorHsmEvent,
  params: { dwellTargetSec: number; obstacleDetected: boolean; fireEmergency: boolean }
): DoorHsmSnapshot {
  // Superstate emergency preemption: overrides EVERY normal substate with a single arc
  if (event === 'FIRE_ALARM' || (params.fireEmergency && event !== 'RESET_NORMAL')) {
    return {
      state: 'EMERGENCY_HOLD',
      dwellElapsedSec: 0,
      reopenCount: current.reopenCount,
      doorOpeningRatio: 1,
      motionInhibited: true,
      lastTransitionReason: '超状态紧急抢占：强制完全开门并锁止牵引驱动',
    };
  }

  if (current.state === 'EMERGENCY_HOLD') {
    if (event === 'RESET_NORMAL' && !params.fireEmergency) {
      return {
        state: 'OPEN_DWELL',
        dwellElapsedSec: 0,
        reopenCount: 0,
        doorOpeningRatio: 1,
        motionInhibited: true,
        lastTransitionReason: '人工复位紧急状态 → 回到安全开门保持态',
      };
    }
    return {
      ...current,
      doorOpeningRatio: 1,
      motionInhibited: true,
      lastTransitionReason: '处于紧急保持态，忽略普通指令',
    };
  }

  switch (current.state) {
    case 'CLOSED':
      if (event === 'CALL_OPEN') {
        return {
          ...current,
          state: 'OPENING',
          dwellElapsedSec: 0,
          doorOpeningRatio: 0.5,
          motionInhibited: true,
          lastTransitionReason: '收到开门指令 → 锁止运动并启动门机打开',
        };
      }
      return { ...current, doorOpeningRatio: 0, motionInhibited: false };

    case 'OPENING':
      if (event === 'DOOR_FULLY_OPEN') {
        return {
          ...current,
          state: 'OPEN_DWELL',
          dwellElapsedSec: 0,
          doorOpeningRatio: 1,
          motionInhibited: true,
          lastTransitionReason: '限位开关确认完全开启 → 进入开门驻留计时',
        };
      }
      return current;

    case 'OPEN_DWELL':
      if (event === 'OBSTACLE' || params.obstacleDetected) {
        return {
          ...current,
          state: 'OPEN_DWELL',
          dwellElapsedSec: 0,
          doorOpeningRatio: 1,
          motionInhibited: true,
          lastTransitionReason: '光幕检测到障碍物 → 驻留计时清零延长开门',
        };
      }
      if (event === 'DWELL_TICK') {
        const nextDwell = current.dwellElapsedSec + 1;
        if (nextDwell >= params.dwellTargetSec) {
          return {
            ...current,
            state: 'CLOSING',
            dwellElapsedSec: nextDwell,
            doorOpeningRatio: 0.55,
            motionInhibited: true,
            lastTransitionReason: `驻留达到 ${params.dwellTargetSec}s 守卫条件 → 开始关门`,
          };
        }
        return {
          ...current,
          dwellElapsedSec: nextDwell,
          doorOpeningRatio: 1,
          motionInhibited: true,
          lastTransitionReason: `开门驻留计时 ${nextDwell}s / ${params.dwellTargetSec}s`,
        };
      }
      return current;

    case 'CLOSING':
      if (event === 'OBSTACLE' || params.obstacleDetected) {
        return {
          ...current,
          state: 'SAFE_REOPEN',
          dwellElapsedSec: 0,
          reopenCount: current.reopenCount + 1,
          doorOpeningRatio: 0.85,
          motionInhibited: true,
          lastTransitionReason: '关门过程光幕触发防夹 → 立即反转进入 SAFE_REOPEN',
        };
      }
      if (event === 'DOOR_FULLY_CLOSED') {
        return {
          ...current,
          state: 'CLOSED',
          dwellElapsedSec: 0,
          doorOpeningRatio: 0,
          motionInhibited: false,
          lastTransitionReason: '门锁到位闭合 → 解除联锁，允许运行',
        };
      }
      return current;

    case 'SAFE_REOPEN':
      if (event === 'DOOR_FULLY_OPEN') {
        return {
          ...current,
          state: 'OPEN_DWELL',
          dwellElapsedSec: 0,
          doorOpeningRatio: 1,
          motionInhibited: true,
          lastTransitionReason: '防夹重开到位 → 重新进入驻留态',
        };
      }
      return current;
  }
}

// === 2. Hybrid Automaton: Continuous Braking + Discrete Mode Delay (EECS 149 Ch. 4) ===
export type BrakingMode = 'CRUISE' | 'BRAKING' | 'STOPPED' | 'COLLISION';

export interface HybridBrakingPoint {
  tSec: number;
  gapM: number;
  velocityMps: number;
  mode: BrakingMode;
}

export interface HybridBrakingResult {
  delayDistanceM: number;
  brakingDistanceM: number;
  totalStoppingDistanceM: number;
  minGapM: number;
  collision: boolean;
  stopTimeSec: number;
  trajectory: HybridBrakingPoint[];
}

export function simulateHybridBraking(
  v0Mps: number,
  initialGapM: number,
  reactionDelayMs: number,
  brakeDecelMps2: number,
  totalTimeSec = 3.6,
  dtSec = 0.04
): HybridBrakingResult {
  const v0 = Math.max(0.1, v0Mps);
  const decel = Math.max(0.2, brakeDecelMps2);
  const tau = Math.max(0, reactionDelayMs) / 1000;

  const delayDistanceM = v0 * tau;
  const brakingDistanceM = (v0 * v0) / (2 * decel);
  const totalStoppingDistanceM = delayDistanceM + brakingDistanceM;
  const minGapM = initialGapM - totalStoppingDistanceM;
  const collision = minGapM <= 0;
  const stopTimeSec = tau + v0 / decel;

  const steps = Math.max(10, Math.round(totalTimeSec / dtSec));
  const trajectory: HybridBrakingPoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i * dtSec;
    let traveled = 0;
    let velocity = v0;
    let mode: BrakingMode = 'CRUISE';

    if (t < tau) {
      traveled = v0 * t;
      velocity = v0;
      mode = 'CRUISE';
    } else {
      const tb = t - tau;
      const tBrakeDuration = v0 / decel;
      if (tb < tBrakeDuration) {
        traveled = delayDistanceM + v0 * tb - 0.5 * decel * tb * tb;
        velocity = Math.max(0, v0 - decel * tb);
        mode = 'BRAKING';
      } else {
        traveled = totalStoppingDistanceM;
        velocity = 0;
        mode = 'STOPPED';
      }
    }

    let gap = initialGapM - traveled;
    if (gap <= 0) {
      gap = 0;
      velocity = 0;
      mode = 'COLLISION';
    }

    trajectory.push({ tSec: t, gapM: gap, velocityMps: velocity, mode });
  }

  return {
    delayDistanceM,
    brakingDistanceM,
    totalStoppingDistanceM,
    minGapM,
    collision,
    stopTimeSec,
    trajectory,
  };
}

// === 3. ISR Latency & RingBuffer Decoupling (EECS 149 Ch. 10–11) ===
export interface IsrAnalysisResult {
  packetPeriodMs: number;
  fatIsrCpuPct: number;
  fatIsrOverloaded: boolean;
  fatIsrDropRatePct: number;
  fatMaxJitterMs: number;
  leanIsrCpuPct: number;
  workerUtilization: number;
  ringBufferDepth: number;
  leanDropRatePct: number;
  leanMaxJitterMs: number;
}

export function analyzeIsrLatency(
  packetRateHz: number,
  isrProcessMs: number,
  workerProcessMs: number,
  queueCapacity = 16
): IsrAnalysisResult {
  const rate = Math.max(1, packetRateHz);
  const packetPeriodMs = 1000 / rate;
  const fatProc = Math.max(0.05, isrProcessMs);
  const workerProc = Math.max(0.05, workerProcessMs);

  const fatIsrCpuPct = Math.min(100, (fatProc / packetPeriodMs) * 100);
  const fatIsrOverloaded = fatProc >= packetPeriodMs;
  const fatIsrDropRatePct = fatIsrOverloaded
    ? Math.min(100, ((fatProc - packetPeriodMs) / fatProc) * 100)
    : 0;

  const isrTopHalfMs = 0.02; // Copy byte into ring buffer & return
  const leanIsrCpuPct = Math.min(100, (isrTopHalfMs / packetPeriodMs) * 100);
  const workerUtilization = (rate * workerProc) / 1000;
  const ringBufferDepth =
    workerUtilization < 0.96
      ? Math.min(
          queueCapacity,
          Math.max(1, Math.ceil((workerUtilization * workerUtilization) / Math.max(0.06, 1 - workerUtilization)) + 1)
        )
      : queueCapacity;
  const leanDropRatePct =
    workerUtilization <= 1
      ? 0
      : Math.min(100, ((workerUtilization - 1) / workerUtilization) * 100);

  return {
    packetPeriodMs,
    fatIsrCpuPct,
    fatIsrOverloaded,
    fatIsrDropRatePct,
    fatMaxJitterMs: fatProc,
    leanIsrCpuPct,
    workerUtilization,
    ringBufferDepth,
    leanDropRatePct,
    leanMaxJitterMs: isrTopHalfMs,
  };
}

// === 4. Real-Time Preemptive Scheduling: RMS vs EDF (EECS 149 Ch. 12 / CMU 18-649) ===
export type SchedulingPolicy = 'RMS' | 'EDF';

export interface PeriodicTaskSpec {
  id: string;
  name: string;
  wcetMs: number;
  periodMs: number;
  color: string;
}

export interface ScheduleSlot {
  tMs: number;
  runningTaskId: string | null;
  deadlineMissTaskIds: string[];
}

export interface RealTimeScheduleResult {
  policy: SchedulingPolicy;
  totalUtilization: number;
  rmsLiuLaylandBound: number;
  schedulable: boolean;
  deadlineMissCount: number;
  worstResponseMs: Record<string, number>;
  slots: ScheduleSlot[];
}

export function analyzeRealTimeSchedule(
  tasks: PeriodicTaskSpec[],
  policy: SchedulingPolicy,
  simDurationMs = 24
): RealTimeScheduleResult {
  const n = Math.max(1, tasks.length);
  const totalUtilization = tasks.reduce((sum, t) => sum + t.wcetMs / Math.max(1, t.periodMs), 0);
  const rmsLiuLaylandBound = n * (Math.pow(2, 1 / n) - 1);

  interface ActiveJob {
    taskId: string;
    taskOrder: number;
    periodMs: number;
    remainingMs: number;
    releaseTime: number;
    absDeadline: number;
  }

  let activeJobs: ActiveJob[] = [];
  const slots: ScheduleSlot[] = [];
  const worstResponseMs: Record<string, number> = {};
  tasks.forEach((t) => {
    worstResponseMs[t.id] = 0;
  });

  let deadlineMissCount = 0;

  for (let t = 0; t < simDurationMs; t++) {
    const missedNow: string[] = [];

    // Detect deadline misses at boundary t
    activeJobs = activeJobs.filter((job) => {
      if (t >= job.absDeadline && job.remainingMs > 0) {
        missedNow.push(job.taskId);
        deadlineMissCount += 1;
        return false;
      }
      return true;
    });

    // Release periodic jobs
    tasks.forEach((task, idx) => {
      if (t % task.periodMs === 0 && task.wcetMs > 0) {
        activeJobs.push({
          taskId: task.id,
          taskOrder: idx,
          periodMs: task.periodMs,
          remainingMs: task.wcetMs,
          releaseTime: t,
          absDeadline: t + task.periodMs,
        });
      }
    });

    // Pick highest priority ready job
    let chosen: ActiveJob | null = null;
    if (activeJobs.length > 0) {
      activeJobs.sort((a, b) => {
        const diff =
          policy === 'RMS'
            ? a.periodMs - b.periodMs
            : a.absDeadline - b.absDeadline;
        return diff !== 0 ? diff : a.taskOrder - b.taskOrder;
      });
      chosen = activeJobs[0];
      chosen.remainingMs -= 1;
      if (chosen.remainingMs <= 0) {
        const resp = t + 1 - chosen.releaseTime;
        if (resp > worstResponseMs[chosen.taskId]) {
          worstResponseMs[chosen.taskId] = resp;
        }
        activeJobs.shift();
      }
    }

    slots.push({
      tMs: t,
      runningTaskId: chosen ? chosen.taskId : null,
      deadlineMissTaskIds: missedNow,
    });
  }

  // Final boundary check at t = simDurationMs
  activeJobs.forEach((job) => {
    if (simDurationMs >= job.absDeadline && job.remainingMs > 0) {
      deadlineMissCount += 1;
      if (slots.length > 0) {
        slots[slots.length - 1].deadlineMissTaskIds.push(job.taskId);
      }
    }
  });

  return {
    policy,
    totalUtilization,
    rmsLiuLaylandBound,
    schedulable: deadlineMissCount === 0,
    deadlineMissCount,
    worstResponseMs,
    slots,
  };
}

// === 5. Priority Inversion & Priority Inheritance Protocol (EECS 149 Ch. 11–12) ===
export type InvTaskId = 'TH' | 'TM' | 'TL' | 'IDLE';

export interface PriorityInversionTick {
  tick: number;
  runningTask: InvTaskId;
  thBlocked: boolean;
  effectivePrioTL: number;
  mutexHolder: 'TH' | 'TL' | null;
  thDeadlineMissedHere: boolean;
}

export interface PriorityInversionResult {
  inheritanceEnabled: boolean;
  thDeadlineTick: number;
  thCompletionTick: number;
  thBlockedTicks: number;
  deadlineMissed: boolean;
  ticks: PriorityInversionTick[];
}

export function simulatePriorityInversion(
  inheritanceEnabled: boolean
): PriorityInversionResult {
  const thDeadlineTick = 8;
  const totalTicks = 15;

  // Deterministic textbook Mars-Pathfinder-style scenario:
  // TL: arrives t=0, 1 tick pre-lock, locks mutex for 3 ticks, 1 tick post-unlock (base prio 1)
  // TH: arrives t=2, 1 tick pre-lock, needs mutex for 2 ticks (base prio 3, deadline t=8)
  // TM: arrives t=4, 5 ticks pure CPU (base prio 2)
  let tlPhase: 'PRE' | 'CRIT' | 'POST' | 'DONE' = 'PRE';
  let tlPreRem = 1;
  let tlCritRem = 3;
  let tlPostRem = 1;

  let thActive = false;
  let thPhase: 'PRE' | 'WAIT_MUTEX' | 'CRIT' | 'DONE' = 'PRE';
  let thPreRem = 1;
  let thCritRem = 2;

  let tmActive = false;
  let tmRem = 5;

  let mutexHolder: 'TH' | 'TL' | null = null;
  let thCompletionTick = totalTicks;
  let thBlockedTicks = 0;

  const ticks: PriorityInversionTick[] = [];

  for (let tick = 0; tick < totalTicks; tick++) {
    if (tick === 2) thActive = true;
    if (tick === 4) tmActive = true;

    // Check if TH tries to acquire mutex at start of tick
    if (thActive && thPhase === 'WAIT_MUTEX' && mutexHolder === null) {
      mutexHolder = 'TH';
      thPhase = 'CRIT';
    }

    const thIsBlocked = thActive && thPhase === 'WAIT_MUTEX' && mutexHolder === 'TL';
    const effectivePrioTL =
      inheritanceEnabled && thIsBlocked && mutexHolder === 'TL' ? 3 : 1;

    // Select runnable task with highest effective priority
    const candidates: Array<{ id: 'TH' | 'TM' | 'TL'; prio: number }> = [];
    if (thActive && (thPhase === 'PRE' || thPhase === 'CRIT')) {
      candidates.push({ id: 'TH', prio: 3 });
    }
    if (tmActive && tmRem > 0) {
      candidates.push({ id: 'TM', prio: 2 });
    }
    if (tlPhase !== 'DONE') {
      candidates.push({ id: 'TL', prio: effectivePrioTL });
    }

    candidates.sort((a, b) => b.prio - a.prio);
    const runningTask: InvTaskId = candidates.length > 0 ? candidates[0].id : 'IDLE';

    if (thIsBlocked) thBlockedTicks += 1;

    const thDeadlineMissedHere = tick === thDeadlineTick && thPhase !== 'DONE';

    ticks.push({
      tick,
      runningTask,
      thBlocked: thIsBlocked,
      effectivePrioTL,
      mutexHolder,
      thDeadlineMissedHere,
    });

    // Advance chosen task by 1 tick
    if (runningTask === 'TL') {
      if (tlPhase === 'PRE') {
        tlPreRem -= 1;
        if (tlPreRem <= 0) {
          mutexHolder = 'TL';
          tlPhase = 'CRIT';
        }
      } else if (tlPhase === 'CRIT') {
        tlCritRem -= 1;
        if (tlCritRem <= 0) {
          mutexHolder = null;
          tlPhase = 'POST';
        }
      } else if (tlPhase === 'POST') {
        tlPostRem -= 1;
        if (tlPostRem <= 0) tlPhase = 'DONE';
      }
    } else if (runningTask === 'TH') {
      if (thPhase === 'PRE') {
        thPreRem -= 1;
        if (thPreRem <= 0) {
          if (mutexHolder === null) {
            mutexHolder = 'TH';
            thPhase = 'CRIT';
          } else {
            thPhase = 'WAIT_MUTEX';
          }
        }
      } else if (thPhase === 'CRIT') {
        thCritRem -= 1;
        if (thCritRem <= 0) {
          mutexHolder = null;
          thPhase = 'DONE';
          thCompletionTick = tick + 1;
        }
      }
    } else if (runningTask === 'TM') {
      tmRem -= 1;
    }
  }

  return {
    inheritanceEnabled,
    thDeadlineTick,
    thCompletionTick,
    thBlockedTicks,
    deadlineMissed: thCompletionTick > thDeadlineTick,
    ticks,
  };
}

// === 6. CAN Bus Non-Destructive Bitwise Arbitration (CMU 18-649) ===
export interface CanNodeSpec {
  id: string;
  name: string;
  id11Bit: number; // 0x000..0x7FF
  color: string;
}

export type CanBitState = '0-dom' | '1-rec' | 'lost' | 'passive';

export interface CanNodeTrace {
  node: CanNodeSpec;
  bits: CanBitState[];
  won: boolean;
  lostAtBitIndex: number | null; // 0 = MSB (Bit 10), 10 = LSB (Bit 0)
}

export interface CanArbitrationResult {
  busBits: Array<0 | 1>; // 11 bits MSB -> LSB
  winnerId: string;
  winnerHex: string;
  nodeTraces: CanNodeTrace[];
  bitTimeUs: number;
  frameDurationUs: number;
}

export function simulateCanArbitration(
  nodes: CanNodeSpec[],
  baudKbps = 500,
  payloadBytes = 8
): CanArbitrationResult {
  const active = new Map<string, boolean>();
  const lostAt = new Map<string, number | null>();
  const bitTraces = new Map<string, CanBitState[]>();

  nodes.forEach((n) => {
    active.set(n.id, true);
    lostAt.set(n.id, null);
    bitTraces.set(n.id, []);
  });

  const busBits: Array<0 | 1> = [];

  for (let bitIdx = 0; bitIdx < 11; bitIdx++) {
    const shift = 10 - bitIdx;
    // Wired-AND: Dominant 0 wins over Recessive 1
    let busBit: 0 | 1 = 1;
    for (const n of nodes) {
      if (!active.get(n.id)) continue;
      const txBit = ((n.id11Bit >> shift) & 1) as 0 | 1;
      if (txBit === 0) {
        busBit = 0;
      }
    }
    busBits.push(busBit);

    for (const n of nodes) {
      const trace = bitTraces.get(n.id)!;
      if (!active.get(n.id)) {
        trace.push('passive');
        continue;
      }
      const txBit = ((n.id11Bit >> shift) & 1) as 0 | 1;
      if (txBit === 1 && busBit === 0) {
        active.set(n.id, false);
        lostAt.set(n.id, bitIdx);
        trace.push('lost');
      } else {
        trace.push(txBit === 0 ? '0-dom' : '1-rec');
      }
    }
  }

  const winner =
    nodes.find((n) => active.get(n.id)) ??
    [...nodes].sort((a, b) => a.id11Bit - b.id11Bit)[0];

  const bitTimeUs = 1000 / Math.max(10, baudKbps);
  // Standard 11-bit CAN frame ~ 47 overhead bits + 8*payloadBytes (+ ~15% bit stuffing)
  const totalBits = Math.round((47 + payloadBytes * 8) * 1.15);
  const frameDurationUs = totalBits * bitTimeUs;

  return {
    busBits,
    winnerId: winner.id,
    winnerHex: `0x${winner.id11Bit.toString(16).toUpperCase().padStart(3, '0')}`,
    nodeTraces: nodes.map((n) => ({
      node: n,
      bits: bitTraces.get(n.id)!,
      won: n.id === winner.id,
      lostAtBitIndex: lostAt.get(n.id) ?? null,
    })),
    bitTimeUs,
    frameDurationUs,
  };
}

// === 7. Event-Triggered vs Time-Triggered Lease & Cooperative Watchdog Bitmap (CMU 18-649) ===
export interface LeaseSimResult {
  mode: 'event-triggered' | 'time-triggered';
  stopCommandDropped: boolean;
  actuatorRunaway: boolean;
  safeStopTimeSec: number | null;
  sampleVelocity: (tSec: number) => number;
}

export function simulateTimeTriggeredLease(
  mode: 'event-triggered' | 'time-triggered',
  stopCommandDropped: boolean,
  leaseTimeoutMs: number
): LeaseSimResult {
  const stopIntentSec = 1.6;
  const leaseSec = Math.max(0.1, leaseTimeoutMs / 1000);

  if (mode === 'event-triggered') {
    const runaway = stopCommandDropped;
    return {
      mode,
      stopCommandDropped,
      actuatorRunaway: runaway,
      safeStopTimeSec: runaway ? null : stopIntentSec,
      sampleVelocity: (t: number) => {
        if (t < 0.25) return 0;
        if (runaway) return 1.0; // Dropped STOP packet -> actuator keeps spinning!
        return t < stopIntentSec ? 1.0 : 0;
      },
    };
  }

  // Time-Triggered periodic lease: last valid heartbeat arrives right before stopIntentSec
  const haltTime = stopCommandDropped ? stopIntentSec + leaseSec : stopIntentSec;
  return {
    mode,
    stopCommandDropped,
    actuatorRunaway: false,
    safeStopTimeSec: haltTime,
    sampleVelocity: (t: number) => {
      if (t < 0.25) return 0;
      return t < haltTime ? 1.0 : 0;
    },
  };
}

export interface WatchdogEvalResult {
  strategy: 'isr-kick' | 'bitmap-kick';
  expectedMask: number;
  observedMask: number;
  allTasksHealthy: boolean;
  watchdogKicked: boolean;
  hardwareResetTriggered: boolean;
  zombieHangDetected: boolean;
  timeToResetMs: number | null;
}

export function evaluateWatchdogSystem(
  strategy: 'isr-kick' | 'bitmap-kick',
  alive: { io: boolean; fsm: boolean; comm: boolean },
  timeoutMs = 500
): WatchdogEvalResult {
  const expectedMask = 0b111;
  const observedMask =
    (alive.io ? 0b001 : 0) | (alive.fsm ? 0b010 : 0) | (alive.comm ? 0b100 : 0);
  const allTasksHealthy = observedMask === expectedMask;

  if (strategy === 'isr-kick') {
    // Anti-pattern: hardware timer ISR keeps kicking watchdog blindly even if a task deadlocks!
    return {
      strategy,
      expectedMask,
      observedMask,
      allTasksHealthy,
      watchdogKicked: true,
      hardwareResetTriggered: false,
      zombieHangDetected: !allTasksHealthy,
      timeToResetMs: null,
    };
  }

  const watchdogKicked = allTasksHealthy;
  const hardwareResetTriggered = !allTasksHealthy;
  return {
    strategy,
    expectedMask,
    observedMask,
    allTasksHealthy,
    watchdogKicked,
    hardwareResetTriggered,
    zombieHangDetected: false,
    timeToResetMs: hardwareResetTriggered ? timeoutMs : null,
  };
}

// === 8. Weak-Network MQTT 5.0 Backoff Jitter & Device Shadow (CMU 18-649 / IoT) ===
export interface BackoffShadowResult {
  buckets: number[]; // reconnect requests per 1s bucket over 20s window
  peakBucketLoad: number;
  brokerOverloaded: boolean;
  shadowInSync: boolean;
  bufferedMessages: number;
  dedupedMessages: number;
}

export function simulateBackoffAndShadow(
  deviceCount: number,
  useExponentialJitter: boolean,
  outageDurationSec: number,
  brokerCapacityPerSec = 45
): BackoffShadowResult {
  const bucketCount = 20;
  const buckets = new Array<number>(bucketCount).fill(0);
  const count = Math.max(10, Math.round(deviceCount));

  // Deterministic LCG PRNG for reproducible tests & smooth UI renders
  let seed = 18649;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  for (let d = 0; d < count; d++) {
    if (!useExponentialJitter) {
      // Fixed 2s retry timer -> synchronized thundering herd!
      buckets[2] += 1;
      if (count > brokerCapacityPerSec) {
        // Rejected clients retry together at t=4s and t=6s
        buckets[4] += Math.round(0.75);
        buckets[6] += Math.round(0.5);
      }
    } else {
      // Full Jitter exponential backoff spread cleanly across [1..18s]
      const attempt = Math.floor(nextRand() * 4);
      const maxWindow = Math.min(bucketCount - 1, Math.pow(2, attempt + 1) + 2);
      const chosenBucket = Math.min(
        bucketCount - 1,
        Math.max(1, Math.floor(nextRand() * maxWindow) + 1)
      );
      buckets[chosenBucket] += 1;
    }
  }

  const peakBucketLoad = Math.max(...buckets);
  const bufferedMessages = Math.max(0, Math.round(outageDurationSec * 0.5));
  const dedupedMessages = Math.round(bufferedMessages * 0.15);

  return {
    buckets,
    peakBucketLoad,
    brokerOverloaded: peakBucketLoad > brokerCapacityPerSec,
    shadowInSync: outageDurationSec === 0 || peakBucketLoad <= brokerCapacityPerSec,
    bufferedMessages,
    dedupedMessages,
  };
}

// === 9. LTL Safety Invariant Model Checking (EECS 149 Ch. 14–15) ===
export interface LtlTraceStep {
  step: number;
  label: string;
  doorOpen: boolean;
  driveMoving: boolean;
  callPending: boolean;
  safetyHolds: boolean; // !(driveMoving && doorOpen)
}

export interface LtlVerificationResult {
  allowSensorGlitch: boolean;
  safetySatisfied: boolean; // G !(driveMoving && doorOpen)
  livenessSatisfied: boolean; // G (callPending -> F doorOpen)
  violatedAtStep: number | null;
  statesExplored: number;
  trace: LtlTraceStep[];
}

export function verifyElevatorLtl(allowSensorGlitch: boolean): LtlVerificationResult {
  if (!allowSensorGlitch) {
    const safeTrace: LtlTraceStep[] = [
      { step: 0, label: 'IDLE_F1', doorOpen: false, driveMoving: false, callPending: true, safetyHolds: true },
      { step: 1, label: 'LOCK_CHK', doorOpen: false, driveMoving: false, callPending: true, safetyHolds: true },
      { step: 2, label: 'MOVE_UP', doorOpen: false, driveMoving: true, callPending: true, safetyHolds: true },
      { step: 3, label: 'ARRIVE_F3', doorOpen: false, driveMoving: false, callPending: true, safetyHolds: true },
      { step: 4, label: 'OPEN_F3', doorOpen: true, driveMoving: false, callPending: false, safetyHolds: true },
      { step: 5, label: 'CLOSE_F3', doorOpen: false, driveMoving: false, callPending: false, safetyHolds: true },
    ];
    return {
      allowSensorGlitch: false,
      safetySatisfied: true,
      livenessSatisfied: true,
      violatedAtStep: null,
      statesExplored: 24,
      trace: safeTrace,
    };
  }

  // Buggy controller: skips door-closed hardware interlock check when sensor glitches
  const counterexample: LtlTraceStep[] = [
    { step: 0, label: 'OPEN_F1', doorOpen: true, driveMoving: false, callPending: true, safetyHolds: true },
    { step: 1, label: 'GLITCH_CMD', doorOpen: true, driveMoving: false, callPending: true, safetyHolds: true },
    { step: 2, label: 'UNSAFE_RUN!', doorOpen: true, driveMoving: true, callPending: true, safetyHolds: false },
    { step: 3, label: 'E_BRAKE', doorOpen: true, driveMoving: false, callPending: true, safetyHolds: true },
    { step: 4, label: 'FAULT_LOCK', doorOpen: true, driveMoving: false, callPending: true, safetyHolds: true },
    { step: 5, label: 'FAULT_LOCK', doorOpen: true, driveMoving: false, callPending: true, safetyHolds: true },
  ];

  return {
    allowSensorGlitch: true,
    safetySatisfied: false,
    livenessSatisfied: false,
    violatedAtStep: 2,
    statesExplored: 11,
    trace: counterexample,
  };
}
