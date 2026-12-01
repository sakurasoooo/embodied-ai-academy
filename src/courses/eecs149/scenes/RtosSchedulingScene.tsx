import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WireFlow } from '../../../three/components/WireFlow';
import { Label3D } from '../../../three/components/Label3D';
import type {
  PeriodicTaskSpec,
  PriorityInversionResult,
  RealTimeScheduleResult,
} from '../../../engine/cpsEngine';

interface RmsEdfSceneProps {
  tasks: PeriodicTaskSpec[];
  schedule: RealTimeScheduleResult;
}

/**
 * Slide 5: 3D CPU Core + 3 Periodic Task Utilization Towers
 */
export function RmsEdfScene({ tasks, schedule }: RmsEdfSceneProps) {
  const cpuRingRef = useRef<THREE.Mesh | null>(null);

  useFrame((_, delta) => {
    if (cpuRingRef.current) {
      cpuRingRef.current.rotation.z += delta * (schedule.schedulable ? 1.4 : 0.4);
    }
  });

  const positions: [number, number, number][] = [
    [-2.0, 0, -0.4],
    [0.0, 0, -0.9],
    [2.0, 0, -0.4],
  ];

  return (
    <group position={[0, -0.35, 0]}>
      {/* Front-Center Single-Core RTOS CPU Pedestal */}
      <group position={[0, 0.15, 1.35]}>
        <mesh>
          <cylinderGeometry args={[0.92, 1.05, 0.36, 32]} />
          <meshStandardMaterial
            color={schedule.schedulable ? '#0f233b' : '#4c0519'}
            emissive={schedule.schedulable ? '#10b981' : '#fb7185'}
            emissiveIntensity={schedule.schedulable ? 0.55 : 1.15}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>
        <mesh ref={cpuRingRef} position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.76, 0.04, 12, 36]} />
          <meshBasicMaterial color={schedule.schedulable ? '#34d399' : '#fb7185'} />
        </mesh>
        <Label3D
          position={[0, 0.92, 0]}
          text={`${schedule.policy} 调度器 · U = ${(schedule.totalUtilization * 100).toFixed(1)}%`}
          subtext={
            schedule.schedulable
              ? '零截止期错失 (Schedulable ✓)'
              : `错失 ${schedule.deadlineMissCount} 次截止期 (MISS!)`
          }
          tone={schedule.schedulable ? 'emerald' : 'rose'}
          scale={0.82}
        />
      </group>

      {/* Periodic Task Towers */}
      {tasks.map((task, idx) => {
        const util = task.wcetMs / Math.max(1, task.periodMs);
        const h = Math.max(0.45, util * 3.2);
        const [x, , z] = positions[idx];
        const missed = schedule.slots.some((s) => s.deadlineMissTaskIds.includes(task.id));
        return (
          <group key={task.id} position={[x, 0, z]}>
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[0.72, h, 0.72]} />
              <meshStandardMaterial
                color={task.color}
                emissive={missed ? '#fb7185' : task.color}
                emissiveIntensity={missed ? 1.5 : 0.55}
                roughness={0.3}
              />
            </mesh>
            <Label3D
              position={[0, h + 0.45, 0]}
              text={`${task.id} ${task.name}`}
              subtext={`C=${task.wcetMs}ms / T=${task.periodMs}ms`}
              tone={missed ? 'rose' : idx === 0 ? 'cyan' : idx === 1 ? 'amber' : 'emerald'}
              scale={0.74}
            />
            <WireFlow
              points={[
                [0, 0.25, 0.36],
                [-x * 0.6, 0.25, 1.35 - z - 0.5],
              ]}
              flowSpeed={missed ? 0.15 : 0.65}
              particleColor={missed ? '#fb7185' : task.color}
              particleCount={8}
            />
          </group>
        );
      })}
    </group>
  );
}

interface PriorityInversionSceneProps {
  result: PriorityInversionResult;
}

/**
 * Slide 6: 3D Mutex Arena visualizing Priority Inversion vs Priority Inheritance Boost
 */
export function PriorityInversionScene({ result }: PriorityInversionSceneProps) {
  const crystalRef = useRef<THREE.Mesh | null>(null);
  const boostAuraRef = useRef<THREE.Mesh | null>(null);
  const pip = result.inheritanceEnabled;

  useFrame((state, delta) => {
    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * 1.2;
      crystalRef.current.position.y = 0.75 + Math.sin(state.clock.elapsedTime * 2.2) * 0.08;
    }
    if (boostAuraRef.current && pip) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 5) * 0.08;
      boostAuraRef.current.scale.set(s, 1, s);
    }
  });

  return (
    <group position={[0, -0.3, 0]}>
      {/* Central Shared Bus Mutex Crystal */}
      <mesh ref={crystalRef} position={[0, 0.75, 0]}>
        <octahedronGeometry args={[0.46]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#fbbf24"
          emissiveIntensity={1.5}
          metalness={0.35}
          roughness={0.2}
        />
      </mesh>
      <Label3D
        position={[0, 1.62, 0]}
        text="共享总线 Mutex 互斥锁"
        subtext={pip ? '已启用优先级继承 (PIP)' : '普通锁：触发无界优先级反转!'}
        tone={pip ? 'emerald' : 'rose'}
        scale={0.82}
      />

      {/* High-Priority Task T_H (Left) */}
      <group position={[-2.2, 0.35, 0.35]}>
        <mesh>
          <cylinderGeometry args={[0.48, 0.52, 1.35, 24]} />
          <meshStandardMaterial
            color={pip ? '#0284c7' : '#881337'}
            emissive={pip ? '#22d3ee' : '#fb7185'}
            emissiveIntensity={0.85}
          />
        </mesh>
        <Label3D
          position={[0, 1.15, 0]}
          text="T_H 高优控制 (Prio 3)"
          subtext={
            pip
              ? `t=${result.thCompletionTick} 完成 ≤ 截止 t=${result.thDeadlineTick}`
              : `被阻塞 ${result.thBlockedTicks} 拍 · 超时失败!`
          }
          tone={pip ? 'cyan' : 'rose'}
          scale={0.76}
        />
      </group>

      {/* Medium-Priority Task T_M (Back-Center) */}
      <group position={[0, 0.2, -1.6]}>
        <mesh>
          <cylinderGeometry args={[0.45, 0.48, 0.95, 24]} />
          <meshStandardMaterial
            color={pip ? '#334155' : '#b45309'}
            emissive={pip ? '#475569' : '#f59e0b'}
            emissiveIntensity={pip ? 0.2 : 1.05}
          />
        </mesh>
        <Label3D
          position={[0, 0.95, 0]}
          text="T_M 中优日志 (Prio 2)"
          subtext={pip ? '无法插队，等待释放' : '⚠ 抢占 T_L 霸占 CPU!'}
          tone={pip ? 'slate' : 'amber'}
          scale={0.74}
        />
      </group>

      {/* Low-Priority Task T_L (Right, holds Mutex, gets boosted in PIP mode!) */}
      <group position={[2.2, pip ? 0.52 : 0.12, 0.35]}>
        <mesh>
          <cylinderGeometry args={[0.48, 0.52, pip ? 1.35 : 0.72, 24]} />
          <meshStandardMaterial
            color="#047857"
            emissive={pip ? '#fbbf24' : '#10b981'}
            emissiveIntensity={pip ? 1.15 : 0.45}
          />
        </mesh>
        {pip && (
          <mesh ref={boostAuraRef} position={[0, 0, 0]}>
            <cylinderGeometry args={[0.66, 0.66, 1.42, 24, 1, true]} />
            <meshBasicMaterial
              color="#fef08a"
              transparent
              opacity={0.28}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
        <Label3D
          position={[0, pip ? 1.15 : 0.85, 0]}
          text={pip ? 'T_L 临时继承 Prio 3 ↑' : 'T_L 持锁低优 (Prio 1)'}
          subtext={pip ? '极速释锁唤醒 T_H' : '被 T_M 抢占无法释锁'}
          tone={pip ? 'amber' : 'emerald'}
          scale={0.76}
        />
      </group>

      {/* Mutex Ownership & Wait Links */}
      <WireFlow
        points={[
          [1.65, 0.5, 0.3],
          [0.45, 0.75, 0],
        ]}
        flowSpeed={pip ? 0.95 : 0.18}
        particleColor="#f59e0b"
        particleCount={8}
      />
      <WireFlow
        points={[
          [-0.45, 0.75, 0],
          [-1.65, 0.5, 0.3],
        ]}
        flowSpeed={pip ? 0.95 : 0.05}
        particleColor={pip ? '#22d3ee' : '#fb7185'}
        particleCount={8}
      />
    </group>
  );
}
