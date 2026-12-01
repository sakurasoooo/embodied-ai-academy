import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WireFlow } from '../../../three/components/WireFlow';
import { Resistor3D } from '../../../three/components/Resistor3D';
import { Label3D } from '../../../three/components/Label3D';
import type {
  BackoffShadowResult,
  CanArbitrationResult,
  LeaseSimResult,
  LtlVerificationResult,
  WatchdogEvalResult,
} from '../../../engine/cpsEngine';

interface CanArbitrationSceneProps {
  result: CanArbitrationResult;
}

/**
 * Slide 7: 3D Differential CAN Bus with 120Ω Terminators & 3 Competing ECU Nodes
 */
export function CanArbitrationScene({ result }: CanArbitrationSceneProps) {
  const nodeXs = [-1.8, 0, 1.8];

  return (
    <group position={[0, -0.15, 0]}>
      {/* CAN_H & CAN_L Differential Bus Rails */}
      <WireFlow
        points={[
          [-2.9, 0.25, 0.18],
          [2.9, 0.25, 0.18],
        ]}
        flowSpeed={0.75}
        wireColor="#0284c7"
        particleColor="#22d3ee"
        particleCount={16}
      />
      <WireFlow
        points={[
          [2.9, 0.25, -0.18],
          [-2.9, 0.25, -0.18],
        ]}
        flowSpeed={0.75}
        wireColor="#b45309"
        particleColor="#f59e0b"
        particleCount={16}
      />

      {/* Left & Right 120 Ohm Termination Resistors */}
      <Resistor3D position={[-2.9, 0.25, 0]} rotation={[0, Math.PI / 2, 0]} ohms={120} scale={0.48} />
      <Resistor3D position={[2.9, 0.25, 0]} rotation={[0, Math.PI / 2, 0]} ohms={120} scale={0.48} />
      <Label3D position={[-2.85, -0.35, 0]} text="120Ω 终端" tone="slate" scale={0.62} />
      <Label3D position={[2.85, -0.35, 0]} text="120Ω 终端" tone="slate" scale={0.62} />

      {/* 3 Competing ECU Nodes */}
      {result.nodeTraces.map((nt, idx) => {
        const x = nodeXs[idx];
        const hex = `0x${nt.node.id11Bit.toString(16).toUpperCase().padStart(3, '0')}`;
        return (
          <group key={nt.node.id} position={[x, 0.95, -0.8]}>
            <mesh>
              <boxGeometry args={[1.15, 0.62, 0.72]} />
              <meshStandardMaterial
                color={nt.won ? nt.node.color : '#1e293b'}
                emissive={nt.won ? nt.node.color : '#000000'}
                emissiveIntensity={nt.won ? 1.1 : 0}
                roughness={0.35}
              />
            </mesh>
            <WireFlow
              points={[
                [0, -0.31, 0],
                [0, -0.7, 0.8],
              ]}
              flowSpeed={nt.won ? 0.9 : 0.02}
              particleColor={nt.node.color}
              particleCount={nt.won ? 6 : 2}
            />
            <Label3D
              position={[0, 0.78, 0]}
              text={`${nt.node.name} (${hex})`}
              subtext={
                nt.won
                  ? '✓ 赢得仲裁 · 无损发送'
                  : `Bit ${10 - (nt.lostAtBitIndex ?? 0)} 退让转为接收`
              }
              tone={nt.won ? 'emerald' : 'slate'}
              scale={0.72}
            />
          </group>
        );
      })}
    </group>
  );
}

interface TimeTriggeredLeaseSceneProps {
  result: LeaseSimResult;
}

/**
 * Slide 8: Event-Triggered Runaway Wheel vs Time-Triggered Lease Safe Stop
 */
export function TimeTriggeredLeaseScene({ result }: TimeTriggeredLeaseSceneProps) {
  const wheelRef = useRef<THREE.Mesh | null>(null);
  const runaway = result.actuatorRunaway;

  useFrame((_, delta) => {
    if (wheelRef.current) {
      // Spins dangerously fast if runaway, stops cleanly if time-triggered lease halted
      const spinSpeed = runaway ? 8.5 : result.stopCommandDropped ? 0 : 1.5;
      wheelRef.current.rotation.z -= delta * spinSpeed;
    }
  });

  return (
    <group position={[0, -0.1, 0]}>
      {/* Left: Remote Controller Node */}
      <group position={[-2.25, 0.25, 0]}>
        <mesh>
          <boxGeometry args={[1.1, 0.95, 0.8]} />
          <meshStandardMaterial color="#0f233b" emissive="#22d3ee" emissiveIntensity={0.45} />
        </mesh>
        <Label3D
          position={[0, 0.95, 0]}
          text={result.mode === 'event-triggered' ? '事件触发主控' : '时间触发周期主控'}
          subtext={result.stopCommandDropped ? 'STOP 帧中途丢失!' : '指令链畅通'}
          tone={result.stopCommandDropped ? 'amber' : 'cyan'}
          scale={0.76}
        />
      </group>

      {/* Center: Lossy Communication Channel */}
      <WireFlow
        points={[
          [-1.65, 0.25, 0],
          [1.4, 0.25, 0],
        ]}
        flowSpeed={result.stopCommandDropped ? 0.04 : 0.7}
        wireColor={result.stopCommandDropped ? '#881337' : '#0284c7'}
        particleColor={result.stopCommandDropped ? '#fb7185' : '#22d3ee'}
        particleCount={result.stopCommandDropped ? 3 : 12}
      />
      {result.stopCommandDropped && (
        <Label3D position={[-0.15, 0.85, 0]} text="✕ 丢包故障注入" tone="rose" scale={0.74} />
      )}

      {/* Right: Actuator Motor Wheel */}
      <group position={[2.1, 0.25, 0]}>
        <mesh ref={wheelRef} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.72, 0.72, 0.34, 12]} />
          <meshStandardMaterial
            color={runaway ? '#9f1239' : '#065f46'}
            emissive={runaway ? '#fb7185' : '#10b981'}
            emissiveIntensity={runaway ? 1.4 : 0.55}
            wireframe={false}
          />
        </mesh>
        <Label3D
          position={[0, 1.15, 0]}
          text={
            runaway
              ? '⚠ 失控常转 (Runaway!)'
              : result.stopCommandDropped
              ? '✓ 租约到期自动刹停'
              : '执行器受控运行'
          }
          tone={runaway ? 'rose' : 'emerald'}
          scale={0.78}
        />
      </group>
    </group>
  );
}

interface WatchdogBitmapSceneProps {
  alive: { io: boolean; fsm: boolean; comm: boolean };
  result: WatchdogEvalResult;
}

/**
 * Slide 9: 3D Hardware Watchdog Core + 3 Task Heartbeat Channels + AND Bitmap Gate
 */
export function WatchdogBitmapScene({ alive, result }: WatchdogBitmapSceneProps) {
  const ringRef = useRef<THREE.Mesh | null>(null);

  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * (result.hardwareResetTriggered ? 3.5 : 1.1);
    }
  });

  const tasks = [
    { key: 'io', label: 'IO 扫描 (Bit 0)', ok: alive.io, z: -1.48 },
    { key: 'fsm', label: 'FSM 状态机 (Bit 1)', ok: alive.fsm, z: 0 },
    { key: 'comm', label: 'Comm 通信 (Bit 2)', ok: alive.comm, z: 1.48 },
  ];

  return (
    <group position={[0, -0.15, 0]}>
      {/* Left: 3 Concurrent Firmware Tasks */}
      {tasks.map((t) => (
        <group key={t.key} position={[-2.1, 0.25, t.z]}>
          <mesh>
            <boxGeometry args={[0.92, 0.45, 0.65]} />
            <meshStandardMaterial
              color={t.ok ? '#065f46' : '#881337'}
              emissive={t.ok ? '#10b981' : '#fb7185'}
              emissiveIntensity={t.ok ? 0.9 : 1.5}
            />
          </mesh>
          <WireFlow
            points={[
              [0.46, 0, 0],
              [1.8, 0, -t.z * 0.75],
            ]}
            flowSpeed={t.ok ? 0.75 : 0}
            particleColor={t.ok ? '#10b981' : '#fb7185'}
            particleCount={t.ok ? 8 : 0}
          />
          <Label3D
            position={[0, 0.56, 0]}
            text={t.label}
            subtext={t.ok ? '心跳正常' : '💀 已死锁!'}
            tone={t.ok ? 'emerald' : 'rose'}
            scale={0.62}
          />
        </group>
      ))}

      {/* Center: Bitmap AND-Gate Aggregator (or Bypassed ISR Timer) */}
      <group position={[0.1, 0.25, 0]}>
        <mesh>
          <boxGeometry args={[0.9, 0.85, 1.35]} />
          <meshStandardMaterial
            color={result.zombieHangDetected ? '#78350f' : '#1e3a5f'}
            emissive={result.zombieHangDetected ? '#f59e0b' : '#22d3ee'}
            emissiveIntensity={0.65}
          />
        </mesh>
        <Label3D
          position={[0, 0.95, 0]}
          text={result.strategy === 'bitmap-kick' ? '心跳位图 AND 门' : '⚠ 盲目定时器 ISR'}
          subtext={`Mask = 0b${result.observedMask.toString(2).padStart(3, '0')} / 0b111`}
          tone={result.zombieHangDetected ? 'amber' : 'cyan'}
          scale={0.74}
        />
      </group>

      {/* Right: Hardware Watchdog Timer Core */}
      <group position={[2.25, 0.25, 0]}>
        <mesh>
          <cylinderGeometry args={[0.62, 0.62, 0.5, 24]} />
          <meshStandardMaterial
            color={result.hardwareResetTriggered ? '#9f1239' : '#0f172a'}
            emissive={
              result.hardwareResetTriggered
                ? '#fb7185'
                : result.zombieHangDetected
                ? '#f59e0b'
                : '#10b981'
            }
            emissiveIntensity={1.0}
          />
        </mesh>
        <mesh ref={ringRef} position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.78, 0.04, 10, 32]} />
          <meshBasicMaterial
            color={result.hardwareResetTriggered ? '#fb7185' : '#22d3ee'}
          />
        </mesh>
        <Label3D
          position={[0, 1.05, 0]}
          text={
            result.hardwareResetTriggered
              ? '✓ 触发硬件复位救活'
              : result.zombieHangDetected
              ? '⚠ 假喂狗 · 僵尸死机!'
              : 'IWDG 看门狗守护中'
          }
          tone={
            result.hardwareResetTriggered
              ? 'emerald'
              : result.zombieHangDetected
              ? 'rose'
              : 'cyan'
          }
          scale={0.76}
        />
      </group>

      <WireFlow
        points={[
          [0.58, 0.25, 0],
          [1.6, 0.25, 0],
        ]}
        flowSpeed={result.watchdogKicked ? 0.85 : 0}
        particleColor={result.zombieHangDetected ? '#f59e0b' : '#22d3ee'}
        particleCount={result.watchdogKicked ? 8 : 0}
      />
    </group>
  );
}

interface MqttShadowSceneProps {
  useExponentialJitter: boolean;
  result: BackoffShadowResult;
}

/**
 * Slide 10: 3D Edge-to-Cloud Device Shadow & Reconnect Storm Stage
 */
export function MqttShadowScene({
  useExponentialJitter,
  result,
}: MqttShadowSceneProps) {
  const brokerRef = useRef<THREE.Mesh | null>(null);

  useFrame((state) => {
    if (brokerRef.current && result.brokerOverloaded) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 14) * 0.08;
      brokerRef.current.scale.setScalar(s);
    } else if (brokerRef.current) {
      brokerRef.current.scale.setScalar(1);
    }
  });

  return (
    <group position={[0, -0.1, 0]}>
      {/* Left: Edge Device Reported Twin + Local Flash Ring Buffer */}
      <group position={[-2.15, 0.25, 0]}>
        <mesh>
          <sphereGeometry args={[0.58, 24, 24]} />
          <meshStandardMaterial color="#0284c7" emissive="#22d3ee" emissiveIntensity={0.85} />
        </mesh>
        <Label3D
          position={[0, 1.05, 0]}
          text="Reported 物理实测态"
          subtext={`本地补传缓存 ${result.bufferedMessages} 帧`}
          tone="cyan"
          scale={0.76}
        />
      </group>

      {/* Center: MQTT 5.0 Broker Cluster */}
      <group position={[0, 0.25, 0]}>
        <mesh ref={brokerRef}>
          <boxGeometry args={[1.15, 1.15, 1.15]} />
          <meshStandardMaterial
            color={result.brokerOverloaded ? '#9f1239' : '#065f46'}
            emissive={result.brokerOverloaded ? '#fb7185' : '#10b981'}
            emissiveIntensity={result.brokerOverloaded ? 1.55 : 0.65}
          />
        </mesh>
        <Label3D
          position={[0, 1.15, 0]}
          text="MQTT 5.0 Broker"
          subtext={
            result.brokerOverloaded
              ? `💥 峰值 ${result.peakBucketLoad}/s 重连雪崩!`
              : `峰值 ${result.peakBucketLoad}/s · 平滑削峰`
          }
          tone={result.brokerOverloaded ? 'rose' : 'emerald'}
          scale={0.78}
        />
      </group>

      {/* Right: Cloud Desired Shadow Twin */}
      <group position={[2.15, 0.25, 0]}>
        <mesh>
          <sphereGeometry args={[0.58, 24, 24]} />
          <meshStandardMaterial color="#4f46e5" emissive="#818cf8" emissiveIntensity={0.85} />
        </mesh>
        <Label3D
          position={[0, 1.05, 0]}
          text="Desired 云端期望态"
          subtext={useExponentialJitter ? '指数退避 + Full Jitter' : '固定 2s 同步重连'}
          tone="indigo"
          scale={0.76}
        />
      </group>

      <WireFlow
        points={[
          [-1.55, 0.35, 0.2],
          [-0.6, 0.35, 0.2],
        ]}
        flowSpeed={result.brokerOverloaded ? 1.8 : 0.6}
        particleColor={result.brokerOverloaded ? '#fb7185' : '#22d3ee'}
        particleCount={result.brokerOverloaded ? 18 : 8}
      />
      <WireFlow
        points={[
          [0.6, 0.15, -0.2],
          [1.55, 0.15, -0.2],
        ]}
        flowSpeed={0.55}
        particleColor="#818cf8"
        particleCount={8}
      />
    </group>
  );
}

interface LtlVerificationSceneProps {
  result: LtlVerificationResult;
}

/**
 * Slide 11: 3D Reachable State-Space Lattice with Safety Invariant Shield vs Counterexample Path
 */
export function LtlVerificationScene({ result }: LtlVerificationSceneProps) {
  const violated = !result.safetySatisfied;

  const safeNodes: Array<{ label: string; pos: [number, number, number] }> = [
    { label: 'IDLE (Closed)', pos: [-1.9, 0.1, 0.9] },
    { label: 'LOCK_CHK', pos: [-0.4, 0.35, 0.9] },
    { label: 'MOVE_UP (Closed)', pos: [1.3, 0.65, 0.9] },
    { label: 'OPEN_F1 (Idle)', pos: [-1.1, 0.1, -0.95] },
  ];

  return (
    <group position={[0, -0.2, 0]}>
      {/* Safe Reachable Domain Nodes */}
      {safeNodes.map((n, idx) => (
        <group key={idx} position={n.pos}>
          <mesh>
            <sphereGeometry args={[0.32, 20, 20]} />
            <meshStandardMaterial color="#065f46" emissive="#10b981" emissiveIntensity={0.85} />
          </mesh>
          <Label3D position={[0, 0.56, 0]} text={n.label} tone="emerald" scale={0.68} />
        </group>
      ))}

      {/* Safe Transitions */}
      <WireFlow
        points={[
          [-1.9, 0.1, 0.9],
          [-0.4, 0.35, 0.9],
          [1.3, 0.65, 0.9],
        ]}
        flowSpeed={0.5}
        particleColor="#10b981"
        particleCount={12}
      />

      {/* Forbidden Unsafe State: (DoorOpen ∧ DriveMoving) */}
      <group position={[1.45, 0.55, -0.95]}>
        <mesh>
          <octahedronGeometry args={[0.45]} />
          <meshStandardMaterial
            color="#881337"
            emissive="#fb7185"
            emissiveIntensity={violated ? 2.2 : 0.45}
          />
        </mesh>
        <Label3D
          position={[0, 0.85, 0]}
          text="禁止态: Moving ∧ DoorOpen"
          subtext={violated ? '💥 t2 反例击穿!' : '不可达 (形式化安全 ✓)'}
          tone="rose"
          scale={0.76}
        />
      </group>

      {/* Safety Invariant Shield Wall (present when interlock holds) */}
      {!violated ? (
        <group position={[0.2, 0.35, -0.95]}>
          <mesh>
            <boxGeometry args={[0.1, 1.45, 1.35]} />
            <meshPhysicalMaterial
              color="#22d3ee"
              emissive="#22d3ee"
              emissiveIntensity={0.7}
              transparent
              opacity={0.38}
              depthWrite={false}
            />
          </mesh>
          <Label3D
            position={[0, 1.05, 0]}
            text="硬件联锁不变量屏障"
            tone="cyan"
            scale={0.72}
          />
        </group>
      ) : (
        /* Glowing Crimson Counterexample Trace penetrating into Forbidden State */
        <WireFlow
          points={[
            [-1.1, 0.1, -0.95],
            [0.2, 0.35, -0.95],
            [1.45, 0.55, -0.95],
          ]}
          flowSpeed={1.25}
          wireColor="#9f1239"
          particleColor="#fb7185"
          particleCount={14}
        />
      )}
    </group>
  );
}
