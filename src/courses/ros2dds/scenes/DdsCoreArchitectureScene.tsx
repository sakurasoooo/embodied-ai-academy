import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import { WireFlow } from '../../../three/components/WireFlow';
import { Label3D } from '../../../three/components/Label3D';
import type {
  DiscoveryScalingResult,
  QosMatchResult,
  RtpsWhcResult,
} from '../../../engine/ros2DdsEngine';

interface DcpsDataspaceSceneProps {
  lateJoinerEnabled: boolean;
  writerAlive: boolean;
}

/**
 * Slide 5: 3D OMG DDS DCPS Global Data Space (Keyed Instances + Late-Joiner History)
 */
export function DcpsDataspaceScene({
  lateJoinerEnabled,
  writerAlive,
}: DcpsDataspaceSceneProps) {
  return (
    <group position={[0, -0.2, 0]}>
      {/* Central Translucent Global Data Space Crystal Platform */}
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[2.5, 1.25, 1.85]} />
        <meshPhysicalMaterial
          color="#0284c7"
          emissive="#0ea5e9"
          emissiveIntensity={0.25}
          transparent
          opacity={0.22}
          roughness={0.15}
          depthWrite={false}
        />
      </mesh>
      <Label3D
        position={[0, 1.32, 0]}
        text="DCPS 全局数据空间 (Topic: robot_pose)"
        subtext="按 @key 维护分布式状态表 + 历史快照"
        tone="cyan"
        scale={0.76}
      />

      {/* Keyed Instance 1 & Instance 2 Cubes inside Global Data Space */}
      <group position={[-0.58, 0.15, 0.15]}>
        <mesh>
          <boxGeometry args={[0.72, 0.56, 0.72]} />
          <meshStandardMaterial
            color={writerAlive ? '#065f46' : '#78350f'}
            emissive={writerAlive ? '#10b981' : '#f59e0b'}
            emissiveIntensity={0.9}
          />
        </mesh>
        <Label3D
          position={[0, 0.55, 0]}
          text="key=robot_1"
          subtext={writerAlive ? 'ALIVE' : 'NO_WRITERS'}
          tone={writerAlive ? 'emerald' : 'amber'}
          scale={0.62}
        />
      </group>

      <group position={[0.58, 0.15, -0.15]}>
        <mesh>
          <boxGeometry args={[0.72, 0.56, 0.72]} />
          <meshStandardMaterial color="#0e7490" emissive="#22d3ee" emissiveIntensity={0.85} />
        </mesh>
        <Label3D position={[0, 0.55, 0]} text="key=robot_2" subtext="ALIVE" tone="cyan" scale={0.62} />
      </group>

      {/* Left: DataWriter */}
      <group position={[-2.45, 0.15, 0]}>
        <mesh>
          <boxGeometry args={[0.85, 0.75, 0.75]} />
          <meshStandardMaterial
            color={writerAlive ? '#0284c7' : '#881337'}
            emissive={writerAlive ? '#22d3ee' : '#fb7185'}
            emissiveIntensity={0.7}
          />
        </mesh>
        <Label3D
          position={[0, 0.85, 0]}
          text={writerAlive ? 'DataWriter 在线' : 'DataWriter 已失联'}
          tone={writerAlive ? 'cyan' : 'rose'}
          scale={0.72}
        />
      </group>

      {/* Right: Late-Joiner DataReader */}
      <group position={[2.45, 0.15, 0]}>
        <mesh>
          <boxGeometry args={[0.85, 0.75, 0.75]} />
          <meshStandardMaterial
            color={lateJoinerEnabled ? '#047857' : '#334155'}
            emissive={lateJoinerEnabled ? '#10b981' : '#64748b'}
            emissiveIntensity={0.7}
          />
        </mesh>
        <Label3D
          position={[0, 0.85, 0]}
          text="晚加入 DataReader"
          subtext={lateJoinerEnabled ? 'TransientLocal 自动拉取历史 ✓' : 'Volatile 错过历史帧'}
          tone={lateJoinerEnabled ? 'emerald' : 'slate'}
          scale={0.72}
        />
      </group>

      <WireFlow
        points={[
          [-2.0, 0.15, 0],
          [-1.2, 0.15, 0],
        ]}
        flowSpeed={writerAlive ? 0.8 : 0}
        particleColor="#22d3ee"
        particleCount={writerAlive ? 8 : 0}
      />
      <WireFlow
        points={[
          [1.2, 0.15, 0],
          [2.0, 0.15, 0],
        ]}
        flowSpeed={lateJoinerEnabled ? 0.8 : 0.05}
        particleColor={lateJoinerEnabled ? '#10b981' : '#64748b'}
        particleCount={lateJoinerEnabled ? 8 : 2}
      />
    </group>
  );
}

interface RtpsDiscoveryMeshSceneProps {
  scaling: DiscoveryScalingResult;
}

/**
 * Slide 6: 3D Ring of N DomainParticipants with O(N^2) SPDP/SEDP Discovery Mesh
 */
export function RtpsDiscoveryMeshScene({ scaling }: RtpsDiscoveryMeshSceneProps) {
  const visibleNodes = Math.min(12, Math.max(4, Math.round(scaling.participants / 2)));

  const nodePositions = useMemo(() => {
    const pts: [number, number, number][] = [];
    const radius = 2.05;
    for (let i = 0; i < visibleNodes; i++) {
      const a = (i / visibleNodes) * Math.PI * 2;
      pts.push([Math.cos(a) * radius, 0.1, Math.sin(a) * radius * 0.75]);
    }
    return pts;
  }, [visibleNodes]);

  const edges = useMemo(() => {
    const segs: Array<[[number, number, number], [number, number, number]]> = [];
    for (let i = 0; i < nodePositions.length; i++) {
      for (let j = i + 1; j < nodePositions.length; j++) {
        segs.push([nodePositions[i], nodePositions[j]]);
      }
    }
    return segs;
  }, [nodePositions]);

  const edgeColor = scaling.congested ? '#fb7185' : '#22d3ee';

  return (
    <group position={[0, -0.15, 0]}>
      {/* All-to-all SPDP/SEDP discovery lines */}
      {edges.map(([a, b], idx) => (
        <Line
          key={idx}
          points={[a, b]}
          color={edgeColor}
          lineWidth={scaling.congested ? 1.5 : 1.0}
          transparent
          opacity={scaling.congested ? 0.55 : 0.35}
        />
      ))}

      {/* DomainParticipant spheres */}
      {nodePositions.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.22, 16, 16]} />
          <meshStandardMaterial
            color={scaling.congested ? '#9f1239' : '#0284c7'}
            emissive={scaling.congested ? '#fb7185' : '#22d3ee'}
            emissiveIntensity={1.0}
          />
        </mesh>
      ))}

      <Label3D
        position={[0, 1.38, 0]}
        text={`SPDP + SEDP 全连接发现网 (N = ${scaling.participants} 节点)`}
        subtext={`${scaling.totalDiscoveryPackets} 握手报文 · ${scaling.burstBandwidthKbps.toFixed(0)} kbps`}
        tone={scaling.congested ? 'rose' : 'cyan'}
        scale={0.82}
      />
    </group>
  );
}

interface WhcReliableSceneProps {
  whc: RtpsWhcResult;
}

/**
 * Slide 7: 3D WriterHistoryCache Slot Rack + ReaderProxy + HEARTBEAT/ACKNACK Retransmit Loop
 */
export function WhcReliableScene({ whc }: WhcReliableSceneProps) {
  const slots = [1, 2, 3, 4, 5, 6];

  return (
    <group position={[0, -0.15, 0]}>
      {/* Left: WriterHistoryCache (WHC) 6 Sequence Slots */}
      <group position={[-1.75, 0.25, 0]}>
        {slots.map((seq, idx) => {
          const inDepthWindow = seq > 6 - whc.historyDepth;
          const isDropped = whc.droppedSeq === seq;
          const color =
            isDropped && !whc.retransmitTriggered
              ? '#fb7185'
              : isDropped && whc.retransmitTriggered
              ? '#f59e0b'
              : inDepthWindow
              ? '#10b981'
              : '#334155';
          return (
            <mesh key={seq} position={[-1.0 + idx * 0.4, 0, 0]}>
              <boxGeometry args={[0.32, 0.72, 0.65]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={inDepthWindow || isDropped ? 0.8 : 0.1}
              />
            </mesh>
          );
        })}
        <Label3D
          position={[0, 0.96, 0]}
          text={`WriterHistoryCache (${whc.historyKind} k=${whc.historyDepth})`}
          subtext={
            whc.writerBlockedByBackpressure
              ? '⚠ 缓存满载触发写端反压阻塞!'
              : whc.retransmitTriggered
              ? '✓ Seq#3 保留在 WHC 中精准重传'
              : whc.droppedSeq
              ? 'Seq#3 已丢失/驱逐 (不可重传)'
              : '6 帧顺序安全投递'
          }
          tone={
            whc.writerBlockedByBackpressure || (whc.droppedSeq && !whc.retransmitTriggered)
              ? 'rose'
              : whc.retransmitTriggered
              ? 'amber'
              : 'emerald'
          }
          scale={0.76}
        />
      </group>

      {/* Right: ReaderProxy Receive Buffer */}
      <group position={[2.15, 0.25, 0]}>
        <mesh>
          <boxGeometry args={[1.15, 0.95, 0.85]} />
          <meshStandardMaterial color="#0f233b" emissive="#22d3ee" emissiveIntensity={0.6} />
        </mesh>
        <Label3D
          position={[0, 0.96, 0]}
          text={`ReaderProxy (实收 ${whc.finalDeliveredSamples} 帧)`}
          subtext={whc.reliability}
          tone="cyan"
          scale={0.74}
        />
      </group>

      {/* Forward DATA / HEARTBEAT Wire */}
      <WireFlow
        points={[
          [-0.5, 0.45, 0.25],
          [1.55, 0.45, 0.25],
        ]}
        flowSpeed={0.85}
        particleColor="#22d3ee"
        particleCount={10}
      />

      {/* Reverse ACKNACK Control Channel (Active in RELIABLE mode) */}
      <WireFlow
        points={[
          [1.55, -0.05, -0.25],
          [-0.5, -0.05, -0.25],
        ]}
        flowSpeed={whc.reliability === 'RELIABLE' ? 0.75 : 0}
        wireColor={whc.reliability === 'RELIABLE' ? '#b45309' : '#334155'}
        particleColor="#f59e0b"
        particleCount={whc.reliability === 'RELIABLE' ? 8 : 0}
      />
    </group>
  );
}

interface QosRxoSceneProps {
  match: QosMatchResult;
}

/**
 * Slide 8: 3D QoS RxO (Offered >= Requested) Compatibility Gate
 */
export function QosRxoScene({ match }: QosRxoSceneProps) {
  const ok = match.compatible;

  return (
    <group position={[0, -0.1, 0]}>
      {/* Left: DataWriter (Offered QoS) */}
      <group position={[-2.25, 0.2, 0]}>
        <mesh>
          <boxGeometry args={[1.05, 0.95, 0.85]} />
          <meshStandardMaterial color="#0284c7" emissive="#22d3ee" emissiveIntensity={0.65} />
        </mesh>
        <Label3D position={[0, 0.98, 0]} text="DataWriter (Offered)" tone="cyan" scale={0.76} />
      </group>

      {/* Center: Holographic RxO Compatibility Gate */}
      <group position={[0, 0.25, 0]}>
        <mesh>
          <boxGeometry args={[0.16, 1.85, 1.75]} />
          <meshPhysicalMaterial
            color={ok ? '#10b981' : '#fb7185'}
            emissive={ok ? '#10b981' : '#fb7185'}
            emissiveIntensity={0.95}
            transparent
            opacity={ok ? 0.26 : 0.55}
            depthWrite={false}
          />
        </mesh>
        <Label3D
          position={[0, 1.38, 0]}
          text={ok ? '✓ RxO 契约匹配成功 (通道连通)' : '✕ QOS_INCOMPATIBLE (静默阻断!)'}
          subtext={
            ok
              ? match.lateJoinerGetsHistory
                ? 'Offered ≥ Requested · 支持历史拉取'
                : 'Offered ≥ Requested'
              : `检测到 ${match.reasons.length} 项策略冲突`
          }
          tone={ok ? 'emerald' : 'rose'}
          scale={0.8}
        />
      </group>

      {/* Right: DataReader (Requested QoS) */}
      <group position={[2.25, 0.2, 0]}>
        <mesh>
          <boxGeometry args={[1.05, 0.95, 0.85]} />
          <meshStandardMaterial
            color={ok ? '#047857' : '#881337'}
            emissive={ok ? '#10b981' : '#fb7185'}
            emissiveIntensity={0.65}
          />
        </mesh>
        <Label3D position={[0, 0.98, 0]} text="DataReader (Requested)" tone={ok ? 'emerald' : 'rose'} scale={0.76} />
      </group>

      <WireFlow
        points={[
          [-1.7, 0.2, 0],
          [ok ? 1.7 : -0.15, 0.2, 0],
        ]}
        flowSpeed={ok ? 0.9 : 0.12}
        particleColor={ok ? '#10b981' : '#fb7185'}
        particleCount={ok ? 14 : 4}
      />
    </group>
  );
}
