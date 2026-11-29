import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Label3D } from './Label3D';

export type RobotSubsystem = 'all' | '201' | '202' | '203';

interface MobileRobotCutaway3DProps {
  highlight: RobotSubsystem;
  onSelectSubsystem?: (sub: RobotSubsystem) => void;
}

/**
 * Stylized low-poly cutaway Autonomous Mobile Robot (AMR).
 * Maps OSU ENGR 201 (DC Power & Isolation), 202 (LiDAR/Sensor Filtering),
 * and 203 (Motor Drive & Bus Transients) to real hardware inside the chassis.
 */
export function MobileRobotCutaway3D({
  highlight,
  onSelectSubsystem,
}: MobileRobotCutaway3DProps) {
  const lidarRef = useRef<THREE.Mesh | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);

  useFrame((state, delta) => {
    if (lidarRef.current) {
      lidarRef.current.rotation.y += delta * 4.2;
    }
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.3) * 0.06 - 0.15;
    }
  });

  const is201 = highlight === 'all' || highlight === '201';
  const is202 = highlight === 'all' || highlight === '202';
  const is203 = highlight === 'all' || highlight === '203';

  return (
    <group ref={groupRef}>
      {/* Translucent Outer Chassis Shell */}
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[2.6, 1.55, 1.85]} />
        <meshPhysicalMaterial
          color="#1e293b"
          transparent
          opacity={0.22}
          roughness={0.2}
          metalness={0.35}
          depthWrite={false}
        />
      </mesh>
      {/* Chassis Lower Aluminum Frame */}
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[2.75, 0.22, 1.95]} />
        <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.35} />
      </mesh>

      {/* === ENGR 201: 24V Battery Pack + Isolated Power / I/O Interface === */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectSubsystem?.('201');
        }}
      >
        <mesh position={[-0.65, 0.28, 0]}>
          <boxGeometry args={[1.05, 0.52, 1.3]} />
          <meshStandardMaterial
            color="#d97706"
            emissive="#f59e0b"
            emissiveIntensity={is201 ? 0.95 : 0.08}
            roughness={0.35}
          />
        </mesh>
        {/* Side Isolated Relay / I/O Interface Module */}
        <mesh position={[0.05, 0.95, 0.62]}>
          <boxGeometry args={[0.95, 0.28, 0.44]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#f59e0b"
            emissiveIntensity={is201 ? 1.2 : 0.1}
          />
        </mesh>
      </group>

      {/* === ENGR 202: Spinning 360° LiDAR + Signal Filter & Compute Core === */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectSubsystem?.('202');
        }}
      >
        <mesh ref={lidarRef} position={[0.45, 1.78, 0]}>
          <cylinderGeometry args={[0.38, 0.42, 0.38, 24]} />
          <meshStandardMaterial
            color="#0284c7"
            emissive="#22d3ee"
            emissiveIntensity={is202 ? 1.25 : 0.1}
            metalness={0.5}
            roughness={0.25}
          />
        </mesh>
        {/* LiDAR scan beam ring */}
        <mesh position={[0.45, 1.82, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.48, 0.56, 36]} />
          <meshBasicMaterial
            color="#22d3ee"
            transparent
            opacity={is202 ? 0.7 : 0.12}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Signal Conditioning / ROS2 Compute Core */}
        <mesh position={[0.62, 0.85, -0.18]}>
          <boxGeometry args={[0.95, 0.45, 0.95]} />
          <meshStandardMaterial
            color="#0e7490"
            emissive="#22d3ee"
            emissiveIntensity={is202 ? 0.85 : 0.08}
          />
        </mesh>
      </group>

      {/* === ENGR 203: Brushless Wheel Motors + RS-485/CAN Dynamic Bus === */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onSelectSubsystem?.('203');
        }}
      >
        {[
          [-0.85, -0.32, 1.12],
          [0.85, -0.32, 1.12],
          [-0.85, -0.32, -1.12],
          [0.85, -0.32, -1.12],
        ].map(([x, y, z], idx) => (
          <mesh key={idx} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.42, 0.42, 0.28, 24]} />
            <meshStandardMaterial
              color="#065f46"
              emissive="#10b981"
              emissiveIntensity={is203 ? 0.9 : 0.08}
              roughness={0.45}
            />
          </mesh>
        ))}
        {/* Motor Driver & CAN Bus Bar */}
        <mesh position={[0.62, 0.25, 0]}>
          <boxGeometry args={[0.92, 0.4, 1.25]} />
          <meshStandardMaterial
            color="#047857"
            emissive="#10b981"
            emissiveIntensity={is203 ? 1.1 : 0.1}
          />
        </mesh>
      </group>

      {/* Callout Tags */}
      {is201 && (
        <Label3D
          position={[-0.75, 0.88, 0.85]}
          text="ENGR 201 · 24V 配电 & 电气隔离"
          tone="amber"
          scale={0.8}
        />
      )}
      {is202 && (
        <Label3D
          position={[0.45, 2.38, 0]}
          text="ENGR 202 · LiDAR/运放滤波"
          tone="cyan"
          scale={0.8}
        />
      )}
      {is203 && (
        <Label3D
          position={[0.9, -0.05, 1.35]}
          text="ENGR 203 · 电机瞬态 & RS-485"
          tone="emerald"
          scale={0.8}
        />
      )}
    </group>
  );
}
