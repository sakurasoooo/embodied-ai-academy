import { describe, expect, it } from 'vitest';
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
  type DoorHsmSnapshot,
  type PeriodicTaskSpec,
} from './cpsEngine';

describe('UCB EECS 149 & CMU 18-649 CPS / Distributed Embedded Engine', () => {
  it('enforces Hierarchical State Machine superstate emergency preemption and obstacle reopen', () => {
    let snap: DoorHsmSnapshot = {
      state: 'CLOSED',
      dwellElapsedSec: 0,
      reopenCount: 0,
      doorOpeningRatio: 0,
      motionInhibited: false,
      lastTransitionReason: 'init',
    };

    snap = evaluateDoorHsm(snap, 'CALL_OPEN', { dwellTargetSec: 3, obstacleDetected: false, fireEmergency: false });
    expect(snap.state).toBe('OPENING');
    expect(snap.motionInhibited).toBe(true);

    snap = evaluateDoorHsm(snap, 'DOOR_FULLY_OPEN', { dwellTargetSec: 3, obstacleDetected: false, fireEmergency: false });
    expect(snap.state).toBe('OPEN_DWELL');

    // Advance dwell 3 ticks -> transitions to CLOSING
    for (let i = 0; i < 3; i++) {
      snap = evaluateDoorHsm(snap, 'DWELL_TICK', { dwellTargetSec: 3, obstacleDetected: false, fireEmergency: false });
    }
    expect(snap.state).toBe('CLOSING');

    // Obstacle while closing -> SAFE_REOPEN
    snap = evaluateDoorHsm(snap, 'OBSTACLE', { dwellTargetSec: 3, obstacleDetected: true, fireEmergency: false });
    expect(snap.state).toBe('SAFE_REOPEN');
    expect(snap.reopenCount).toBe(1);

    // Fire alarm preempts from ANY state into EMERGENCY_HOLD
    snap = evaluateDoorHsm(snap, 'FIRE_ALARM', { dwellTargetSec: 3, obstacleDetected: false, fireEmergency: true });
    expect(snap.state).toBe('EMERGENCY_HOLD');
    expect(snap.doorOpeningRatio).toBe(1);
    expect(snap.motionInhibited).toBe(true);
  });

  it('computes exact Hybrid Automaton stopping distance and detects delay-induced collision', () => {
    // v0 = 2 m/s, delay = 100ms (0.2m), decel = 2 m/s^2 (brake dist = 4/4 = 1.0m) => total = 1.2m
    const safe = simulateHybridBraking(2.0, 2.0, 100, 2.0);
    expect(safe.delayDistanceM).toBeCloseTo(0.2, 5);
    expect(safe.brakingDistanceM).toBeCloseTo(1.0, 5);
    expect(safe.totalStoppingDistanceM).toBeCloseTo(1.2, 5);
    expect(safe.minGapM).toBeCloseTo(0.8, 5);
    expect(safe.collision).toBe(false);

    // Large 600ms delay -> delayDist = 1.2m + brake 1.0m = 2.2m > 2.0m gap -> collision!
    const crash = simulateHybridBraking(2.0, 2.0, 600, 2.0);
    expect(crash.collision).toBe(true);
    expect(crash.minGapM).toBeLessThan(0);
  });

  it('proves Fat ISR drops packets while Lean ISR + RingBuffer eliminates interrupt jitter', () => {
    // 500 Hz -> 2ms period. 3ms inside ISR overloads; 1.2ms worker with 0.02ms ISR stays stable.
    const res = analyzeIsrLatency(500, 3.0, 1.2, 16);
    expect(res.fatIsrOverloaded).toBe(true);
    expect(res.fatIsrDropRatePct).toBeGreaterThan(30);
    expect(res.leanIsrCpuPct).toBeCloseTo(1.0, 4);
    expect(res.leanDropRatePct).toBe(0);
    expect(res.leanMaxJitterMs).toBeLessThan(0.05);
  });

  it('demonstrates U=95.8% task set failing under RMS yet passing with 0 misses under EDF', () => {
    const tasks: PeriodicTaskSpec[] = [
      { id: 'T1', name: 'Motor', wcetMs: 2, periodMs: 6, color: '#22d3ee' },
      { id: 'T2', name: 'FSM', wcetMs: 3, periodMs: 8, color: '#f59e0b' },
      { id: 'T3', name: 'Comm', wcetMs: 3, periodMs: 12, color: '#10b981' },
    ];
    const rms = analyzeRealTimeSchedule(tasks, 'RMS', 24);
    const edf = analyzeRealTimeSchedule(tasks, 'EDF', 24);

    expect(rms.totalUtilization).toBeCloseTo(2 / 6 + 3 / 8 + 3 / 12, 5);
    expect(rms.rmsLiuLaylandBound).toBeCloseTo(3 * (Math.pow(2, 1 / 3) - 1), 4);
    expect(rms.schedulable).toBe(false);
    expect(rms.deadlineMissCount).toBeGreaterThan(0);

    expect(edf.schedulable).toBe(true);
    expect(edf.deadlineMissCount).toBe(0);
  });

  it('reproduces unbounded Priority Inversion and verifies Priority Inheritance meets deadline', () => {
    const broken = simulatePriorityInversion(false);
    expect(broken.deadlineMissed).toBe(true);
    expect(broken.thBlockedTicks).toBeGreaterThanOrEqual(6);

    const fixed = simulatePriorityInversion(true);
    expect(fixed.deadlineMissed).toBe(false);
    expect(fixed.thCompletionTick).toBeLessThanOrEqual(fixed.thDeadlineTick);
    expect(fixed.thBlockedTicks).toBeLessThan(broken.thBlockedTicks);
  });

  it('executes non-destructive CAN 11-bit bitwise arbitration (lowest ID wins)', () => {
    const res = simulateCanArbitration([
      { id: 'A', name: 'E-Stop', id11Bit: 0x080, color: '#fb7185' },
      { id: 'B', name: 'Drive', id11Bit: 0x1a4, color: '#22d3ee' },
      { id: 'C', name: 'Temp', id11Bit: 0x3f0, color: '#f59e0b' },
    ]);

    expect(res.winnerId).toBe('A');
    expect(res.winnerHex).toBe('0x080');
    expect(res.busBits.length).toBe(11);
    const traceC = res.nodeTraces.find((t) => t.node.id === 'C')!;
    const traceB = res.nodeTraces.find((t) => t.node.id === 'B')!;
    // 0x3F0 = 011_1111_0000 (bit 1 = 1), 0x1A4 = 001_1010_0100 (bit 2 = 1), 0x080 = 000_1000_0000
    expect(traceC.lostAtBitIndex).toBe(1);
    expect(traceB.lostAtBitIndex).toBe(2);
    expect(res.nodeTraces[0].won).toBe(true);
  });

  it('contrasts Event-Triggered runaway on dropped STOP vs Time-Triggered lease safe halt', () => {
    const et = simulateTimeTriggeredLease('event-triggered', true, 300);
    expect(et.actuatorRunaway).toBe(true);
    expect(et.sampleVelocity(3.0)).toBe(1.0);

    const tt = simulateTimeTriggeredLease('time-triggered', true, 300);
    expect(tt.actuatorRunaway).toBe(false);
    expect(tt.safeStopTimeSec).toBeCloseTo(1.9, 5);
    expect(tt.sampleVelocity(2.5)).toBe(0);
  });

  it('proves ISR watchdog causes zombie hang while bitmap watchdog triggers fail-safe reset', () => {
    const zombie = evaluateWatchdogSystem('isr-kick', { io: true, fsm: true, comm: false }, 500);
    expect(zombie.zombieHangDetected).toBe(true);
    expect(zombie.hardwareResetTriggered).toBe(false);

    const safe = evaluateWatchdogSystem('bitmap-kick', { io: true, fsm: true, comm: false }, 500);
    expect(safe.zombieHangDetected).toBe(false);
    expect(safe.hardwareResetTriggered).toBe(true);
    expect(safe.timeToResetMs).toBe(500);
  });

  it('shows exponential backoff with jitter flattens thundering-herd reconnect storms', () => {
    const storm = simulateBackoffAndShadow(120, false, 60, 45);
    const smooth = simulateBackoffAndShadow(120, true, 60, 45);

    expect(storm.brokerOverloaded).toBe(true);
    expect(storm.peakBucketLoad).toBe(120);
    expect(smooth.peakBucketLoad).toBeLessThan(storm.peakBucketLoad / 2);
    expect(smooth.brokerOverloaded).toBe(false);
  });

  it('verifies LTL safety invariant G!(moving && doorOpen) and produces counterexample on fault', () => {
    const safe = verifyElevatorLtl(false);
    expect(safe.safetySatisfied).toBe(true);
    expect(safe.violatedAtStep).toBeNull();

    const buggy = verifyElevatorLtl(true);
    expect(buggy.safetySatisfied).toBe(false);
    expect(buggy.violatedAtStep).toBe(2);
    expect(buggy.trace[2].driveMoving && buggy.trace[2].doorOpen).toBe(true);
  });
});
