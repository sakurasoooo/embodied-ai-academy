import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WireFlow } from '../../../three/components/WireFlow';
import { Label3D } from '../../../three/components/Label3D';
import type { ExecutorSimResult } from '../../../engine/ros2DdsEngine';

export type Ros2LayerFocus = 'all' | 'rclcpp' | 'rcl' | 'rmw' | 'dds';

interface Ros2OverviewSceneProps {
  focus: Ros2LayerFocus;
  onSelectFocus?: (f: Ros2LayerFocus) => void;
  compact?: boolean;
}

/**
 * Slide 1 & Slide 12: 3D 5-Layer ROS 2 Middleware Architecture Tower
 */
export function Ros2OverviewScene({
  focus,
  onSelectFocus,
  compact = false,
}: Ros2OverviewSceneProps) {
  const layers: Array<{
    id: Ros2LayerFocus;
    y: number;
    w: number;
    d: number;
    color: string;
    tone: 'cyan' | 'amber' | 'emerald' | 'indigo' | 'rose';
    label: string;
    compactLabel: string;
  }> = [
    {
      id: 'rclcpp',
      y: 1.55,
      w: 2.3,
      d: 1.45,
      color: '#0284c7',
      tone: 'cyan',
      label: 'L1 · rclcpp / rclpy (应用 & Executor)',
      compactLabel: 'L1 · rclcpp / rclpy',
    },
    {
      id: 'rcl',
      y: 0.8,
      w: 2.65,
      d: 1.65,
      color: '#0e7490',
      tone: 'indigo',
      label: 'L2 · rcl (纯 C 核心) + rosidl 类型反射',
      compactLabel: 'L2 · rcl + rosidl',
    },
    {
      id: 'rmw',
      y: 0.05,
      w: 3.0,
      d: 1.85,
      color: '#d97706',
      tone: 'amber',
      label: 'L3 · rmw C ABI 插件抽象接口',
      compactLabel: 'L3 · rmw C ABI',
    },
    {
      id: 'dds',
      y: -0.7,
      w: 3.4,
      d: 2.05,
      color: '#047857',
      tone: 'emerald',
      label: 'L4 · CycloneDDS / Fast DDS / rmw_zenoh',
      compactLabel: 'L4 · DDS / Zenoh',
    },
  ];

  return (
    <group position={[0, -0.25, 0]}>
      {layers.map((layer) => {
        const active = focus === 'all' || focus === layer.id;
        return (
          <group
            key={layer.id}
            position={[0, layer.y, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectFocus?.(layer.id);
            }}
          >
            <mesh>
              <boxGeometry args={[layer.w, 0.42, layer.d]} />
              <meshStandardMaterial
                color={layer.color}
                emissive={layer.color}
                emissiveIntensity={active ? 0.72 : 0.08}
                roughness={0.32}
                metalness={0.35}
                transparent
                opacity={active ? 0.94 : 0.35}
              />
            </mesh>
            {active && (
              <Label3D
                position={
                  compact
                    ? [0, 0.14, layer.d * 0.56 + 0.15]
                    : [layer.w * 0.68, 0.08, 0.2]
                }
                text={compact ? layer.compactLabel : layer.label}
                tone={layer.tone}
                scale={compact ? 0.68 : 0.72}
              />
            )}
          </group>
        );
      })}

      {/* Vertical downward publish() & upward take() call streams */}
      <WireFlow
        points={[
          [-0.75, 1.85, 0.72],
          [-0.75, -0.92, 0.95],
        ]}
        flowSpeed={0.65}
        particleColor="#22d3ee"
        particleCount={12}
      />
      <WireFlow
        points={[
          [0.75, -0.92, 0.95],
          [0.75, 1.85, 0.72],
        ]}
        flowSpeed={0.65}
        particleColor="#10b981"
        particleCount={12}
      />
    </group>
  );
}

interface PublishCallstackSceneProps {
  lazySerdata: boolean;
}

/**
 * Slide 2: 3D publish() Type-Erasure & CDR Serialization Pipeline
 */
export function PublishCallstackScene({ lazySerdata }: PublishCallstackSceneProps) {
  const ringRef = useRef<THREE.Mesh | null>(null);

  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.x += delta * 1.4;
    }
  });

  return (
    <group position={[0, -0.1, 0]}>
      {/* Stage 1: Typed C++ Publisher */}
      <group position={[-2.45, 0.25, 0]}>
        <mesh>
          <boxGeometry args={[0.98, 0.92, 0.82]} />
          <meshStandardMaterial color="#0284c7" emissive="#22d3ee" emissiveIntensity={0.65} />
        </mesh>
        <Label3D
          position={[0, 0.96, 0]}
          text="rclcpp::Publisher<T>"
          subtext="强类型 C++ Msg"
          tone="cyan"
          scale={0.72}
        />
      </group>

      {/* Stage 2: rcl C Layer Type-Erasure (const void *) */}
      <group position={[-0.75, 0.25, 0]}>
        <mesh>
          <cylinderGeometry args={[0.45, 0.45, 0.85, 24]} />
          <meshStandardMaterial color="#4f46e5" emissive="#818cf8" emissiveIntensity={0.65} />
        </mesh>
        <Label3D
          position={[0, 0.96, 0]}
          text="rcl_publish(void*)"
          subtext="纯 C ABI 类型擦除"
          tone="indigo"
          scale={0.72}
        />
      </group>

      {/* Stage 3: rosidl TypeSupport + CDR Serializer Ring */}
      <group position={[0.85, 0.25, 0]}>
        <mesh ref={ringRef} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.62, 0.09, 14, 36]} />
          <meshStandardMaterial
            color={lazySerdata ? '#10b981' : '#f59e0b'}
            emissive={lazySerdata ? '#10b981' : '#f59e0b'}
            emissiveIntensity={0.95}
          />
        </mesh>
        <Label3D
          position={[0, 1.05, 0]}
          text={lazySerdata ? 'CycloneDDS 惰性 serdata' : '立即 OMG CDR 序列化'}
          subtext={lazySerdata ? '仅跨网卡发包时才编码' : '每次 publish 立刻拷贝编码'}
          tone={lazySerdata ? 'emerald' : 'amber'}
          scale={0.72}
        />
      </group>

      {/* Stage 4: DDS Writer / WHC */}
      <group position={[2.45, 0.25, 0]}>
        <mesh>
          <boxGeometry args={[0.98, 0.92, 0.82]} />
          <meshStandardMaterial color="#047857" emissive="#10b981" emissiveIntensity={0.7} />
        </mesh>
        <Label3D
          position={[0, 0.96, 0]}
          text="dds_writecdr → WHC"
          subtext="进入 RTPS 历史缓存"
          tone="emerald"
          scale={0.72}
        />
      </group>

      <WireFlow
        points={[
          [-1.95, 0.25, 0],
          [1.95, 0.25, 0],
        ]}
        flowSpeed={lazySerdata ? 0.95 : 0.45}
        particleColor={lazySerdata ? '#10b981' : '#f59e0b'}
        particleCount={16}
      />
    </group>
  );
}

interface ExecutorStarvationSceneProps {
  sim: ExecutorSimResult;
}

/**
 * Slide 3: 3D Executor Dispatch Funnel — WaitSet Polling Starvation vs EventsExecutor FIFO
 */
export function ExecutorStarvationScene({ sim }: ExecutorStarvationSceneProps) {
  const isWaitset = sim.mode === 'waitset-polling';
  const backlogBlocks = Math.min(7, Math.max(0, sim.maxSubBacklog));

  return (
    <group position={[0, -0.2, 0]}>
      {/* Left: High-Frequency Timer Source */}
      <group position={[-2.15, 0.55, 0.35]}>
        <mesh>
          <cylinderGeometry args={[0.45, 0.45, 0.72, 24]} />
          <meshStandardMaterial color="#0284c7" emissive="#22d3ee" emissiveIntensity={0.9} />
        </mesh>
        <Label3D
          position={[0, 0.85, 0]}
          text={`Timer 回调 (${sim.timerExecutedCount} 次)`}
          subtext={isWaitset ? 'WaitSet 永远优先抢占!' : 'FIFO 公平排队'}
          tone="cyan"
          scale={0.74}
        />
      </group>

      {/* Right: Subscription Queue (Piles up red blocks when starved!) */}
      <group position={[2.15, 0.55, 0.35]}>
        <mesh>
          <boxGeometry args={[0.92, 0.65, 0.78]} />
          <meshStandardMaterial
            color={sim.subStarved ? '#9f1239' : '#065f46'}
            emissive={sim.subStarved ? '#fb7185' : '#10b981'}
            emissiveIntensity={sim.subStarved ? 1.3 : 0.65}
          />
        </mesh>
        {/* Backlog stacked cubes */}
        {Array.from({ length: backlogBlocks }).map((_, i) => (
          <mesh key={i} position={[0, 0.48 + i * 0.22, 0]}>
            <boxGeometry args={[0.56, 0.16, 0.56]} />
            <meshStandardMaterial
              color={sim.subStarved ? '#fb7185' : '#f59e0b'}
              emissive={sim.subStarved ? '#fb7185' : '#f59e0b'}
              emissiveIntensity={0.9}
            />
          </mesh>
        ))}
        <Label3D
          position={[0, 1.05 + backlogBlocks * 0.16, 0]}
          text={`Subscription (${sim.subExecutedCount}/${sim.totalSubArrivals})`}
          subtext={sim.subStarved ? '⚠ 100% 被饿死积压!' : `平均延迟 ${sim.avgSubLatencyMs.toFixed(1)}ms`}
          tone={sim.subStarved ? 'rose' : 'emerald'}
          scale={0.74}
        />
      </group>

      {/* Center: Executor Thread Core */}
      <group position={[0, 0.1, -0.5]}>
        <mesh>
          <octahedronGeometry args={[0.62]} />
          <meshStandardMaterial
            color={sim.subStarved ? '#b45309' : '#047857'}
            emissive={sim.subStarved ? '#f59e0b' : '#10b981'}
            emissiveIntensity={0.95}
          />
        </mesh>
        <Label3D
          position={[0, 1.15, 0]}
          text={isWaitset ? 'SingleThreadedExecutor (WaitSet)' : 'EventsExecutor (FIFO Queue)'}
          subtext={isWaitset ? `重建 WaitSet ${sim.waitsetRebuildCount} 次` : '0 次 WaitSet 轮询扫描'}
          tone={isWaitset ? 'amber' : 'emerald'}
          scale={0.78}
        />
      </group>

      {/* Timer stream -> Executor */}
      <WireFlow
        points={[
          [-1.65, 0.5, 0.3],
          [-0.45, 0.15, -0.35],
        ]}
        flowSpeed={0.95}
        particleColor="#22d3ee"
        particleCount={10}
      />
      {/* Subscription stream -> Executor (stalled when starved!) */}
      <WireFlow
        points={[
          [1.65, 0.5, 0.3],
          [0.45, 0.15, -0.35],
        ]}
        flowSpeed={sim.subStarved ? 0.01 : 0.78}
        particleColor={sim.subStarved ? '#fb7185' : '#10b981'}
        particleCount={sim.subStarved ? 3 : 10}
      />
    </group>
  );
}

interface CallbackIntraProcessSceneProps {
  groupType: 'mutually-exclusive' | 'reentrant';
  intraProcessZeroCopy: boolean;
}

/**
 * Slide 4: 3D CallbackGroup Lock Gate + IntraProcessManager unique_ptr Zero-Copy Ring
 */
export function CallbackIntraProcessScene({
  groupType,
  intraProcessZeroCopy,
}: CallbackIntraProcessSceneProps) {
  const ringRef = useRef<THREE.Mesh | null>(null);

  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * (intraProcessZeroCopy ? 1.8 : 0.5);
    }
  });

  const isMutex = groupType === 'mutually-exclusive';

  return (
    <group position={[0, -0.15, 0]}>
      {/* Left: CallbackGroup Thread Gate */}
      <group position={[-1.85, 0.3, 0]}>
        <mesh>
          <boxGeometry args={[1.45, 1.15, 0.95]} />
          <meshStandardMaterial
            color={isMutex ? '#78350f' : '#065f46'}
            emissive={isMutex ? '#f59e0b' : '#10b981'}
            emissiveIntensity={0.65}
          />
        </mesh>
        <Label3D
          position={[0, 1.12, 0]}
          text={isMutex ? 'MutuallyExclusive 互斥组' : 'Reentrant 可重入组'}
          subtext={isMutex ? '原子锁限 1 线程（同步调 Service 易死锁）' : '多线程并发进入（需自行加锁保护共享数据）'}
          tone={isMutex ? 'amber' : 'emerald'}
          scale={0.72}
        />
      </group>

      {/* Right: IntraProcessManager unique_ptr Ring Buffer */}
      <group position={[1.85, 0.3, 0]}>
        <mesh ref={ringRef}>
          <torusGeometry args={[0.76, 0.1, 14, 36]} />
          <meshStandardMaterial
            color={intraProcessZeroCopy ? '#0284c7' : '#475569'}
            emissive={intraProcessZeroCopy ? '#22d3ee' : '#fb7185'}
            emissiveIntensity={intraProcessZeroCopy ? 1.05 : 0.45}
          />
        </mesh>
        <Label3D
          position={[0, 1.28, 0]}
          text={intraProcessZeroCopy ? 'IntraProcessManager 零拷贝池' : '传 const Msg& 触发多余堆拷贝'}
          subtext={intraProcessZeroCopy ? 'publish(std::move(unique_ptr)) 直达!' : '未转移所有权，退化拷贝'}
          tone={intraProcessZeroCopy ? 'cyan' : 'rose'}
          scale={0.72}
        />
      </group>

      <WireFlow
        points={[
          [-1.1, 0.3, 0],
          [1.05, 0.3, 0],
        ]}
        flowSpeed={intraProcessZeroCopy ? 1.1 : 0.35}
        particleColor={intraProcessZeroCopy ? '#22d3ee' : '#f59e0b'}
        particleCount={12}
      />
    </group>
  );
}
