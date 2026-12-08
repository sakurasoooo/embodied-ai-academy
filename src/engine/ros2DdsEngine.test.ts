import { describe, expect, it } from 'vitest';
import {
  analyzeZeroCopyTransport,
  calculateDiscoveryTraffic,
  evaluateQosCompatibility,
  simulateRealTimeJitter,
  simulateRos2Executor,
  simulateRtpsWhc,
} from './ros2DdsEngine';

describe('ROS 2 & DDS Internals Simulation Engine', () => {
  it('reproduces classical SingleThreadedExecutor timer starvation vs EventsExecutor FIFO fairness', () => {
    // High-frequency timer (period 2ms, work 2ms) starves subscription in WaitSet polling mode
    const starved = simulateRos2Executor('waitset-polling', 2, 2, 3, 24);
    expect(starved.subStarved).toBe(true);
    expect(starved.subExecutedCount).toBe(0);
    expect(starved.waitsetRebuildCount).toBeGreaterThan(0);

    // EventsExecutor drains both Timer and Subscription fairly in FIFO order with 0 waitset rebuilds
    const fair = simulateRos2Executor('events-queue', 2, 2, 3, 24);
    expect(fair.subStarved).toBe(false);
    expect(fair.subExecutedCount).toBeGreaterThanOrEqual(4);
    expect(fair.waitsetRebuildCount).toBe(0);
  });

  it('enforces asymmetric OMG DDS RxO (Offered >= Requested) QoS compatibility rules', () => {
    // Offered RELIABLE satisfies Requested BEST_EFFORT
    const ok = evaluateQosCompatibility(
      { reliability: 'RELIABLE', durability: 'TRANSIENT_LOCAL', deadlineMs: 50, liveliness: 'MANUAL_BY_TOPIC' },
      { reliability: 'BEST_EFFORT', durability: 'VOLATILE', deadlineMs: 100, liveliness: 'AUTOMATIC' }
    );
    expect(ok.compatible).toBe(true);
    expect(ok.reasons.length).toBe(0);

    // Offered BEST_EFFORT fails Requested RELIABLE; Offered VOLATILE fails TRANSIENT_LOCAL
    const fail = evaluateQosCompatibility(
      { reliability: 'BEST_EFFORT', durability: 'VOLATILE', deadlineMs: 200, liveliness: 'AUTOMATIC' },
      { reliability: 'RELIABLE', durability: 'TRANSIENT_LOCAL', deadlineMs: 50, liveliness: 'MANUAL_BY_TOPIC' }
    );
    expect(fail.compatible).toBe(false);
    expect(fail.reasons.length).toBe(4);
  });

  it('enables Late-Joiner history only when both Writer and Reader use TRANSIENT_LOCAL', () => {
    const bothTL = evaluateQosCompatibility(
      { reliability: 'RELIABLE', durability: 'TRANSIENT_LOCAL', deadlineMs: 100, liveliness: 'AUTOMATIC' },
      { reliability: 'RELIABLE', durability: 'TRANSIENT_LOCAL', deadlineMs: 100, liveliness: 'AUTOMATIC' }
    );
    expect(bothTL.compatible).toBe(true);
    expect(bothTL.lateJoinerGetsHistory).toBe(true);
  });

  it('models quadratic O(N^2) DDS multicast discovery traffic vs linear rmw_zenoh router scaling', () => {
    const small = calculateDiscoveryTraffic('dds-multicast', 6, 8);
    const large = calculateDiscoveryTraffic('dds-multicast', 24, 8);
    // 4x participants -> > 14x discovery packets (quadratic explosion)
    expect(large.totalDiscoveryPackets).toBeGreaterThan(small.totalDiscoveryPackets * 14);
    expect(large.congested).toBe(true);

    const zenoh = calculateDiscoveryTraffic('rmw-zenoh', 24, 8);
    expect(zenoh.totalDiscoveryPackets).toBeLessThan(large.totalDiscoveryPackets / 10);
    expect(zenoh.congested).toBe(false);
  });

  it('simulates RTPS WriterHistoryCache HEARTBEAT/ACKNACK retransmission and KEEP_LAST eviction', () => {
    const reliableRetx = simulateRtpsWhc('RELIABLE', 'KEEP_LAST', 5, true);
    expect(reliableRetx.retransmitTriggered).toBe(true);
    expect(reliableRetx.finalDeliveredSamples).toBe(5);
    expect(reliableRetx.steps.some((s) => s.packetType === 'ACKNACK')).toBe(true);

    // Depth too shallow under KEEP_LAST evicts Seq 3 before ACKNACK arrives
    const evicted = simulateRtpsWhc('RELIABLE', 'KEEP_LAST', 2, true);
    expect(evicted.retransmitTriggered).toBe(false);
    expect(evicted.finalDeliveredSamples).toBe(4);

    // KEEP_ALL with shallow depth triggers backpressure block
    const backpressure = simulateRtpsWhc('RELIABLE', 'KEEP_ALL', 2, true);
    expect(backpressure.writerBlockedByBackpressure).toBe(true);

    // BEST_EFFORT drops Seq 3 without retransmission
    const bestEffort = simulateRtpsWhc('BEST_EFFORT', 'KEEP_LAST', 5, true);
    expect(bestEffort.retransmitTriggered).toBe(false);
    expect(bestEffort.finalDeliveredSamples).toBe(5);
  });

  it('detects Iceoryx LoanedMessage POD constraint fallback on variable-length PointCloud2 vectors', () => {
    // 4MB frame @ 30Hz -> 480 MB/s copy bandwidth in standard inter-process DDS
    const ddsCopy = analyzeZeroCopyTransport('inter-dds-copy', 4, 30, false);
    expect(ddsCopy.effectiveCopies).toBe(4);
    expect(ddsCopy.cpuCopyBandwidthMBps).toBeCloseTo(480, 4);

    // Intra-process unique_ptr achieves 0 copies even for non-POD vectors, but is single-process only
    const intra = analyzeZeroCopyTransport('intra-process-ptr', 4, 30, false);
    expect(intra.effectiveCopies).toBe(0);
    expect(intra.crossProcessCapable).toBe(false);

    // Iceoryx loaned SHM achieves 0 copies cross-process for POD structs
    const podShm = analyzeZeroCopyTransport('iceoryx-loaned-shm', 4, 30, true);
    expect(podShm.effectiveCopies).toBe(0);
    expect(podShm.podFallbackTriggered).toBe(false);
    expect(podShm.crossProcessCapable).toBe(true);

    // Variable-length non-POD vector triggers fallback back to 4 copies!
    const nonPodShm = analyzeZeroCopyTransport('iceoryx-loaned-shm', 4, 30, false);
    expect(nonPodShm.podFallbackTriggered).toBe(true);
    expect(nonPodShm.effectiveCopies).toBe(4);
  });

  it('converges 1kHz control loop p99.9 latency under 250us only when all 4 RT mitigations hold', () => {
    const unhardened = simulateRealTimeJitter({
      preemptRt: false,
      lockFreeMemoryPool: false,
      alignedDdsThreadPrio: false,
      isolateCallbackGroup: false,
    });
    expect(unhardened.deadline1000UsMissed).toBe(true);
    expect(unhardened.p999Us).toBeGreaterThan(1000);

    const hardened = simulateRealTimeJitter({
      preemptRt: true,
      lockFreeMemoryPool: true,
      alignedDdsThreadPrio: true,
      isolateCallbackGroup: true,
    });
    expect(hardened.deadline1000UsMissed).toBe(false);
    expect(hardened.p999Us).toBeLessThan(250);
    expect(hardened.p50Us).toBeLessThan(unhardened.p50Us);
  });

  it('allows subscriptions to execute under waitset-polling when timer period exceeds callback work', () => {
    const ok = simulateRos2Executor('waitset-polling', 6, 2, 4, 24);
    expect(ok.subStarved).toBe(false);
    expect(ok.subExecutedCount).toBeGreaterThanOrEqual(4);
    expect(ok.timerExecutedCount).toBeGreaterThanOrEqual(3);
  });

  it('ranks discovery traffic cleanly: dds-multicast >> discovery-server > rmw-zenoh', () => {
    const mc = calculateDiscoveryTraffic('dds-multicast', 20, 6);
    const ds = calculateDiscoveryTraffic('discovery-server', 20, 6);
    const zn = calculateDiscoveryTraffic('rmw-zenoh', 20, 6);

    expect(mc.totalDiscoveryPackets).toBeGreaterThan(ds.totalDiscoveryPackets * 5);
    expect(ds.totalDiscoveryPackets).toBeGreaterThan(zn.totalDiscoveryPackets);
    expect(mc.curveByNodes.length).toBeGreaterThan(10);
  });

  it('shows PREEMPT_RT alone cannot eliminate heap/thread-priority real-time jitter spikes', () => {
    const onlyKernel = simulateRealTimeJitter({
      preemptRt: true,
      lockFreeMemoryPool: false,
      alignedDdsThreadPrio: false,
      isolateCallbackGroup: false,
    });
    const fullRt = simulateRealTimeJitter({
      preemptRt: true,
      lockFreeMemoryPool: true,
      alignedDdsThreadPrio: true,
      isolateCallbackGroup: true,
    });
    expect(onlyKernel.p999Us).toBeGreaterThan(fullRt.p999Us * 3);
    expect(onlyKernel.deadline1000UsMissed).toBe(true);
  });
});
