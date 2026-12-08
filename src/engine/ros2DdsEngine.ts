/**
 * Pure TypeScript simulation & analytical kernel for
 * Course 03: ROS 2 Systems Architecture, OMG DDS / RTPS Internals,
 * and Real-Time / Zero-Copy / Discovery Scaling Bottlenecks.
 */

// === 1. ROS 2 Executor: WaitSet Polling Starvation vs EventsExecutor FIFO ===
export type ExecutorMode = 'waitset-polling' | 'events-queue';

export interface ExecutorSlot {
  tMs: number;
  running: 'TIMER' | 'SUB' | 'IDLE';
  subBacklog: number;
}

export interface ExecutorSimResult {
  mode: ExecutorMode;
  slots: ExecutorSlot[];
  timerExecutedCount: number;
  subExecutedCount: number;
  totalSubArrivals: number;
  maxSubBacklog: number;
  subStarved: boolean;
  avgSubLatencyMs: number;
  waitsetRebuildCount: number;
}

export function simulateRos2Executor(
  mode: ExecutorMode,
  timerPeriodMs: number,
  callbackWorkMs: number,
  subPeriodMs: number,
  windowMs = 24
): ExecutorSimResult {
  const tPeriod = Math.max(1, Math.round(timerPeriodMs));
  const work = Math.max(1, Math.round(callbackWorkMs));
  const sPeriod = Math.max(1, Math.round(subPeriodMs));

  const slots: ExecutorSlot[] = [];
  let busyUntil = 0;
  let currentRunning: 'TIMER' | 'SUB' | 'IDLE' = 'IDLE';

  let timerPending = false;
  const subQueue: number[] = [];
  const fifoQueue: Array<{ kind: 'TIMER' | 'SUB'; readyAt: number }> = [];

  let timerExecutedCount = 0;
  let subExecutedCount = 0;
  let totalSubArrivals = 0;
  let maxSubBacklog = 0;
  let subLatencySum = 0;
  let waitsetRebuildCount = 0;

  for (let t = 0; t < windowMs; t++) {
    // Periodic timer & subscription arrivals at millisecond t
    if (t % tPeriod === 0) {
      timerPending = true;
      fifoQueue.push({ kind: 'TIMER', readyAt: t });
    }
    if (t % sPeriod === 0) {
      subQueue.push(t);
      totalSubArrivals += 1;
      fifoQueue.push({ kind: 'SUB', readyAt: t });
    }

    if (t >= busyUntil) {
      currentRunning = 'IDLE';

      if (mode === 'waitset-polling') {
        // SingleThreadedExecutor::get_next_executable() rebuilds waitset and ALWAYS prioritizes Timers over Subscriptions
        if (timerPending || subQueue.length > 0) {
          waitsetRebuildCount += 1;
        }
        if (timerPending) {
          timerPending = false;
          currentRunning = 'TIMER';
          busyUntil = t + work;
          timerExecutedCount += 1;
        } else if (subQueue.length > 0) {
          const arrivedAt = subQueue.shift()!;
          currentRunning = 'SUB';
          busyUntil = t + work;
          subExecutedCount += 1;
          subLatencySum += t + work - arrivedAt;
        }
      } else {
        // EventsExecutor pops directly from FIFO EventsQueue (zero waitset polling scans)
        if (fifoQueue.length > 0) {
          const ev = fifoQueue.shift()!;
          if (ev.kind === 'TIMER') {
            timerPending = false;
            currentRunning = 'TIMER';
            busyUntil = t + work;
            timerExecutedCount += 1;
          } else {
            subQueue.shift();
            currentRunning = 'SUB';
            busyUntil = t + work;
            subExecutedCount += 1;
            subLatencySum += t + work - ev.readyAt;
          }
        }
      }
    }

    const backlog = subQueue.length;
    if (backlog > maxSubBacklog) maxSubBacklog = backlog;

    slots.push({
      tMs: t,
      running: currentRunning,
      subBacklog: backlog,
    });
  }

  const subStarved = totalSubArrivals > 0 && subExecutedCount === 0;
  const avgSubLatencyMs =
    subExecutedCount > 0 ? subLatencySum / subExecutedCount : windowMs;

  return {
    mode,
    slots,
    timerExecutedCount,
    subExecutedCount,
    totalSubArrivals,
    maxSubBacklog,
    subStarved,
    avgSubLatencyMs,
    waitsetRebuildCount,
  };
}

// === 2. OMG DDS QoS RxO (Requested vs Offered) Compatibility Matrix ===
export type QosReliability = 'RELIABLE' | 'BEST_EFFORT';
export type QosDurability = 'TRANSIENT_LOCAL' | 'VOLATILE';
export type QosLiveliness = 'MANUAL_BY_TOPIC' | 'AUTOMATIC';

export interface QosProfileSpec {
  reliability: QosReliability;
  durability: QosDurability;
  deadlineMs: number;
  liveliness: QosLiveliness;
}

export interface QosMatchResult {
  compatible: boolean;
  reasons: string[];
  lateJoinerGetsHistory: boolean;
}

export function evaluateQosCompatibility(
  writer: QosProfileSpec,
  reader: QosProfileSpec
): QosMatchResult {
  const reasons: string[] = [];

  // Reliability: Offered RELIABLE >= Requested BEST_EFFORT, but BEST_EFFORT cannot satisfy RELIABLE
  if (writer.reliability === 'BEST_EFFORT' && reader.reliability === 'RELIABLE') {
    reasons.push('Reliability 冲突：Writer 仅提供 BEST_EFFORT，无法满足 Reader 的 RELIABLE 要求');
  }

  // Durability: Offered TRANSIENT_LOCAL >= Requested VOLATILE, but VOLATILE cannot satisfy TRANSIENT_LOCAL
  if (writer.durability === 'VOLATILE' && reader.durability === 'TRANSIENT_LOCAL') {
    reasons.push('Durability 冲突：Writer 为 VOLATILE（无历史缓存），无法满足 TRANSIENT_LOCAL 晚加入拉取');
  }

  // Deadline: Offered period must be <= Requested deadline period
  if (writer.deadlineMs > reader.deadlineMs) {
    reasons.push(
      `Deadline 冲突：Writer 承诺周期 ${writer.deadlineMs}ms 慢于 Reader 要求的 ${reader.deadlineMs}ms`
    );
  }

  // Liveliness: Offered MANUAL_BY_TOPIC >= Requested AUTOMATIC, not vice versa
  if (writer.liveliness === 'AUTOMATIC' && reader.liveliness === 'MANUAL_BY_TOPIC') {
    reasons.push('Liveliness 冲突：Writer 为 AUTOMATIC，弱于 Reader 要求的 MANUAL_BY_TOPIC');
  }

  const compatible = reasons.length === 0;
  const lateJoinerGetsHistory =
    compatible &&
    writer.durability === 'TRANSIENT_LOCAL' &&
    reader.durability === 'TRANSIENT_LOCAL';

  return {
    compatible,
    reasons,
    lateJoinerGetsHistory,
  };
}

// === 3. RTPS SPDP/SEDP O(N^2) Discovery Storm vs Discovery Server vs rmw_zenoh ===
export type DiscoveryTopology = 'dds-multicast' | 'discovery-server' | 'rmw-zenoh';

export interface DiscoveryScalingResult {
  topology: DiscoveryTopology;
  participants: number;
  endpointsPerNode: number;
  totalDiscoveryPackets: number;
  burstBandwidthKbps: number;
  wifiSaturationPct: number;
  congested: boolean;
  complexityLabel: string;
  curveByNodes: Array<{ n: number; multicastKbps: number; serverKbps: number; zenohKbps: number }>;
}

function computeTopologyPackets(
  topology: DiscoveryTopology,
  n: number,
  e: number
): number {
  const safeN = Math.max(2, Math.round(n));
  const safeE = Math.max(2, Math.round(e));
  if (topology === 'dds-multicast') {
    // SPDP participant announcements + O(N^2) SEDP endpoint matching handshakes
    return safeN * (safeN - 1) * (safeE + 2);
  }
  if (topology === 'discovery-server') {
    // Client-server registration + filtered matched endpoint updates
    return Math.round(safeN * safeE * 2.4 + safeN * 4);
  }
  // rmw_zenoh: unicast session + compact key-expression declaration to router
  return Math.round(safeN * safeE * 0.9 + safeN * 2);
}

export function calculateDiscoveryTraffic(
  topology: DiscoveryTopology,
  participants: number,
  endpointsPerNode: number,
  wifiMulticastMbps = 2.0
): DiscoveryScalingResult {
  const n = Math.max(2, Math.round(participants));
  const e = Math.max(2, Math.round(endpointsPerNode));
  const packetBytes = 420; // Typical RTPS SPDP/SEDP submessage payload + UDP/IP overhead
  const burstWindowSec = 2.0;

  const packetsToKbps = (pkts: number) => (pkts * packetBytes * 8) / (1000 * burstWindowSec);
  const totalDiscoveryPackets = computeTopologyPackets(topology, n, e);
  const burstBandwidthKbps = packetsToKbps(totalDiscoveryPackets);

  // Wi-Fi multicast is locked to lowest basic PHY rate (typically 1–6 Mbps); unicast runs much faster
  const effectiveLinkKbps =
    topology === 'dds-multicast' ? wifiMulticastMbps * 1000 : wifiMulticastMbps * 1000 * 6;
  const wifiSaturationPct = Math.min(100, (burstBandwidthKbps / Math.max(100, effectiveLinkKbps)) * 100);

  const curveByNodes: DiscoveryScalingResult['curveByNodes'] = [];
  for (let k = 2; k <= 36; k += 2) {
    curveByNodes.push({
      n: k,
      multicastKbps: packetsToKbps(computeTopologyPackets('dds-multicast', k, e)),
      serverKbps: packetsToKbps(computeTopologyPackets('discovery-server', k, e)),
      zenohKbps: packetsToKbps(computeTopologyPackets('rmw-zenoh', k, e)),
    });
  }

  return {
    topology,
    participants: n,
    endpointsPerNode: e,
    totalDiscoveryPackets,
    burstBandwidthKbps,
    wifiSaturationPct,
    congested: wifiSaturationPct > 65,
    complexityLabel:
      topology === 'dds-multicast'
        ? 'O(N² · E) 全网组播洪泛'
        : topology === 'discovery-server'
        ? 'O(N · E) 集中式发现过滤'
        : 'O(N · E) Zenoh 单播路由',
    curveByNodes,
  };
}

// === 4. RTPS WriterHistoryCache (WHC) & HEARTBEAT / ACKNACK Retransmission ===
export type HistoryKind = 'KEEP_LAST' | 'KEEP_ALL';

export interface WhcWireStep {
  step: number;
  label: string;
  packetType: 'DATA' | 'HEARTBEAT' | 'ACKNACK' | 'RETRANSMIT' | 'DROPPED';
  seqNum: number;
  deliveredCount: number;
  whcOccupied: number;
  headOfLineBlocked: boolean;
}

export interface RtpsWhcResult {
  reliability: QosReliability;
  historyKind: HistoryKind;
  historyDepth: number;
  droppedSeq: number | null;
  retransmitTriggered: boolean;
  writerBlockedByBackpressure: boolean;
  finalDeliveredSamples: number;
  steps: WhcWireStep[];
}

export function simulateRtpsWhc(
  reliability: QosReliability,
  historyKind: HistoryKind,
  historyDepth: number,
  dropSeq3: boolean
): RtpsWhcResult {
  const depth = Math.max(1, Math.min(6, Math.round(historyDepth)));
  const steps: WhcWireStep[] = [];

  if (!dropSeq3) {
    for (let s = 1; s <= 6; s++) {
      steps.push({
        step: s - 1,
        label: `DATA#${s}`,
        packetType: 'DATA',
        seqNum: s,
        deliveredCount: s,
        whcOccupied: Math.min(depth, 1),
        headOfLineBlocked: false,
      });
    }
    return {
      reliability,
      historyKind,
      historyDepth: depth,
      droppedSeq: null,
      retransmitTriggered: false,
      writerBlockedByBackpressure: false,
      finalDeliveredSamples: 6,
      steps,
    };
  }

  if (reliability === 'BEST_EFFORT') {
    // Seq 3 dropped permanently, Seq 4-6 continue immediately with zero HOL blocking
    steps.push(
      { step: 0, label: 'DATA#1', packetType: 'DATA', seqNum: 1, deliveredCount: 1, whcOccupied: 1, headOfLineBlocked: false },
      { step: 1, label: 'DATA#2', packetType: 'DATA', seqNum: 2, deliveredCount: 2, whcOccupied: 1, headOfLineBlocked: false },
      { step: 2, label: 'DROP#3', packetType: 'DROPPED', seqNum: 3, deliveredCount: 2, whcOccupied: 0, headOfLineBlocked: false },
      { step: 3, label: 'DATA#4', packetType: 'DATA', seqNum: 4, deliveredCount: 3, whcOccupied: 1, headOfLineBlocked: false },
      { step: 4, label: 'DATA#5', packetType: 'DATA', seqNum: 5, deliveredCount: 4, whcOccupied: 1, headOfLineBlocked: false },
      { step: 5, label: 'DATA#6', packetType: 'DATA', seqNum: 6, deliveredCount: 5, whcOccupied: 1, headOfLineBlocked: false }
    );
    return {
      reliability,
      historyKind,
      historyDepth: depth,
      droppedSeq: 3,
      retransmitTriggered: false,
      writerBlockedByBackpressure: false,
      finalDeliveredSamples: 5,
      steps,
    };
  }

  // RELIABLE mode with Seq 3 dropped:
  // If KEEP_LAST and depth <= 2, WHC evicts Seq 3 before ACKNACK arrives (unrecoverable gap!)
  const evictedBeforeAck = historyKind === 'KEEP_LAST' && depth < 3;
  const writerBlocked = historyKind === 'KEEP_ALL' && depth <= 2;

  steps.push(
    { step: 0, label: 'DATA#1-2', packetType: 'DATA', seqNum: 2, deliveredCount: 2, whcOccupied: Math.min(depth, 2), headOfLineBlocked: false },
    { step: 1, label: 'DROP#3', packetType: 'DROPPED', seqNum: 3, deliveredCount: 2, whcOccupied: Math.min(depth, 3), headOfLineBlocked: true },
    { step: 2, label: 'DATA#4-5', packetType: 'DATA', seqNum: 5, deliveredCount: 2, whcOccupied: Math.min(depth, 4), headOfLineBlocked: true },
    { step: 3, label: 'HB(1..5)', packetType: 'HEARTBEAT', seqNum: 5, deliveredCount: 2, whcOccupied: Math.min(depth, 4), headOfLineBlocked: true },
    { step: 4, label: 'ACKNACK#3', packetType: 'ACKNACK', seqNum: 3, deliveredCount: 2, whcOccupied: Math.min(depth, 4), headOfLineBlocked: true },
    evictedBeforeAck
      ? { step: 5, label: 'GAP#3!', packetType: 'DROPPED', seqNum: 3, deliveredCount: 4, whcOccupied: depth, headOfLineBlocked: false }
      : { step: 5, label: 'RETX#3✓', packetType: 'RETRANSMIT', seqNum: 3, deliveredCount: 5, whcOccupied: 1, headOfLineBlocked: false }
  );

  return {
    reliability,
    historyKind,
    historyDepth: depth,
    droppedSeq: 3,
    retransmitTriggered: !evictedBeforeAck,
    writerBlockedByBackpressure: writerBlocked,
    finalDeliveredSamples: evictedBeforeAck ? 4 : 5,
    steps,
  };
}

// === 5. Intra-Process vs Cross-Process SHM Loaned Message Zero-Copy Analysis ===
export type ZeroCopyMode = 'inter-dds-copy' | 'intra-process-ptr' | 'iceoryx-loaned-shm';

export interface ZeroCopyAnalysisResult {
  mode: ZeroCopyMode;
  effectiveCopies: number;
  cpuCopyBandwidthMBps: number;
  transferLatencyUs: number;
  crossProcessCapable: boolean;
  podFallbackTriggered: boolean;
  statusSummary: string;
}

export function analyzeZeroCopyTransport(
  mode: ZeroCopyMode,
  payloadMB: number,
  rateHz: number,
  isFixedPod: boolean
): ZeroCopyAnalysisResult {
  const mb = Math.max(0.1, payloadMB);
  const hz = Math.max(1, rateHz);

  if (mode === 'inter-dds-copy') {
    const copies = 4; // App -> CDR -> Kernel Socket -> Recv Buf -> Deserialized Msg
    return {
      mode,
      effectiveCopies: copies,
      cpuCopyBandwidthMBps: mb * hz * copies,
      transferLatencyUs: Math.round(140 + mb * 850),
      crossProcessCapable: true,
      podFallbackTriggered: false,
      statusSummary: '标准 DDS 序列化 + 套接字 4 次拷贝',
    };
  }

  if (mode === 'intra-process-ptr') {
    return {
      mode,
      effectiveCopies: 0,
      cpuCopyBandwidthMBps: 0,
      transferLatencyUs: 6,
      crossProcessCapable: false,
      podFallbackTriggered: false,
      statusSummary: '同进程 unique_ptr 所有权直传（支持变长 vector，但限单进程）',
    };
  }

  // iceoryx-loaned-shm
  if (!isFixedPod) {
    // Unresolved ROS 2 limitation: standard borrow_loaned_message requires rosidl is_pod fixed-size struct!
    const copies = 4;
    return {
      mode,
      effectiveCopies: copies,
      cpuCopyBandwidthMBps: mb * hz * copies,
      transferLatencyUs: Math.round(140 + mb * 850),
      crossProcessCapable: true,
      podFallbackTriggered: true,
      statusSummary: '⚠ 变长 std::vector 不满足 is_pod，LoanedMessage 失效退回 4 次拷贝！',
    };
  }

  return {
    mode,
    effectiveCopies: 0,
    cpuCopyBandwidthMBps: 0,
    transferLatencyUs: 14,
    crossProcessCapable: true,
    podFallbackTriggered: false,
    statusSummary: '✓ 定长 POD 共享内存零拷贝（跨进程无锁直传）',
  };
}

// === 6. End-to-End Hard Real-Time Latency Histogram & p99.9 Tail Jitter ===
export interface RealTimeConfig {
  preemptRt: boolean;
  lockFreeMemoryPool: boolean;
  alignedDdsThreadPrio: boolean;
  isolateCallbackGroup: boolean;
}

export interface RealTimeJitterResult {
  buckets: number[]; // 20 buckets: 0..100us, 100..200us, ..., 1900..2000us
  p50Us: number;
  p99Us: number;
  p999Us: number;
  maxUs: number;
  deadline1000UsMissed: boolean;
  missCountPer1000: number;
}

export function simulateRealTimeJitter(config: RealTimeConfig): RealTimeJitterResult {
  const sampleCount = 1000;
  const samples: number[] = [];
  const buckets = new Array<number>(20).fill(0);

  let seed = 202608;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  for (let i = 0; i < sampleCount; i++) {
    const r1 = nextRand();
    const r2 = nextRand();
    // Base real-time deterministic execution time: 65..135 us
    let latUs = 70 + r1 * 55;

    // Missing Linux PREEMPT_RT: kernel non-preemptible sections & IRQ latency spikes
    if (!config.preemptRt) {
      latUs += 140 + r2 * 160;
      if (r1 > 0.94) latUs += 580 + r2 * 450;
    }

    // Missing static memory pool / mlockall: dynamic malloc & minor page faults in rosidl/DDS
    if (!config.lockFreeMemoryPool) {
      latUs += 90 + r2 * 95;
      if (r2 > 0.96) latUs += 420 + r1 * 340;
    }

    // DDS internal recv thread at default SCHED_OTHER -> cross-layer priority inversion
    if (!config.alignedDdsThreadPrio) {
      latUs += 85 + r1 * 110;
      if (r1 > 0.92 && r2 > 0.5) latUs += 360 + r2 * 260;
    }

    // Shared Executor thread with slow logging/diagnostics callbacks
    if (!config.isolateCallbackGroup) {
      latUs += 60 + r2 * 80;
      if (r1 < 0.06) latUs += 320 + r2 * 240;
    }

    const clamped = Math.min(1999, Math.max(40, Math.round(latUs)));
    samples.push(clamped);
    const bIdx = Math.min(19, Math.floor(clamped / 100));
    buckets[bIdx] += 1;
  }

  samples.sort((a, b) => a - b);
  const p50Us = samples[Math.floor(sampleCount * 0.5)];
  const p99Us = samples[Math.floor(sampleCount * 0.99)];
  const p999Us = samples[Math.floor(sampleCount * 0.999)];
  const maxUs = samples[sampleCount - 1];
  const missCountPer1000 = samples.filter((v) => v > 1000).length;

  return {
    buckets,
    p50Us,
    p99Us,
    p999Us,
    maxUs,
    deadline1000UsMissed: missCountPer1000 > 0,
    missCountPer1000,
  };
}
