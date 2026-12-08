import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import { WireFlow } from '../../../three/components/WireFlow';
import { Label3D } from '../../../three/components/Label3D';
import type {
  DiscoveryScalingResult,
  RealTimeConfig,
  RealTimeJitterResult,
  ZeroCopyAnalysisResult,
} from '../../../engine/ros2DdsEngine';

interface RealTimeJitterSceneProps {
  config: RealTimeConfig;
  jitter: RealTimeJitterResult;
}

/**
 * Slide 9: 3D End-to-End Real-Time Control Chain highlighting active jitter bottlenecks
 */
export function RealTimeJitterScene({ config, jitter }: RealTimeJitterSceneProps) {
  const stages = [
    {
      x: -2.4,
      label: 'Linux 内核调度',
      ok: config.preemptRt,
      sub: config.preemptRt ? 'PREEMPT_RT ✓' : '非实时内核抢占尖峰!',
    },
    {
      x: -0.8,
      label: 'DDS 后台 recv 线程',
      ok: config.alignedDdsThreadPrio,
      sub: config.alignedDdsThreadPrio ? 'SCHED_FIFO 对齐 ✓' : 'SCHED_OTHER 优先级反转!',
    },
    {
      x: 0.8,
      label: 'rosidl 内存分配',
      ok: config.lockFreeMemoryPool,
      sub: config.lockFreeMemoryPool ? '静态池 + mlockall ✓' : '隐式 malloc / 缺页中断!',
    },
    {
      x: 2.4,
      label: 'Executor 回调域',
      ok: config.isolateCallbackGroup,
      sub: config.isolateCallbackGroup ? '独立硬实时核 ✓' : '被慢日志回调阻塞!',
    },
  ];

  return (
    <group position={[0, -0.1, 0]}>
      {stages.map((st, idx) => (
        <group key={idx} position={[st.x, 0.25, 0]}>
          <mesh>
            <boxGeometry args={[1.05, 0.85, 0.8]} />
            <meshStandardMaterial
              color={st.ok ? '#065f46' : '#9f1239'}
              emissive={st.ok ? '#10b981' : '#fb7185'}
              emissiveIntensity={st.ok ? 0.65 : 1.35}
            />
          </mesh>
          <Label3D
            position={[0, idx % 2 === 0 ? 1.05 : -0.95, 0]}
            text={st.label}
            subtext={st.sub}
            tone={st.ok ? 'emerald' : 'rose'}
            scale={0.68}
          />
        </group>
      ))}

      <WireFlow
        points={[
          [-2.9, 0.25, 0],
          [2.9, 0.25, 0],
        ]}
        flowSpeed={jitter.deadline1000UsMissed ? 0.35 : 1.15}
        particleColor={jitter.deadline1000UsMissed ? '#fb7185' : '#10b981'}
        particleCount={16}
      />
    </group>
  );
}

interface ZeroCopyCorridorSceneProps {
  analysis: ZeroCopyAnalysisResult;
  isFixedPod: boolean;
}

/**
 * Slide 10: 3D Memory Copy Corridor vs Iceoryx SHM Vault & Non-POD Fallback Warning
 */
export function ZeroCopyCorridorScene({
  analysis,
  isFixedPod,
}: ZeroCopyCorridorSceneProps) {
  const zeroCopySuccess = analysis.effectiveCopies === 0;

  return (
    <group position={[0, -0.15, 0]}>
      {/* Left: Producer Process (LiDAR / Camera) */}
      <group position={[-2.35, 0.25, 0]}>
        <mesh>
          <boxGeometry args={[0.98, 0.95, 0.85]} />
          <meshStandardMaterial color="#0284c7" emissive="#22d3ee" emissiveIntensity={0.65} />
        </mesh>
        <Label3D
          position={[0, 1.0, 0]}
          text="发布端进程"
          subtext={isFixedPod ? '定长 POD 结构体' : '变长 std::vector'}
          tone="cyan"
          scale={0.74}
        />
      </group>

      {/* Center: Either 4 Copy Stage Blocks OR Single Zero-Copy SHM Vault */}
      {zeroCopySuccess ? (
        <group position={[0, 0.25, 0]}>
          <mesh>
            <cylinderGeometry args={[0.78, 0.78, 0.82, 28]} />
            <meshStandardMaterial color="#065f46" emissive="#10b981" emissiveIntensity={1.05} />
          </mesh>
          <Label3D
            position={[0, 1.08, 0]}
            text={
              analysis.mode === 'intra-process-ptr'
                ? '同进程 unique_ptr 直传 (0 拷贝)'
                : 'Iceoryx 共享内存零拷贝池 (0 拷贝)'
            }
            subtext={`延迟 ${analysis.transferLatencyUs}μs · 带宽消耗 0 MB/s`}
            tone="emerald"
            scale={0.76}
          />
        </group>
      ) : (
        <group position={[0, 0.25, 0]}>
          {[-0.95, -0.32, 0.32, 0.95].map((x, idx) => (
            <mesh key={idx} position={[x, 0, 0]}>
              <boxGeometry args={[0.42, 0.72, 0.65]} />
              <meshStandardMaterial
                color={analysis.podFallbackTriggered ? '#9f1239' : '#b45309'}
                emissive={analysis.podFallbackTriggered ? '#fb7185' : '#f59e0b'}
                emissiveIntensity={1.0}
              />
            </mesh>
          ))}
          <Label3D
            position={[0, 1.08, 0]}
            text={
              analysis.podFallbackTriggered
                ? '⚠ is_pod=false 退回 4 次拷贝!'
                : '传统 CDR + Socket 4 次内存拷贝'
            }
            subtext={`CPU 拷贝带宽 ${analysis.cpuCopyBandwidthMBps.toFixed(0)} MB/s`}
            tone={analysis.podFallbackTriggered ? 'rose' : 'amber'}
            scale={0.76}
          />
        </group>
      )}

      {/* Right: Consumer Process */}
      <group position={[2.35, 0.25, 0]}>
        <mesh>
          <boxGeometry args={[0.98, 0.95, 0.85]} />
          <meshStandardMaterial color="#0f233b" emissive="#22d3ee" emissiveIntensity={0.6} />
        </mesh>
        <Label3D position={[0, 1.0, 0]} text="订阅端进程" tone="cyan" scale={0.74} />
      </group>

      <WireFlow
        points={[
          [-1.8, 0.25, 0],
          [1.8, 0.25, 0],
        ]}
        flowSpeed={zeroCopySuccess ? 1.25 : 0.4}
        particleColor={zeroCopySuccess ? '#10b981' : '#fb7185'}
        particleCount={14}
      />
    </group>
  );
}

interface ZenohWirelessSceneProps {
  scaling: DiscoveryScalingResult;
}

/**
 * Slide 11: 3D Multi-Robot Wireless Topology: DDS Multicast Mesh vs Discovery Server vs rmw_zenoh Router
 */
export function ZenohWirelessScene({ scaling }: ZenohWirelessSceneProps) {
  const isMulticast = scaling.topology === 'dds-multicast';
  const isZenoh = scaling.topology === 'rmw-zenoh';

  const robotNodes = useMemo(() => {
    const pts: [number, number, number][] = [];
    const count = 8;
    const r = 2.15;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      pts.push([Math.cos(a) * r, 0.15, Math.sin(a) * r * 0.72]);
    }
    return pts;
  }, []);

  const meshEdges = useMemo(() => {
    const segs: Array<[[number, number, number], [number, number, number]]> = [];
    for (let i = 0; i < robotNodes.length; i++) {
      for (let j = i + 1; j < robotNodes.length; j++) {
        segs.push([robotNodes[i], robotNodes[j]]);
      }
    }
    return segs;
  }, [robotNodes]);

  return (
    <group position={[0, -0.15, 0]}>
      {/* Central Router / Discovery Server hub for non-multicast topologies */}
      {!isMulticast && (
        <group position={[0, 0.35, 0]}>
          <mesh>
            <octahedronGeometry args={[0.52]} />
            <meshStandardMaterial
              color={isZenoh ? '#047857' : '#d97706'}
              emissive={isZenoh ? '#10b981' : '#f59e0b'}
              emissiveIntensity={1.25}
            />
          </mesh>
          <Label3D
            position={[0, 1.05, 0]}
            text={isZenoh ? 'zenohd 单播 Router' : 'Fast DDS Discovery Server'}
            subtext={`Wi-Fi 信道占用 ${scaling.wifiSaturationPct.toFixed(1)}%`}
            tone={isZenoh ? 'emerald' : 'amber'}
            scale={0.78}
          />
        </group>
      )}

      {isMulticast && (
        <Label3D
          position={[0, 1.38, 0]}
          text={`DDS 组播全网洪泛 (N=${scaling.participants})`}
          subtext={`Wi-Fi 空口占用 ${scaling.wifiSaturationPct.toFixed(0)}% (2Mbps 基础速率)`}
          tone={scaling.congested ? 'rose' : 'amber'}
          scale={0.8}
        />
      )}

      {/* Connections: All-to-all mesh vs clean star unicast */}
      {isMulticast
        ? meshEdges.map(([a, b], idx) => (
            <Line
              key={idx}
              points={[a, b]}
              color={scaling.congested ? '#fb7185' : '#f59e0b'}
              lineWidth={1.4}
              transparent
              opacity={0.52}
            />
          ))
        : robotNodes.map((pos, idx) => (
            <Line
              key={idx}
              points={[pos, [0, 0.35, 0]]}
              color={isZenoh ? '#10b981' : '#f59e0b'}
              lineWidth={1.8}
              transparent
              opacity={0.78}
            />
          ))}

      {/* Wireless Robot Nodes */}
      {robotNodes.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <boxGeometry args={[0.38, 0.28, 0.38]} />
          <meshStandardMaterial
            color={isMulticast && scaling.congested ? '#9f1239' : '#0284c7'}
            emissive={isMulticast && scaling.congested ? '#fb7185' : '#22d3ee'}
            emissiveIntensity={0.85}
          />
        </mesh>
      ))}
    </group>
  );
}
