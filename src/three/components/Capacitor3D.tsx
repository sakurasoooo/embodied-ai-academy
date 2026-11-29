import { Label3D } from './Label3D';

interface Capacitor3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  /** Normalized charge level 0..1 */
  chargeRatio: number;
  label?: string;
  sublabel?: string;
}

export function Capacitor3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  chargeRatio,
  label,
  sublabel,
}: Capacitor3DProps) {
  const clamped = Math.max(0, Math.min(1, chargeRatio));

  return (
    <group position={position} rotation={rotation}>
      {/* Leads */}
      <mesh position={[-0.75, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 0.9, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0.75, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 0.9, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* Translucent glass cylinder shell */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.56, 0.56, 0.95, 28]} />
        <meshPhysicalMaterial
          color="#1e293b"
          transparent
          opacity={0.26}
          roughness={0.15}
          metalness={0.1}
          depthWrite={false}
        />
      </mesh>

      {/* Positive Plate */}
      <mesh position={[-0.24, 0, 0]}>
        <boxGeometry args={[0.08, 0.84, 0.84]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#f59e0b"
          emissiveIntensity={0.25 + clamped * 1.4}
          metalness={0.6}
          roughness={0.25}
        />
      </mesh>

      {/* Negative Plate */}
      <mesh position={[0.24, 0, 0]}>
        <boxGeometry args={[0.08, 0.84, 0.84]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#22d3ee"
          emissiveIntensity={0.25 + clamped * 1.4}
          metalness={0.6}
          roughness={0.25}
        />
      </mesh>

      {/* Electric Field Dielectric Glow */}
      <mesh position={[0, 0, 0]} scale={[1, Math.max(0.08, clamped), Math.max(0.08, clamped)]}>
        <boxGeometry args={[0.38, 0.72, 0.72]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#22d3ee"
          emissiveIntensity={clamped * 1.8}
          transparent
          opacity={0.15 + clamped * 0.45}
          depthWrite={false}
        />
      </mesh>

      {label && (
        <Label3D
          position={[0, 0.92, 0]}
          text={label}
          subtext={sublabel}
          tone="cyan"
          scale={0.85}
        />
      )}
    </group>
  );
}
