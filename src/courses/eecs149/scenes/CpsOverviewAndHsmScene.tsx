import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WireFlow } from '../../../three/components/WireFlow';
import { Label3D } from '../../../three/components/Label3D';
import type { DoorHsmSnapshot, DoorHsmState } from '../../../engine/cpsEngine';

export type CpsPillar = 'all' | 'eecs149' | 'rtos' | 'cmu649';

interface CpsOverviewSceneProps {
  pillar: CpsPillar;
  onSelectPillar?: (p: CpsPillar) => void;
}

/**
 * Slide 1: Closed-Loop Cyber-Physical System 3D Stage
 * Connects Physical Plant (Robot + Shaft Node) <-> Embedded Compute Core <-> Distributed Bus.
 */
export function CpsOverviewScene({ pillar, onSelectPillar }: CpsOverviewSceneProps) {
  const coreRef = useRef<THREE.Mesh | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);

  useFrame((state, delta) => {
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.65;
      coreRef.current.position.y = 0.85 + Math.sin(state.clock.elapsedTime * 1.5) * 0.08;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.9;
    }
  });

  const is149 = pillar === 'all' || pillar === 'eecs149';
  const isRtos = pillar === 'all' || pillar === 'rtos';
  const is649 = pillar === 'all' || pillar === 'cmu649';

  return (
    <group position={[0, -0.25, 0]}>
      {/* Left: Physical Plant (Mobile Robot + Actuator Platform) */}
      <group
        position={[-2.15, 0.15, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectPillar?.('eecs149');
        }}
      >
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[1.55, 0.72, 1.2]} />
          <meshStandardMaterial
            color="#0e7490"
            emissive="#22d3ee"
            emissiveIntensity={is149 ? 0.85 : 0.1}
            roughness={0.35}
          />
        </mesh>
        {/* Wheels */}
        {[-0.5, 0.5].map((x) =>
          [-0.68, 0.68].map((z) => (
            <mesh key={`${x}-${z}`} position={[x, -0.18, z]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.24, 0.24, 0.16, 18]} />
              <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
            </mesh>
          ))
        )}
        <Label3D
          position={[0, 1.25, 0]}
          text="EECS 149 · 物理动力学 & HSM"
          tone="cyan"
          scale={0.8}
        />
      </group>

      {/* Center-Top: Floating RTOS Real-Time Compute Core */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectPillar?.('rtos');
        }}
      >
        <mesh ref={coreRef} position={[0, 0.85, 0]}>
          <octahedronGeometry args={[0.62]} />
          <meshStandardMaterial
            color="#d97706"
            emissive="#f59e0b"
            emissiveIntensity={isRtos ? 1.15 : 0.12}
            metalness={0.45}
            roughness={0.25}
          />
        </mesh>
        <mesh ref={ringRef} position={[0, 0.85, 0]} rotation={[Math.PI / 2.2, 0.2, 0]}>
          <torusGeometry args={[0.92, 0.035, 12, 42]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={isRtos ? 0.8 : 0.15} />
        </mesh>
        <Label3D
          position={[0, 2.02, 0]}
          text="RTOS · RMS/EDF & 优先级继承"
          tone="amber"
          scale={0.8}
        />
      </group>

      {/* Right: Distributed CAN & Fault-Tolerant Cluster Node */}
      <group
        position={[2.15, 0.25, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectPillar?.('cmu649');
        }}
      >
        {[
          [0, 0.55, 0],
          [0, -0.1, 0.45],
          [0, -0.1, -0.45],
        ].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]}>
            <boxGeometry args={[0.85, 0.36, 0.58]} />
            <meshStandardMaterial
              color="#047857"
              emissive="#10b981"
              emissiveIntensity={is649 ? 0.9 : 0.1}
              roughness={0.35}
            />
          </mesh>
        ))}
        <Label3D
          position={[0, 1.35, 0]}
          text="CMU 18-649 · CAN 仲裁 & 看门狗"
          tone="emerald"
          scale={0.8}
        />
      </group>

      {/* Closed-loop Sensing & Actuation Flows */}
      <WireFlow
        points={[
          [-1.35, 0.55, 0.25],
          [-0.45, 0.95, 0.25],
          [1.55, 0.65, 0.25],
        ]}
        flowSpeed={0.55}
        particleColor="#22d3ee"
        particleCount={14}
      />
      <WireFlow
        points={[
          [1.55, 0.1, -0.25],
          [0, -0.3, -0.25],
          [-1.35, 0.15, -0.25],
        ]}
        flowSpeed={0.55}
        particleColor="#10b981"
        particleCount={14}
      />
    </group>
  );
}

interface HsmStatechartSceneProps {
  snapshot: DoorHsmSnapshot;
}

/**
 * Slide 2: 3D Hierarchical Statechart + Physical Animated Twin Cabin Doors
 */
export function HsmStatechartScene({ snapshot }: HsmStatechartSceneProps) {
  const leftDoorRef = useRef<THREE.Mesh | null>(null);
  const rightDoorRef = useRef<THREE.Mesh | null>(null);

  useFrame((_, delta) => {
    const targetOffset = 0.32 + snapshot.doorOpeningRatio * 0.52;
    if (leftDoorRef.current) {
      leftDoorRef.current.position.x = THREE.MathUtils.lerp(
        leftDoorRef.current.position.x,
        -targetOffset,
        Math.min(1, delta * 7)
      );
    }
    if (rightDoorRef.current) {
      rightDoorRef.current.position.x = THREE.MathUtils.lerp(
        rightDoorRef.current.position.x,
        targetOffset,
        Math.min(1, delta * 7)
      );
    }
  });

  const normalStates: Array<{ id: DoorHsmState; label: string; pos: [number, number, number] }> = [
    { id: 'CLOSED', label: 'CLOSED', pos: [-1.85, 0.25, 0.6] },
    { id: 'OPENING', label: 'OPENING', pos: [-0.65, 0.85, 0.6] },
    { id: 'OPEN_DWELL', label: 'OPEN_DWELL', pos: [0.65, 0.85, 0.6] },
    { id: 'CLOSING', label: 'CLOSING', pos: [0.65, -0.25, 0.6] },
    { id: 'SAFE_REOPEN', label: 'REOPEN', pos: [-0.65, -0.25, 0.6] },
  ];

  const isEmergency = snapshot.state === 'EMERGENCY_HOLD';

  return (
    <group position={[0, -0.15, 0]}>
      {/* Back: Physical Twin Cabin Door Model */}
      <group position={[0, 0.45, -1.55]}>
        {/* Outer Shaft Door Frame */}
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[2.1, 0.14, 0.28]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>
        {[-1.0, 1.0].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <boxGeometry args={[0.14, 1.85, 0.28]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}
        {/* Sliding Left & Right Doors */}
        <mesh ref={leftDoorRef} position={[-0.32, 0, 0]}>
          <boxGeometry args={[0.62, 1.72, 0.1]} />
          <meshStandardMaterial
            color={isEmergency ? '#9f1239' : '#1e3a5f'}
            emissive={isEmergency ? '#fb7185' : '#0ea5e9'}
            emissiveIntensity={0.35}
            metalness={0.6}
            roughness={0.28}
          />
        </mesh>
        <mesh ref={rightDoorRef} position={[0.32, 0, 0]}>
          <boxGeometry args={[0.62, 1.72, 0.1]} />
          <meshStandardMaterial
            color={isEmergency ? '#9f1239' : '#1e3a5f'}
            emissive={isEmergency ? '#fb7185' : '#0ea5e9'}
            emissiveIntensity={0.35}
            metalness={0.6}
            roughness={0.28}
          />
        </mesh>
        <Label3D
          position={[0, 1.38, 0]}
          text={snapshot.motionInhibited ? '物理门机 · 牵引联锁禁止运行' : '门锁闭合 · 允许运行'}
          tone={isEmergency ? 'rose' : snapshot.motionInhibited ? 'amber' : 'emerald'}
          scale={0.78}
        />
      </group>

      {/* Translucent Superstate Container Box enclosing normal states */}
      <mesh position={[-0.45, 0.3, 0.6]}>
        <boxGeometry args={[3.7, 1.9, 0.45]} />
        <meshPhysicalMaterial
          color="#0ea5e9"
          transparent
          opacity={isEmergency ? 0.08 : 0.16}
          roughness={0.15}
          depthWrite={false}
        />
      </mesh>
      <Label3D
        position={[-1.4, 1.48, 0.6]}
        text="Normal Superstate（正常业务超状态）"
        tone="cyan"
        scale={0.72}
      />

      {/* Individual Substate Nodes */}
      {normalStates.map((st) => {
        const active = snapshot.state === st.id;
        return (
          <group key={st.id} position={st.pos}>
            <mesh>
              <cylinderGeometry args={[0.32, 0.32, 0.22, 24]} />
              <meshStandardMaterial
                color={active ? '#06b6d4' : '#1e293b'}
                emissive={active ? '#22d3ee' : '#000000'}
                emissiveIntensity={active ? 1.7 : 0}
                roughness={0.3}
              />
            </mesh>
            <Label3D
              position={[0, 0.42, 0]}
              text={st.label}
              tone={active ? 'cyan' : 'slate'}
              scale={0.64}
            />
          </group>
        );
      })}

      {/* Elevated Superstate Emergency Preemption Node */}
      <group position={[2.45, 0.5, 0.6]}>
        <mesh>
          <octahedronGeometry args={[0.42]} />
          <meshStandardMaterial
            color={isEmergency ? '#e11d48' : '#450a0a'}
            emissive="#fb7185"
            emissiveIntensity={isEmergency ? 2.1 : 0.28}
          />
        </mesh>
        <Label3D
          position={[0, 0.78, 0]}
          text="EMERGENCY_HOLD"
          subtext="超状态一键抢占"
          tone="rose"
          scale={0.74}
        />
      </group>

      {/* Superstate Preemption Arc */}
      <WireFlow
        points={[
          [1.4, 0.5, 0.6],
          [2.05, 0.5, 0.6],
        ]}
        flowSpeed={isEmergency ? 1.1 : 0.18}
        wireColor="#881337"
        particleColor="#fb7185"
        particleCount={isEmergency ? 10 : 4}
      />
    </group>
  );
}
