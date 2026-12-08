import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  AlertTriangle,
  Code2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
  Zap,
} from 'lucide-react';
import { ROS2_QUIZ_QUESTIONS, ROS2_SLIDES } from './slidesData';
import {
  analyzeZeroCopyTransport,
  calculateDiscoveryTraffic,
  evaluateQosCompatibility,
  simulateRealTimeJitter,
  simulateRos2Executor,
  simulateRtpsWhc,
  type DiscoveryTopology,
  type ExecutorMode,
  type HistoryKind,
  type QosProfileSpec,
  type QosReliability,
  type RealTimeConfig,
  type ZeroCopyMode,
} from '../../engine/ros2DdsEngine';
import { LabStageEnvironment } from '../../three/LabStageEnvironment';
import {
  CallbackIntraProcessScene,
  ExecutorStarvationScene,
  PublishCallstackScene,
  Ros2OverviewScene,
  type Ros2LayerFocus,
} from './scenes/Ros2LayersAndExecutorScene';
import {
  DcpsDataspaceScene,
  QosRxoScene,
  RtpsDiscoveryMeshScene,
  WhcReliableScene,
} from './scenes/DdsCoreArchitectureScene';
import {
  RealTimeJitterScene,
  ZenohWirelessScene,
  ZeroCopyCorridorScene,
} from './scenes/Ros2RealTimeLimitsScene';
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
import { SourceCodeCard } from '../../components/SourceCodeCard';
import { CourseQuizPanel } from '../../components/CourseQuizPanel';

interface Ros2DdsCourseViewProps {
  currentIndex: number;
  resetCounter: number;
  onSelectSlide: (idx: number) => void;
  onSelectCourse: (courseId: string) => void;
}

const DEFAULT_WRITER_QOS: QosProfileSpec = {
  reliability: 'BEST_EFFORT',
  durability: 'VOLATILE',
  deadlineMs: 100,
  liveliness: 'AUTOMATIC',
};

const DEFAULT_READER_QOS: QosProfileSpec = {
  reliability: 'RELIABLE',
  durability: 'VOLATILE',
  deadlineMs: 100,
  liveliness: 'AUTOMATIC',
};

const DEFAULT_RT_CONFIG: RealTimeConfig = {
  preemptRt: false,
  lockFreeMemoryPool: false,
  alignedDdsThreadPrio: false,
  isolateCallbackGroup: false,
};

const LAYER_META: Record<
  Ros2LayerFocus,
  { abi: string; role: string }
> = {
  all: {
    abi: 'C++ / C / RTPS / Zenoh',
    role: '五层解耦：支持运行期热切 RMW',
  },
  rclcpp: {
    abi: 'C++17 Templates',
    role: 'Node / Executor / CallbackGroup / IntraProcess',
  },
  rcl: {
    abi: 'Pure C99 + rosidl',
    role: '多语言统一核心 + 类型擦除反射表',
  },
  rmw: {
    abi: 'C ABI (dlopen)',
    role: 'rmw_publish / rmw_wait 插件契约边界',
  },
  dds: {
    abi: 'RTPS UDP / SHM / Zenoh',
    role: 'SPDP/SEDP 发现 · WHC 重传 · 传输层',
  },
};

export function Ros2DdsCourseView({
  currentIndex,
  resetCounter,
  onSelectSlide,
  onSelectCourse,
}: Ros2DdsCourseViewProps) {
  const slide = ROS2_SLIDES[currentIndex];

  // Right-panel 2-tab switcher: Interactive Controls vs Upstream C/C++ Source X-Ray
  const [rightTab, setRightTab] = useState<'controls' | 'source'>('controls');

  // Slide 1: 5-Layer Overview
  const [layerFocus, setLayerFocus] = useState<Ros2LayerFocus>('all');

  // Slide 2: publish() Callstack & Lazy serdata
  const [lazySerdata, setLazySerdata] = useState(true);
  const [payloadKB, setPayloadKB] = useState(128);

  // Slide 3: Executor WaitSet Starvation vs EventsExecutor
  const [execMode, setExecMode] = useState<ExecutorMode>('waitset-polling');
  const [timerPeriodMs, setTimerPeriodMs] = useState(2);
  const [callbackWorkMs, setCallbackWorkMs] = useState(2);
  const [subPeriodMs, setSubPeriodMs] = useState(3);

  // Slide 4: CallbackGroup & IntraProcess Zero-Copy
  const [groupType, setGroupType] = useState<'mutually-exclusive' | 'reentrant'>(
    'mutually-exclusive'
  );
  const [intraProcessZeroCopy, setIntraProcessZeroCopy] = useState(true);

  // Slide 5: DCPS Global Data Space
  const [lateJoinerEnabled, setLateJoinerEnabled] = useState(true);
  const [writerAlive, setWriterAlive] = useState(true);

  // Slide 6: RTPS SPDP/SEDP O(N^2) Discovery Scaling
  const [discoveryNodes, setDiscoveryNodes] = useState(20);
  const [endpointsPerNode, setEndpointsPerNode] = useState(8);

  // Slide 7: WriterHistoryCache & HEARTBEAT/ACKNACK
  const [whcReliability, setWhcReliability] = useState<QosReliability>('RELIABLE');
  const [whcHistoryKind, setWhcHistoryKind] = useState<HistoryKind>('KEEP_LAST');
  const [whcDepth, setWhcDepth] = useState(4);
  const [dropSeq3, setDropSeq3] = useState(true);

  // Slide 8: QoS RxO Compatibility Matrix
  const [writerQos, setWriterQos] = useState<QosProfileSpec>(DEFAULT_WRITER_QOS);
  const [readerQos, setReaderQos] = useState<QosProfileSpec>(DEFAULT_READER_QOS);

  // Slide 9: End-to-End Real-Time Tail Jitter
  const [rtConfig, setRtConfig] = useState<RealTimeConfig>(DEFAULT_RT_CONFIG);

  // Slide 10: Variable-Length Non-POD Zero-Copy Limit
  const [zcMode, setZcMode] = useState<ZeroCopyMode>('iceoryx-loaned-shm');
  const [isFixedPod, setIsFixedPod] = useState(false);
  const [zcPayloadMB, setZcPayloadMB] = useState(4);
  const [zcRateHz, setZcRateHz] = useState(30);

  // Slide 11: Wi-Fi Discovery Storm vs rmw_zenoh
  const [wirelessTopology, setWirelessTopology] =
    useState<DiscoveryTopology>('dds-multicast');
  const [wirelessNodes, setWirelessNodes] = useState(24);

  // Reset all parameters & switch back to Controls tab on Reset (R)
  useEffect(() => {
    if (resetCounter === 0) return;
    setRightTab('controls');
    setLayerFocus('all');
    setLazySerdata(true);
    setPayloadKB(128);
    setExecMode('waitset-polling');
    setTimerPeriodMs(2);
    setCallbackWorkMs(2);
    setSubPeriodMs(3);
    setGroupType('mutually-exclusive');
    setIntraProcessZeroCopy(true);
    setLateJoinerEnabled(true);
    setWriterAlive(true);
    setDiscoveryNodes(20);
    setEndpointsPerNode(8);
    setWhcReliability('RELIABLE');
    setWhcHistoryKind('KEEP_LAST');
    setWhcDepth(4);
    setDropSeq3(true);
    setWriterQos(DEFAULT_WRITER_QOS);
    setReaderQos(DEFAULT_READER_QOS);
    setRtConfig(DEFAULT_RT_CONFIG);
    setZcMode('iceoryx-loaned-shm');
    setIsFixedPod(false);
    setZcPayloadMB(4);
    setZcRateHz(30);
    setWirelessTopology('dds-multicast');
    setWirelessNodes(24);
  }, [resetCounter]);

  // === Derived Deterministic Solvers ===
  const eagerCdrUs = Math.round(35 + payloadKB * 2.1);
  const lazyWrapUs = 12;

  const execSim = useMemo(
    () =>
      simulateRos2Executor(execMode, timerPeriodMs, callbackWorkMs, subPeriodMs, 24),
    [execMode, timerPeriodMs, callbackWorkMs, subPeriodMs]
  );

  const discScaling = useMemo(
    () => calculateDiscoveryTraffic('dds-multicast', discoveryNodes, endpointsPerNode, 2.0),
    [discoveryNodes, endpointsPerNode]
  );

  const whcRes = useMemo(
    () => simulateRtpsWhc(whcReliability, whcHistoryKind, whcDepth, dropSeq3),
    [whcReliability, whcHistoryKind, whcDepth, dropSeq3]
  );

  const qosMatch = useMemo(
    () => evaluateQosCompatibility(writerQos, readerQos),
    [writerQos, readerQos]
  );

  const rtJitter = useMemo(() => simulateRealTimeJitter(rtConfig), [rtConfig]);

  const zcRes = useMemo(
    () => analyzeZeroCopyTransport(zcMode, zcPayloadMB, zcRateHz, isFixedPod),
    [zcMode, zcPayloadMB, zcRateHz, isFixedPod]
  );

  const wirelessScaling = useMemo(
    () => calculateDiscoveryTraffic(wirelessTopology, wirelessNodes, 10, 2.0),
    [wirelessTopology, wirelessNodes]
  );

  // === Slide-specific 2-Line Compact KaTeX Formulas ===
  const liveFormulaLatex = useMemo(() => {
    switch (slide.id) {
      case 'ros2-overview': {
        const focusText =
          layerFocus === 'all'
            ? '\\text{Full 5-Layer Stack}'
            : `\\texttt{${layerFocus}}`;
        return String.raw`\begin{aligned}
\text{Stack} &: \texttt{rclcpp} \to \texttt{rcl} \to \texttt{rmw} \to \texttt{DDS / Zenoh} \\
\text{Focus} &= ${focusText}\;\;(\text{Zero Master SPOF})
\end{aligned}`;
      }
      case 'publish-callstack':
        return lazySerdata
          ? String.raw`\begin{aligned}
\text{Lazy serdata: } &T_{\text{pub}} \approx ${lazyWrapUs}\,\mu\text{s} \ll T_{\text{CDR}}(${payloadKB}\,\text{KB}) = ${eagerCdrUs}\,\mu\text{s} \\
\text{Path: } &\texttt{Publisher<T>} \to \texttt{void*} \to \texttt{ddsi\_serdata}
\end{aligned}`
          : String.raw`\begin{aligned}
\text{Eager CDR: } &T_{\text{pub}} = 35 + 2.1 \times ${payloadKB} = ${eagerCdrUs}\,\mu\text{s} \\
\text{Cost: } &\text{Immediate Byte Encode + Heap Copy}
\end{aligned}`;
      case 'executor-starvation':
        return execMode === 'waitset-polling'
          ? String.raw`\begin{aligned}
\text{WaitSet: } &T_{\text{timer}}=${timerPeriodMs}\,\text{ms},\; C_{\text{cb}}=${callbackWorkMs}\,\text{ms},\; \text{Rebuilds}=${execSim.waitsetRebuildCount} \\
\text{Sub Done} &= ${execSim.subExecutedCount}/${execSim.totalSubArrivals}\;\;(${execSim.subStarved ? '\\text{STARVED!}' : `\\bar{L}=${execSim.avgSubLatencyMs.toFixed(1)}\\,\\text{ms}`})
\end{aligned}`
          : String.raw`\begin{aligned}
\text{EventsQueue: } &\text{FIFO Fair Dispatch},\;\; 0\text{ WaitSet Scans} \\
\text{Sub Done} &= ${execSim.subExecutedCount}/${execSim.totalSubArrivals},\;\; \bar{L}_{\text{sub}} = ${execSim.avgSubLatencyMs.toFixed(1)}\,\text{ms}
\end{aligned}`;
      case 'callback-intraprocess':
        return String.raw`\begin{aligned}
\text{Group: } &\texttt{${groupType === 'mutually-exclusive' ? 'MutuallyExclusive' : 'Reentrant'}}\;\;(\text{Concurrency} = ${groupType === 'mutually-exclusive' ? '1' : 'N'}) \\
\text{Intra-Proc: } &\texttt{${intraProcessZeroCopy ? 'move(unique\\_ptr)' : 'const Msg\\&'}} \implies ${intraProcessZeroCopy ? '0\\text{ Copies}' : '1+\\text{ Heap Copies}'}
\end{aligned}`;
      case 'dcps-dataspace':
        return String.raw`\begin{aligned}
\text{DCPS} &= \langle \texttt{@key},\; \texttt{${writerAlive ? 'ALIVE' : 'NO\\_WRITERS'}},\; \text{History} \rangle \\
\text{Late-Joiner} &= \texttt{${lateJoinerEnabled ? 'TRANSIENT\\_LOCAL' : 'VOLATILE'}} \implies ${lateJoinerEnabled ? '\\text{Auto Sync}' : '\\text{Missed Past}'}
\end{aligned}`;
      case 'rtps-discovery':
        return String.raw`\begin{aligned}
P_{\text{RTPS}} &= N(N-1)(E+2) = ${discScaling.totalDiscoveryPackets}\;\;(O(N^{2} \cdot E)) \\
B_{\text{burst}} &= ${discScaling.burstBandwidthKbps.toFixed(0)}\,\text{kbps},\;\; \text{Wi-Fi} = ${discScaling.wifiSaturationPct.toFixed(0)}\%
\end{aligned}`;
      case 'whc-reliable': {
        const outcome = !dropSeq3
          ? '\\text{6/6 In-Order}'
          : whcReliability === 'BEST_EFFORT'
          ? '\\text{Skip \\#3 (0 HOL)}'
          : whcRes.retransmitTriggered
          ? '\\text{ACKNACK} \\to \\text{RETX \\#3}'
          : '\\text{Evicted} \\to \\text{GAP \\#3!}';
        return String.raw`\begin{aligned}
\text{WHC} &= \texttt{${whcReliability.replace('_', '\\_')}}\;+\;\texttt{${whcHistoryKind.replace('_', '\\_')}}(k=${whcDepth}) \\
\text{Result} &= ${outcome}\;\;(\text{Delivered } ${whcRes.finalDeliveredSamples})
\end{aligned}`;
      }
      case 'qos-rxo':
        return String.raw`\begin{aligned}
\text{RxO Rule: } &\text{Offered (Writer)} \succeq \text{Requested (Reader)} \\
\text{Status: } &${
          qosMatch.compatible
            ? '\\text{MATCHED (Data Channel Open)}'
            : `\\text{INCOMPATIBLE (${qosMatch.reasons.length} ${qosMatch.reasons.length === 1 ? 'Conflict' : 'Conflicts'})}`
        }
\end{aligned}`;
      case 'realtime-jitter':
        return String.raw`\begin{aligned}
p_{50} &= ${rtJitter.p50Us}\,\mu\text{s},\;\; p_{99} = ${rtJitter.p99Us}\,\mu\text{s},\;\; p_{99.9} = ${rtJitter.p999Us}\,\mu\text{s} \\
\text{Miss}(&>1000\,\mu\text{s}) = ${rtJitter.missCountPer1000}/1000\;\;(${rtJitter.deadline1000UsMissed ? '\\text{VIOLATION!}' : '\\text{1kHz SAFE}'})
\end{aligned}`;
      case 'zerocopy-pod-limit':
        return String.raw`\begin{aligned}
B_{\text{copy}} &= ${zcPayloadMB}\,\text{MB} \times ${zcRateHz}\,\text{Hz} \times ${zcRes.effectiveCopies} = ${zcRes.cpuCopyBandwidthMBps.toFixed(0)}\,\text{MB/s} \\
\texttt{is\_pod} &= \texttt{${isFixedPod ? 'true' : 'false'}},\;\; T_{\text{tx}} = ${zcRes.transferLatencyUs}\,\mu\text{s}
\end{aligned}`;
      case 'discovery-storm-zenoh': {
        const topoTex =
          wirelessTopology === 'dds-multicast'
            ? 'O(N^{2})\\text{ Multicast}'
            : wirelessTopology === 'discovery-server'
            ? 'O(N)\\text{ Server}'
            : 'O(N)\\text{ Zenoh Unicast}';
        return String.raw`\begin{aligned}
\text{Mode: } &${topoTex},\;\; P = ${wirelessScaling.totalDiscoveryPackets} \\
B_{\text{disc}} &= ${wirelessScaling.burstBandwidthKbps.toFixed(0)}\,\text{kbps}\;\;(\text{Wi-Fi } ${wirelessScaling.wifiSaturationPct.toFixed(1)}\%)
\end{aligned}`;
      }
      default:
        return String.raw`\text{ROS 2 (rclcpp / rcl / rmw)} + \text{OMG DDS / RTPS} + \text{Real-Time / Zenoh}`;
    }
  }, [
    slide.id,
    layerFocus,
    lazySerdata,
    payloadKB,
    eagerCdrUs,
    execMode,
    timerPeriodMs,
    callbackWorkMs,
    execSim,
    groupType,
    intraProcessZeroCopy,
    writerAlive,
    lateJoinerEnabled,
    discScaling,
    dropSeq3,
    whcReliability,
    whcHistoryKind,
    whcDepth,
    whcRes,
    qosMatch,
    rtJitter,
    zcPayloadMB,
    zcRateHz,
    zcRes,
    isFixedPod,
    wirelessTopology,
    wirelessScaling,
  ]);

  // === Slide-specific Bottom Instrument (Oscilloscope or LogicAnalyzerCanvas) ===
  const renderInstrument = () => {
    if (slide.id === 'publish-callstack') {
      const yMax = Math.max(400, Math.ceil((eagerCdrUs * 1.25) / 100) * 100);
      return (
        <OscilloscopeCanvas
          mode="waveform"
          title={`PUBLISH() CALLER THREAD BLOCKING · PAYLOAD=${payloadKB}KB · ${
            lazySerdata
              ? `LAZY SERDATA = ${lazyWrapUs}μs`
              : `EAGER CDR = ${eagerCdrUs}μs`
          }`}
          yMin={0}
          yMax={yMax}
          yUnit="μs"
          xLabel="Periodic Publish Cycles (100Hz) →"
          channels={[
            {
              label: `CH1 Eager CDR Encode (${eagerCdrUs}μs)`,
              color: '#f59e0b',
              dashed: lazySerdata,
              sample: (x, t) => {
                const phase = (((x * 5 - t * 0.7) % 1) + 1) % 1;
                return phase < 0.22 ? eagerCdrUs : 8;
              },
            },
            {
              label: `CH2 CycloneDDS Lazy serdata Wrap (${lazyWrapUs}μs)`,
              color: '#10b981',
              dashed: !lazySerdata,
              sample: (x, t) => {
                const phase = (((x * 5 - t * 0.7) % 1) + 1) % 1;
                return phase < 0.06 ? lazyWrapUs * 2.5 : 4;
              },
            },
          ]}
        />
      );
    }

    if (slide.id === 'executor-starvation') {
      const cells: GanttCell[] = execSim.slots.map((s) => ({
        t: s.tMs,
        runningId: s.running === 'IDLE' ? null : s.running,
        blockedId: s.subBacklog > 0 && s.running !== 'SUB' ? 'SUB' : null,
        missIds: execSim.subStarved && s.tMs === 23 ? ['SUB'] : [],
      }));
      return (
        <LogicAnalyzerCanvas
          mode="gantt"
          title={`ROS 2 EXECUTOR GANTT · ${
            execMode === 'waitset-polling'
              ? `WAITSET POLLING (${execSim.subStarved ? '⚠ SUB 100% STARVED!' : `SUB=${execSim.subExecutedCount}/${execSim.totalSubArrivals}`})`
              : `EVENTS EXECUTOR FIFO (SUB=${execSim.subExecutedCount}/${execSim.totalSubArrivals} ✓)`
          }`}
          totalTicks={24}
          unitLabel="ms"
          lanes={[
            { id: 'TIMER', label: `Timer (${timerPeriodMs}ms)`, color: '#22d3ee' },
            { id: 'SUB', label: `Sub (${subPeriodMs}ms)`, color: '#10b981' },
          ]}
          cells={cells}
          deadlineMarkers={
            execSim.subStarved
              ? [{ tick: 23, label: '0 Sub Run!', color: '#fb7185' }]
              : [{ tick: 24, label: '24ms Window', color: 'rgba(148,163,184,0.5)' }]
          }
        />
      );
    }

    if (slide.id === 'rtps-discovery') {
      const curve = discScaling.curveByNodes;
      const maxKbps = Math.max(
        2500,
        ...curve.map((c) => c.multicastKbps)
      );
      return (
        <OscilloscopeCanvas
          mode="waveform"
          title={`DISCOVERY TRAFFIC SCALING (E=${endpointsPerNode}) · N=${discoveryNodes} -> ${discScaling.burstBandwidthKbps.toFixed(0)} KBPS`}
          yMin={0}
          yMax={Math.ceil(maxKbps / 1000) * 1000}
          yUnit="k"
          xLabel="DomainParticipants N = 2 → 36"
          animate={false}
          cursorXNorm={(discoveryNodes - 2) / 34}
          referenceLines={[
            { yValue: 2000, color: '#fb7185', label: 'Wi-Fi 组播 2Mbps 基础速率上限' },
          ]}
          channels={[
            {
              label: 'CH1 DDS Multicast O(N²)',
              color: '#fb7185',
              sample: (x) => {
                const idx = Math.min(curve.length - 1, Math.round(x * (curve.length - 1)));
                return curve[idx].multicastKbps;
              },
            },
            {
              label: 'CH2 Discovery Server O(N)',
              color: '#f59e0b',
              dashed: true,
              sample: (x) => {
                const idx = Math.min(curve.length - 1, Math.round(x * (curve.length - 1)));
                return curve[idx].serverKbps;
              },
            },
            {
              label: 'CH3 rmw_zenoh Unicast O(N)',
              color: '#10b981',
              sample: (x) => {
                const idx = Math.min(curve.length - 1, Math.round(x * (curve.length - 1)));
                return curve[idx].zenohKbps;
              },
            },
          ]}
        />
      );
    }

    if (slide.id === 'whc-reliable') {
      const cells: GanttCell[] = whcRes.steps.map((st) => ({
        t: st.step,
        runningId:
          st.packetType === 'DATA' || st.packetType === 'HEARTBEAT'
            ? 'WRITER'
            : st.packetType === 'ACKNACK'
            ? 'READER'
            : 'WIRE',
        blockedId: st.headOfLineBlocked ? 'READER' : null,
        boostedId: st.packetType === 'RETRANSMIT' ? 'WIRE' : null,
        missIds: st.packetType === 'DROPPED' ? ['WIRE'] : [],
      }));
      return (
        <LogicAnalyzerCanvas
          mode="gantt"
          title={`RTPS WIRE TRACE · ${whcReliability} + ${whcHistoryKind}(k=${whcDepth}) · DELIVERED=${whcRes.finalDeliveredSamples}`}
          totalTicks={6}
          unitLabel="t"
          lanes={[
            { id: 'WRITER', label: 'Writer DATA/HB', color: '#22d3ee' },
            { id: 'WIRE', label: '丢包 / RETX', color: '#fb7185' },
            { id: 'READER', label: 'Reader ACK', color: '#f59e0b' },
          ]}
          cells={cells}
          deadlineMarkers={
            whcRes.retransmitTriggered
              ? [{ tick: 5, label: 'RETX #3 ✓', color: '#10b981' }]
              : dropSeq3 && whcReliability === 'RELIABLE'
              ? [{ tick: 5, label: 'GAP #3!', color: '#fb7185' }]
              : []
          }
        />
      );
    }

    if (slide.id === 'realtime-jitter') {
      return (
        <LogicAnalyzerCanvas
          mode="bar-histogram"
          title={`1kHz CONTROL LOOP LATENCY HISTOGRAM · p99.9=${rtJitter.p999Us}μs · MISSES=${rtJitter.missCountPer1000}/1000`}
          buckets={rtJitter.buckets}
          capacityLine={0}
          capacityLabel=""
          dangerFromBucketIndex={10}
          verticalThreshold={{
            bucketIndex: 10,
            label: '1000μs 1kHz 截止期红线',
            color: '#fb7185',
          }}
          xTickFormatter={(idx) => `${idx * 100}`}
          xLabel="端到端延迟分桶 (μs)"
        />
      );
    }

    if (slide.id === 'zerocopy-pod-limit') {
      const maxBw = Math.max(400, 12 * zcRateHz * 4 * 1.1);
      return (
        <OscilloscopeCanvas
          mode="waveform"
          title={`CPU MEMORY COPY BANDWIDTH · ${zcPayloadMB}MB @ ${zcRateHz}Hz -> ${zcRes.cpuCopyBandwidthMBps.toFixed(0)} MB/S (${zcRes.effectiveCopies} COPIES)`}
          yMin={0}
          yMax={Math.ceil(maxBw / 200) * 200}
          yUnit=""
          xLabel="单帧点云/图像大小 S = 1 → 12 MB"
          animate={false}
          cursorXNorm={(zcPayloadMB - 1) / 11}
          channels={[
            {
              label: 'CH1 传统 DDS 4 次拷贝基线 (MB/s)',
              color: '#f59e0b',
              dashed: true,
              sample: (x) => (1 + x * 11) * zcRateHz * 4,
            },
            {
              label:
                zcRes.effectiveCopies === 0
                  ? 'CH2 当前模式：零拷贝 (0 MB/s ✓)'
                  : zcRes.podFallbackTriggered
                  ? 'CH2 退化告警：非 POD 退回 4 次拷贝!'
                  : 'CH2 当前模式：4 次拷贝 (MB/s)',
              color: zcRes.effectiveCopies === 0 ? '#10b981' : '#fb7185',
              sample: (x) => (1 + x * 11) * zcRateHz * zcRes.effectiveCopies,
            },
          ]}
        />
      );
    }

    if (slide.id === 'discovery-storm-zenoh') {
      const buckets = wirelessScaling.curveByNodes.map((pt) =>
        Math.round(
          wirelessTopology === 'dds-multicast'
            ? pt.multicastKbps
            : wirelessTopology === 'discovery-server'
            ? pt.serverKbps
            : pt.zenohKbps
        )
      );
      const isMulticast = wirelessTopology === 'dds-multicast';
      return (
        <LogicAnalyzerCanvas
          mode="bar-histogram"
          title={`WI-FI DISCOVERY BURST (KBPS) · ${wirelessScaling.complexityLabel} · N=${wirelessNodes} (${wirelessScaling.wifiSaturationPct.toFixed(1)}%)`}
          buckets={buckets}
          capacityLine={isMulticast ? 2000 : 12000}
          capacityLabel={
            isMulticast ? 'Wi-Fi 组播 2Mbps 基础限速线' : 'Wi-Fi 单播 12Mbps 充裕容量线'
          }
          xTickFormatter={(idx) => `${2 + idx * 2}`}
          xLabel="集群节点数 N (2 → 36)"
        />
      );
    }

    return null;
  };

  // === Slide-specific Right Panel Interactive Controls ===
  const renderControls = () => {
    switch (slide.id) {
      case 'ros2-overview': {
        const meta = LAYER_META[layerFocus];
        return (
          <div className="space-y-2.5">
            <LabSegmented<Ros2LayerFocus>
              label="点击高亮 ROS 2 协议栈层级"
              value={layerFocus}
              onChange={setLayerFocus}
              options={[
                { value: 'all', label: '全栈' },
                { value: 'rclcpp', label: 'rclcpp' },
                { value: 'rcl', label: 'rcl' },
                { value: 'rmw', label: 'rmw' },
                { value: 'dds', label: 'DDS' },
              ]}
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile label="语言 / ABI 边界" value={meta.abi} />
              <LabMetricTile label="核心源码职责" value={meta.role} status="good" />
            </div>
          </div>
        );
      }

      case 'publish-callstack':
        return (
          <div className="space-y-2.5">
            <LabSegmented<'lazy' | 'eager'>
              label="RMW 序列化时机策略"
              value={lazySerdata ? 'lazy' : 'eager'}
              onChange={(v) => setLazySerdata(v === 'lazy')}
              options={[
                { value: 'lazy', label: 'CycloneDDS 惰性 serdata' },
                { value: 'eager', label: '立即 OMG CDR 序列化' },
              ]}
            />
            <LabSlider
              label="单帧 ROS 消息负载大小"
              valueDisplay={`${payloadKB} KB`}
              min={16}
              max={512}
              step={16}
              value={payloadKB}
              onChange={setPayloadKB}
              accent="cyan"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="publish() 调用线程耗时"
                value={`${lazySerdata ? lazyWrapUs : eagerCdrUs} μs`}
                sub={lazySerdata ? '仅封装反射指针' : '同步拷贝编码'}
                status={lazySerdata ? 'good' : 'warn'}
              />
              <LabMetricTile
                label="同机读端免反序列化"
                value={lazySerdata ? '支持 ✓' : '仍需解码'}
                status={lazySerdata ? 'good' : 'normal'}
              />
            </div>
          </div>
        );

      case 'executor-starvation':
        return (
          <div className="space-y-2.5">
            <LabSegmented<ExecutorMode>
              label="ROS 2 Executor 调度内核"
              value={execMode}
              onChange={setExecMode}
              options={[
                { value: 'waitset-polling', label: '经典 WaitSet 轮询' },
                { value: 'events-queue', label: 'EventsExecutor (FIFO)' },
              ]}
            />
            <LabSlider
              label="高频控制 Timer 周期"
              valueDisplay={`${timerPeriodMs} ms`}
              min={1}
              max={6}
              step={1}
              value={timerPeriodMs}
              onChange={setTimerPeriodMs}
              accent="cyan"
            />
            <LabSlider
              label="单次回调执行耗时 C_cb"
              valueDisplay={`${callbackWorkMs} ms`}
              min={1}
              max={3}
              step={1}
              value={callbackWorkMs}
              onChange={setCallbackWorkMs}
              accent="amber"
            />
            <LabSlider
              label="传感器 Subscription 到达周期"
              valueDisplay={`${subPeriodMs} ms`}
              min={2}
              max={6}
              step={1}
              value={subPeriodMs}
              onChange={setSubPeriodMs}
              accent="emerald"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="24ms 窗口订阅完成数"
                value={`${execSim.subExecutedCount} / ${execSim.totalSubArrivals}`}
                sub={execSim.subStarved ? '⚠ 100% 彻底饿死!' : `WaitSet 重建 ${execSim.waitsetRebuildCount} 次`}
                status={execSim.subStarved ? 'danger' : 'good'}
              />
              <LabMetricTile
                label="订阅回调平均排队延迟"
                value={execSim.subStarved ? '∞ (饥饿)' : `${execSim.avgSubLatencyMs.toFixed(1)} ms`}
                sub={`峰值积压 ${execSim.maxSubBacklog} 帧`}
                status={execSim.subStarved ? 'danger' : 'normal'}
              />
            </div>
          </div>
        );

      case 'callback-intraprocess':
        return (
          <div className="space-y-2.5">
            <LabSegmented<'mutually-exclusive' | 'reentrant'>
              label="CallbackGroup 并发控制类型"
              value={groupType}
              onChange={setGroupType}
              options={[
                { value: 'mutually-exclusive', label: 'MutuallyExclusive (互斥)' },
                { value: 'reentrant', label: 'Reentrant (可重入)' },
              ]}
            />
            <LabSegmented<'unique-ptr' | 'const-ref'>
              label="同进程 publish() 传参签名"
              value={intraProcessZeroCopy ? 'unique-ptr' : 'const-ref'}
              onChange={(v) => setIntraProcessZeroCopy(v === 'unique-ptr')}
              options={[
                { value: 'unique-ptr', label: 'std::move(unique_ptr)' },
                { value: 'const-ref', label: 'const Msg & (常引用)' },
              ]}
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="同组同步调 Service"
                value={groupType === 'mutually-exclusive' ? '⚠ 100% 自死锁' : '✓ 允许重入'}
                sub={groupType === 'mutually-exclusive' ? 'can_be_taken_from=false' : '需加 mutex 护数据'}
                status={groupType === 'mutually-exclusive' ? 'warn' : 'good'}
              />
              <LabMetricTile
                label="进程内零拷贝生效"
                value={intraProcessZeroCopy ? '0 次拷贝 ✓' : '✕ 触发堆拷贝'}
                sub={intraProcessZeroCopy ? '直接移交指针所有权' : '常引用被迫拷贝'}
                status={intraProcessZeroCopy ? 'good' : 'danger'}
              />
            </div>
          </div>
        );

      case 'dcps-dataspace':
        return (
          <div className="space-y-2.5">
            <LabSegmented<'transient' | 'volatile'>
              label="Topic 持久化契约（Durability）"
              value={lateJoinerEnabled ? 'transient' : 'volatile'}
              onChange={(v) => setLateJoinerEnabled(v === 'transient')}
              options={[
                { value: 'transient', label: 'TRANSIENT_LOCAL (留存快照)' },
                { value: 'volatile', label: 'VOLATILE (发完即忘)' },
              ]}
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="Instance 状态 (robot_1)"
                value={writerAlive ? 'ALIVE ✓' : 'NO_WRITERS'}
                sub={writerAlive ? '正常活跃更新' : '内核自动通告失联'}
                status={writerAlive ? 'good' : 'warn'}
              />
              <LabMetricTile
                label="晚加入节点历史同步"
                value={lateJoinerEnabled ? '自动拉取最新快照' : '错过历史状态'}
                status={lateJoinerEnabled ? 'good' : 'normal'}
              />
            </div>
            <FaultButton
              active={!writerAlive}
              onClick={() => setWriterAlive((v) => !v)}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              {writerAlive
                ? '注入故障：终止 DataWriter 触发 NO_WRITERS 生命周期通知'
                : '恢复 DataWriter 上线（恢复 Instance ALIVE 状态）'}
            </FaultButton>
          </div>
        );

      case 'rtps-discovery':
        return (
          <div className="space-y-2.5">
            <LabSlider
              label="同一域内节点数量 N (DomainParticipants)"
              valueDisplay={`${discoveryNodes} 个`}
              min={4}
              max={36}
              step={2}
              value={discoveryNodes}
              onChange={setDiscoveryNodes}
              accent="rose"
            />
            <LabSlider
              label="每个节点的 Pub/Sub 端点数 E"
              valueDisplay={`${endpointsPerNode} 个`}
              min={2}
              max={16}
              step={2}
              value={endpointsPerNode}
              onChange={setEndpointsPerNode}
              accent="cyan"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="SPDP/SEDP 握手总包数"
                value={`${discScaling.totalDiscoveryPackets} pkts`}
                sub="全连接 O(N²·E)"
                status={discScaling.congested ? 'danger' : 'normal'}
              />
              <LabMetricTile
                label="Wi-Fi 2Mbps 空口饱和度"
                value={`${discScaling.wifiSaturationPct.toFixed(0)} %`}
                sub={discScaling.congested ? '⚠ 组播洪泛塞爆 AP!' : '局域网可承受'}
                status={discScaling.congested ? 'danger' : 'good'}
              />
            </div>
          </div>
        );

      case 'whc-reliable':
        return (
          <div className="space-y-2.5">
            <LabSegmented<QosReliability>
              label="RTPS 可靠性语义（Reliability）"
              value={whcReliability}
              onChange={setWhcReliability}
              options={[
                { value: 'RELIABLE', label: 'RELIABLE (ACKNACK 重传)' },
                { value: 'BEST_EFFORT', label: 'BEST_EFFORT (零队头阻塞)' },
              ]}
            />
            <LabSegmented<HistoryKind>
              label="WHC 历史缓存淘汰策略（History）"
              value={whcHistoryKind}
              onChange={setWhcHistoryKind}
              options={[
                { value: 'KEEP_LAST', label: 'KEEP_LAST (滑窗淘汰)' },
                { value: 'KEEP_ALL', label: 'KEEP_ALL (满载反压阻塞)' },
              ]}
            />
            <LabSlider
              label="WriterHistoryCache 深度 depth (k)"
              valueDisplay={`${whcDepth} 帧`}
              min={1}
              max={6}
              step={1}
              value={whcDepth}
              onChange={setWhcDepth}
              accent="amber"
            />
            <FaultButton active={dropSeq3} onClick={() => setDropSeq3((v) => !v)}>
              <Zap className="w-3.5 h-3.5" />
              {dropSeq3
                ? '丢包已注入：Seq #3 在无线链路丢失（点击恢复）'
                : '点击注入链路丢包：丢弃 Seq #3 观察重传/淘汰'}
            </FaultButton>
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="ReaderProxy 最终交付"
                value={`${whcRes.finalDeliveredSamples} 帧`}
                status={
                  whcRes.retransmitTriggered || !dropSeq3 ? 'good' : 'warn'
                }
              />
              <LabMetricTile
                label="WHC 行为诊断"
                value={
                  whcRes.writerBlockedByBackpressure
                    ? '⚠ 写端反压卡死'
                    : whcRes.retransmitTriggered
                    ? '✓ ACKNACK 精准重传'
                    : dropSeq3 && whcReliability === 'RELIABLE'
                    ? '✕ 过早淘汰发 GAP'
                    : '直接跳过旧帧'
                }
                status={
                  whcRes.writerBlockedByBackpressure ||
                  (dropSeq3 && whcReliability === 'RELIABLE' && !whcRes.retransmitTriggered)
                    ? 'danger'
                    : 'good'
                }
              />
            </div>
          </div>
        );

      case 'qos-rxo':
        return (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              {/* Writer (Offered) Column */}
              <div className="p-2 rounded-lg bg-slate-950/70 border border-cyan-500/30 space-y-1.5">
                <div className="text-[10px] font-mono text-cyan-300 font-semibold">
                  Writer (Offered 承诺)
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setWriterQos((q) => ({
                      ...q,
                      reliability:
                        q.reliability === 'RELIABLE' ? 'BEST_EFFORT' : 'RELIABLE',
                    }))
                  }
                  className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-[11px] font-mono text-slate-200 text-left cursor-pointer"
                >
                  Rel: {writerQos.reliability}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setWriterQos((q) => ({
                      ...q,
                      durability:
                        q.durability === 'TRANSIENT_LOCAL'
                          ? 'VOLATILE'
                          : 'TRANSIENT_LOCAL',
                    }))
                  }
                  className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-[11px] font-mono text-slate-200 text-left cursor-pointer"
                >
                  Dur: {writerQos.durability === 'TRANSIENT_LOCAL' ? 'TRANSIENT' : 'VOLATILE'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setWriterQos((q) => ({
                      ...q,
                      deadlineMs:
                        q.deadlineMs === 50 ? 100 : q.deadlineMs === 100 ? 200 : 50,
                    }))
                  }
                  className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 hover:border-cyan-400 text-[11px] font-mono text-slate-200 text-left cursor-pointer"
                >
                  Deadline: {writerQos.deadlineMs}ms
                </button>
              </div>

              {/* Reader (Requested) Column */}
              <div className="p-2 rounded-lg bg-slate-950/70 border border-emerald-500/30 space-y-1.5">
                <div className="text-[10px] font-mono text-emerald-300 font-semibold">
                  Reader (Requested 要求)
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setReaderQos((q) => ({
                      ...q,
                      reliability:
                        q.reliability === 'RELIABLE' ? 'BEST_EFFORT' : 'RELIABLE',
                    }))
                  }
                  className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 hover:border-emerald-400 text-[11px] font-mono text-slate-200 text-left cursor-pointer"
                >
                  Rel: {readerQos.reliability}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setReaderQos((q) => ({
                      ...q,
                      durability:
                        q.durability === 'TRANSIENT_LOCAL'
                          ? 'VOLATILE'
                          : 'TRANSIENT_LOCAL',
                    }))
                  }
                  className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 hover:border-emerald-400 text-[11px] font-mono text-slate-200 text-left cursor-pointer"
                >
                  Dur: {readerQos.durability === 'TRANSIENT_LOCAL' ? 'TRANSIENT' : 'VOLATILE'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setReaderQos((q) => ({
                      ...q,
                      deadlineMs:
                        q.deadlineMs === 50 ? 100 : q.deadlineMs === 100 ? 200 : 50,
                    }))
                  }
                  className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 hover:border-emerald-400 text-[11px] font-mono text-slate-200 text-left cursor-pointer"
                >
                  Deadline: {readerQos.deadlineMs}ms
                </button>
              </div>
            </div>

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setWriterQos(DEFAULT_WRITER_QOS);
                  setReaderQos(DEFAULT_READER_QOS);
                }}
                className="flex-1 px-2 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-[11px] text-rose-200 hover:bg-rose-500/25 cursor-pointer"
              >
                复现 /scan 典型错配
              </button>
              <button
                type="button"
                onClick={() => {
                  setWriterQos({
                    reliability: 'RELIABLE',
                    durability: 'TRANSIENT_LOCAL',
                    deadlineMs: 50,
                    liveliness: 'AUTOMATIC',
                  });
                  setReaderQos({
                    reliability: 'RELIABLE',
                    durability: 'TRANSIENT_LOCAL',
                    deadlineMs: 100,
                    liveliness: 'AUTOMATIC',
                  });
                }}
                className="flex-1 px-2 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-[11px] text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
              >
                一键修复兼容 (/map)
              </button>
            </div>

            {qosMatch.compatible ? (
              <div className="px-2.5 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-[11px] text-emerald-200 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>
                  SEDP RxO 校验通过！
                  {qosMatch.lateJoinerGetsHistory
                    ? ' 晚加入读端将自动收到历史缓存。'
                    : ' 已建立数据通道。'}
                </span>
              </div>
            ) : (
              <div className="px-2.5 py-2 rounded-lg bg-rose-500/15 border border-rose-500/45 text-[11px] text-rose-200 space-y-1">
                {qosMatch.reasons.map((r, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'realtime-jitter': {
        const toggles: Array<{
          key: keyof RealTimeConfig;
          label: string;
          sub: string;
        }> = [
          { key: 'preemptRt', label: 'Linux PREEMPT_RT', sub: '消除内核不可抢占区' },
          { key: 'lockFreeMemoryPool', label: '静态池 + mlockall', sub: '禁运行期 malloc/缺页' },
          { key: 'alignedDdsThreadPrio', label: 'DDS 线程 SCHED_FIFO', sub: '防跨层优先级反转' },
          { key: 'isolateCallbackGroup', label: '隔离慢日志回调组', sub: '实环独立专用核' },
        ];
        return (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-1.5">
              {toggles.map((item) => {
                const enabled = rtConfig[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setRtConfig((prev) => ({
                        ...prev,
                        [item.key]: !prev[item.key],
                      }))
                    }
                    className={`px-2.5 py-2 rounded-lg border text-left transition cursor-pointer ${
                      enabled
                        ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-100'
                        : 'bg-rose-500/15 border-rose-500/40 text-rose-200 hover:border-rose-400'
                    }`}
                  >
                    <div className="text-[11px] font-semibold flex items-center justify-between gap-1">
                      <span>{item.label}</span>
                      <span className="font-mono text-[10px]">
                        {enabled ? 'ON ✓' : 'OFF'}
                      </span>
                    </div>
                    <div className="text-[10px] opacity-80 mt-0.5">{item.sub}</div>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="长尾延迟 p99.9 / Max"
                value={`${rtJitter.p999Us} / ${rtJitter.maxUs} μs`}
                sub={`中位数 p50 = ${rtJitter.p50Us} μs`}
                status={rtJitter.deadline1000UsMissed ? 'danger' : 'good'}
              />
              <LabMetricTile
                label="1kHz 截止期 (1ms 红线)"
                value={
                  rtJitter.deadline1000UsMissed
                    ? `${rtJitter.missCountPer1000} 次超时!`
                    : '0 次超时 ✓'
                }
                sub={
                  rtJitter.deadline1000UsMissed
                    ? '需打通全部 4 层硬实时'
                    : '满足硬实时抖动界限'
                }
                status={rtJitter.deadline1000UsMissed ? 'danger' : 'good'}
              />
            </div>
          </div>
        );
      }

      case 'zerocopy-pod-limit':
        return (
          <div className="space-y-2.5">
            <LabSegmented<ZeroCopyMode>
              label="零拷贝传输架构选择"
              value={zcMode}
              onChange={setZcMode}
              options={[
                { value: 'inter-dds-copy', label: '标准 DDS' },
                { value: 'intra-process-ptr', label: '同进程 Ptr' },
                { value: 'iceoryx-loaned-shm', label: 'Iceoryx SHM' },
              ]}
            />
            <LabSegmented<'non-pod' | 'pod'>
              label="消息内存布局类型（is_pod 检查）"
              value={isFixedPod ? 'pod' : 'non-pod'}
              onChange={(v) => setIsFixedPod(v === 'pod')}
              options={[
                { value: 'non-pod', label: '变长 PointCloud2 (vector)' },
                { value: 'pod', label: '定长 POD 结构体' },
              ]}
            />
            <LabSlider
              label="单帧点云 / 图像体积 S"
              valueDisplay={`${zcPayloadMB} MB`}
              min={1}
              max={12}
              step={1}
              value={zcPayloadMB}
              onChange={setZcPayloadMB}
              accent="cyan"
            />
            <LabSlider
              label="发布频率 f"
              valueDisplay={`${zcRateHz} Hz`}
              min={10}
              max={60}
              step={5}
              value={zcRateHz}
              onChange={setZcRateHz}
              accent="amber"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="CPU 内存拷贝带宽"
                value={`${zcRes.cpuCopyBandwidthMBps.toFixed(0)} MB/s`}
                sub={`实际拷贝 ${zcRes.effectiveCopies} 次`}
                status={zcRes.effectiveCopies === 0 ? 'good' : 'danger'}
              />
              <LabMetricTile
                label="单帧端到端传输延迟"
                value={`${zcRes.transferLatencyUs} μs`}
                sub={zcRes.crossProcessCapable ? '支持跨进程隔离' : '仅限单进程组合节点'}
                status={zcRes.podFallbackTriggered ? 'danger' : zcRes.effectiveCopies === 0 ? 'good' : 'warn'}
              />
            </div>
            <div
              className={`text-[11px] font-mono leading-snug px-2.5 py-1.5 rounded-lg border ${
                zcRes.podFallbackTriggered
                  ? 'bg-rose-500/15 border-rose-500/45 text-rose-200'
                  : zcRes.effectiveCopies === 0
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              {zcRes.statusSummary}
            </div>
          </div>
        );

      case 'discovery-storm-zenoh':
        return (
          <div className="space-y-2.5">
            <LabSegmented<DiscoveryTopology>
              label="多机无线发现与路由拓扑"
              value={wirelessTopology}
              onChange={setWirelessTopology}
              options={[
                { value: 'dds-multicast', label: 'DDS 组播' },
                { value: 'discovery-server', label: 'Discovery Server' },
                { value: 'rmw-zenoh', label: 'rmw_zenoh' },
              ]}
            />
            <LabSlider
              label="同一 Wi-Fi 下的集群节点数 N"
              valueDisplay={`${wirelessNodes} 个`}
              min={4}
              max={36}
              step={2}
              value={wirelessNodes}
              onChange={setWirelessNodes}
              accent="emerald"
            />
            <div className="grid grid-cols-2 gap-2">
              <LabMetricTile
                label="启动发现总报文数"
                value={`${wirelessScaling.totalDiscoveryPackets} pkts`}
                sub={wirelessScaling.complexityLabel}
                status={wirelessScaling.congested ? 'danger' : 'good'}
              />
              <LabMetricTile
                label="Wi-Fi 空口信道占用"
                value={`${wirelessScaling.wifiSaturationPct.toFixed(1)} %`}
                sub={
                  wirelessTopology === 'rmw-zenoh'
                    ? '单播 KeyExpr 降幅 >95% ✓'
                    : wirelessScaling.congested
                    ? '⚠ 2Mbps 组播瘫痪!'
                    : '发现链路稳定'
                }
                status={wirelessScaling.congested ? 'danger' : 'good'}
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
      case 'ros2-overview':
        return (
          <Ros2OverviewScene
            focus={layerFocus}
            onSelectFocus={setLayerFocus}
          />
        );
      case 'ros2-capstone':
        return <Ros2OverviewScene focus="all" compact />;
      case 'publish-callstack':
        return <PublishCallstackScene lazySerdata={lazySerdata} />;
      case 'executor-starvation':
        return <ExecutorStarvationScene sim={execSim} />;
      case 'callback-intraprocess':
        return (
          <CallbackIntraProcessScene
            groupType={groupType}
            intraProcessZeroCopy={intraProcessZeroCopy}
          />
        );
      case 'dcps-dataspace':
        return (
          <DcpsDataspaceScene
            lateJoinerEnabled={lateJoinerEnabled}
            writerAlive={writerAlive}
          />
        );
      case 'rtps-discovery':
        return <RtpsDiscoveryMeshScene scaling={discScaling} />;
      case 'whc-reliable':
        return <WhcReliableScene whc={whcRes} />;
      case 'qos-rxo':
        return <QosRxoScene match={qosMatch} />;
      case 'realtime-jitter':
        return <RealTimeJitterScene config={rtConfig} jitter={rtJitter} />;
      case 'zerocopy-pod-limit':
        return (
          <ZeroCopyCorridorScene analysis={zcRes} isFixedPod={isFixedPod} />
        );
      case 'discovery-storm-zenoh':
        return <ZenohWirelessScene scaling={wirelessScaling} />;
      default:
        return null;
    }
  };

  const isCapstone = slide.id === 'ros2-capstone';

  return (
    <div className="h-full w-full p-3 lg:p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 overflow-hidden">
      {/* LEFT STAGE: Persistent Single WebGL Canvas (+ Bottom Analyzer / Oscilloscope) */}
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
              WEBGL 3D ROS 2 / DDS LAB · 拖拽旋转 / 滚轮缩放
            </span>
          </div>

          <Canvas
            dpr={[1, 2]}
            camera={{ position: slide.cameraPosition ?? [0, 3.2, 6.6], fov: 44 }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
          >
            <LabStageEnvironment
              cameraPosition={slide.cameraPosition ?? [0, 3.2, 6.6]}
              cameraTarget={slide.cameraTarget ?? [0, 0.15, 0]}
              resetCounter={resetCounter}
            />
            {render3DScene()}
          </Canvas>
        </div>

        {slide.hasScope && (
          <div className="flex-1 min-h-[190px] max-h-[270px] w-full">
            {renderInstrument()}
          </div>
        )}
      </section>

      {/* RIGHT STAGE: Narrative, Live KaTeX Formulas, 2-Tab Console/Source Viewer & Takeaways */}
      <section
        className={`${
          isCapstone ? 'col-span-1 lg:col-span-8' : 'col-span-1 lg:col-span-5 xl:col-span-4'
        } min-h-0 h-full overflow-hidden`}
      >
        {isCapstone ? (
          <CourseQuizPanel
            courseTitle="ROS 2 & DDS 架构师通关自测"
            subtitle="覆盖 Executor 饥饿、CallbackGroup 死锁、RxO 错配、WHC 淘汰、变长非 POD 零拷贝与 rmw_zenoh；提交后可一键跳回对应 3D 实验"
            questions={ROS2_QUIZ_QUESTIONS}
            activeCourseId="ros2-dds-internals"
            onJumpToSlide={onSelectSlide}
            onSelectCourse={onSelectCourse}
          />
        ) : (
          <div className="h-full rounded-2xl border border-cyan-500/20 bg-slate-950/80 backdrop-blur-md p-4 lg:p-5 flex flex-col gap-3.5 overflow-y-auto">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <CourseTagBadge tag={slide.courseTag} />
                <span className="text-[11px] font-mono text-slate-500">
                  SLIDE {slide.index.toString().padStart(2, '0')} / {ROS2_SLIDES.length}
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-100 leading-snug">
                {slide.title}
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                {slide.subtitle}
              </p>
            </div>

            <div className="px-3 py-2 rounded-xl bg-slate-900/90 border border-cyan-500/25 shadow-inner text-[13px]">
              <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-400/80 mb-0.5">
                Live Architecture Spec · 源码与仿真参数实时联动
              </div>
              <MathFormula latex={liveFormulaLatex} />
            </div>

            {/* Interactive Controls <-> Upstream C/C++ Source 2-Tab Switcher */}
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-950/80 border border-slate-800/90">
                <button
                  type="button"
                  onClick={() => setRightTab('controls')}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    rightTab === 'controls'
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>实验参数控制台</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('source')}
                  disabled={!slide.sourceSnippet}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-40 ${
                    rightTab === 'source'
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>C/C++ 核心源码</span>
                  {slide.sourceSnippet && (
                    <span className="px-1 py-0.2 rounded bg-cyan-500/15 text-[9px] font-mono text-cyan-300">
                      {slide.sourceSnippet.language}
                    </span>
                  )}
                </button>
              </div>

              {rightTab === 'source' && slide.sourceSnippet ? (
                <SourceCodeCard snippet={slide.sourceSnippet} />
              ) : (
                renderControls()
              )}
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-mono font-semibold text-slate-400 uppercase tracking-wider">
                核心架构与源码直觉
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
