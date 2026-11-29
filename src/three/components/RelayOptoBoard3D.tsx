import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Label3D } from './Label3D';

interface RelayOptoBoard3DProps {
  mcuPowered: boolean;
  commandActive: boolean;
  hasFlybackDiode?: boolean;
  spikeFlash?: number;
}

/**
 * 3D Galvanically Isolated Industrial I/O Control Board:
 * - Left: 24V Field Dry-Contact Load Loop (Isolated)
 * - Center: Milled PCB Isolation Barrier + Optical Coupler + Mechanical Relay
 * - Right: 3.3V STM32/ESP32 MCU Control Side
 */
export function RelayOptoBoard3D({
  mcuPowered,
  commandActive,
  hasFlybackDiode = true,
  spikeFlash = 0,
}: RelayOptoBoard3DProps) {
  const relayArmRef = useRef<THREE.Mesh | null>(null);
  const photonRef = useRef<THREE.Mesh | null>(null);
  const relayClosed = mcuPowered && commandActive;

  useFrame((state, delta) => {
    if (relayArmRef.current) {
      const targetRot = relayClosed ? 0.0 : 0.38;
      relayArmRef.current.rotation.z = THREE.MathUtils.lerp(
        relayArmRef.current.rotation.z,
        targetRot,
        Math.min(1, delta * 12)
      );
    }
    if (photonRef.current) {
      if (relayClosed) {
        const t = (state.clock.elapsedTime * 2.2) % 1;
        photonRef.current.position.x = THREE.MathUtils.lerp(0.32, -0.32, t);
        photonRef.current.visible = true;
      } else {
        photonRef.current.visible = false;
      }
    }
  });

  return (
    <group position={[0, -0.35, 0]}>
      {/* Left PCB: 24V Field Side */}
      <mesh position={[-1.75, 0, 0]}>
        <boxGeometry args={[2.8, 0.18, 2.7]} />
        <meshStandardMaterial color="#142b29" roughness={0.5} metalness={0.25} />
      </mesh>

      {/* Right PCB: 3.3V MCU Side */}
      <mesh position={[1.75, 0, 0]}>
        <boxGeometry args={[2.8, 0.18, 2.7]} />
        <meshStandardMaterial color="#0f233b" roughness={0.5} metalness={0.25} />
      </mesh>

      {/* Air-gap isolation barrier highlight */}
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[0.28, 0.05, 2.72]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#f59e0b"
          emissiveIntensity={0.45}
          transparent
          opacity={0.45}
        />
      </mesh>

      {/* Optocoupler IC straddling the isolation barrier */}
      <group position={[0, 0.28, 0.68]}>
        <mesh>
          <boxGeometry args={[0.92, 0.34, 0.56]} />
          <meshStandardMaterial color="#1e293b" transparent opacity={0.72} roughness={0.25} />
        </mesh>
        {/* IR LED emitter (MCU side) */}
        <mesh position={[0.25, 0, 0]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshStandardMaterial
            color={relayClosed ? '#fb7185' : '#475569'}
            emissive={relayClosed ? '#fb7185' : '#000000'}
            emissiveIntensity={relayClosed ? 2.0 : 0}
          />
        </mesh>
        {/* Phototransistor receiver (Field side) */}
        <mesh position={[-0.25, 0, 0]}>
          <boxGeometry args={[0.14, 0.18, 0.18]} />
          <meshStandardMaterial
            color={relayClosed ? '#10b981' : '#334155'}
            emissive={relayClosed ? '#10b981' : '#000000'}
            emissiveIntensity={relayClosed ? 1.5 : 0}
          />
        </mesh>
        {/* Animated photon across galvanic barrier */}
        <mesh ref={photonRef} position={[0, 0, 0]}>
          <sphereGeometry args={[0.06, 10, 10]} />
          <meshBasicMaterial color="#fda4af" />
        </mesh>
      </group>

      {/* Mechanical Relay Housing (Cutaway) */}
      <group position={[0, 0.45, -0.58]}>
        {/* Transparent cover */}
        <mesh>
          <boxGeometry args={[1.35, 0.72, 0.92]} />
          <meshPhysicalMaterial
            color="#0ea5e9"
            transparent
            opacity={0.18}
            roughness={0.1}
            depthWrite={false}
          />
        </mesh>
        {/* Relay Coil (MCU-side energized) */}
        <mesh position={[0.35, -0.05, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.46, 18]} />
          <meshStandardMaterial
            color="#d97706"
            emissive={spikeFlash > 0.1 ? '#fb7185' : relayClosed ? '#f59e0b' : '#000000'}
            emissiveIntensity={spikeFlash > 0.1 ? spikeFlash * 2.5 : relayClosed ? 0.9 : 0}
            metalness={0.75}
            roughness={0.25}
          />
        </mesh>
        {/* Movable Dry-Contact Arm (Field NO contact) */}
        <group position={[-0.45, -0.15, 0]}>
          <mesh ref={relayArmRef} position={[0.22, 0.15, 0]}>
            <boxGeometry args={[0.52, 0.06, 0.16]} />
            <meshStandardMaterial
              color={relayClosed ? '#10b981' : '#cbd5e1'}
              emissive={relayClosed ? '#10b981' : '#000000'}
              emissiveIntensity={relayClosed ? 1.2 : 0}
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
        </group>
        {/* Stationary Dry-Contact Pad */}
        <mesh position={[-0.08, 0.0, 0]}>
          <boxGeometry args={[0.14, 0.1, 0.22]} />
          <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* Pluggable Flyback Diode (1N4007) beside coil */}
      {hasFlybackDiode && (
        <group position={[1.1, 0.22, -0.58]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.1, 0.1, 0.44, 16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
          {/* Silver cathode band */}
          <mesh position={[-0.13, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.104, 0.104, 0.08, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* MCU Chip (STM32 / ESP32) */}
      <group position={[1.95, 0.24, 0.15]}>
        <mesh>
          <boxGeometry args={[1.05, 0.22, 1.05]} />
          <meshStandardMaterial
            color="#111827"
            emissive={mcuPowered ? '#0ea5e9' : '#000000'}
            emissiveIntensity={mcuPowered ? 0.3 : 0}
            roughness={0.35}
          />
        </mesh>
        {/* Power LED */}
        <mesh position={[0.35, 0.13, 0.35]}>
          <sphereGeometry args={[0.07, 10, 10]} />
          <meshStandardMaterial
            color={mcuPowered ? '#10b981' : '#334155'}
            emissive={mcuPowered ? '#10b981' : '#000000'}
            emissiveIntensity={mcuPowered ? 2.2 : 0}
          />
        </mesh>
      </group>

      {/* 24V Field Actuator Terminal Block */}
      <group position={[-2.05, 0.3, 0.1]}>
        <mesh>
          <boxGeometry args={[0.9, 0.42, 1.25]} />
          <meshStandardMaterial color="#15803d" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.26, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.12, 20]} />
          <meshStandardMaterial
            color={relayClosed ? '#f59e0b' : '#475569'}
            emissive={relayClosed ? '#f59e0b' : '#000000'}
            emissiveIntensity={relayClosed ? 1.5 : 0}
          />
        </mesh>
      </group>

      {/* Floating WebGL Labels (well inside frame, zero clipping) */}
      <Label3D
        position={[-1.85, 1.05, 0.2]}
        text="24V 工业负载端子"
        subtext="无源常开干接点隔离"
        tone="emerald"
        scale={0.82}
      />
      <Label3D
        position={[0, 1.48, 0]}
        text="电气隔离槽 (不共地)"
        subtext="光耦 + 机械继电器"
        tone="amber"
        scale={0.82}
      />
      <Label3D
        position={[1.85, 1.05, 0.2]}
        text={mcuPowered ? '3.3V 控制 MCU' : '3.3V MCU 已断电'}
        subtext={mcuPowered ? '正常在线运行' : '触点安全释放'}
        tone={mcuPowered ? 'cyan' : 'rose'}
        scale={0.82}
      />
    </group>
  );
}
