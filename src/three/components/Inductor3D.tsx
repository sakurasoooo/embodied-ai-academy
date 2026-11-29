import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Label3D } from './Label3D';

interface Inductor3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  /** Magnetic field strength 0..1 proportional to coil current */
  fluxRatio: number;
  /** Inductive spike danger glow 0..1 */
  spikeGlow?: number;
  label?: string;
  sublabel?: string;
}

export function Inductor3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  fluxRatio,
  spikeGlow = 0,
  label,
  sublabel,
}: Inductor3DProps) {
  const fieldGroupRef = useRef<THREE.Group | null>(null);
  const clampedFlux = Math.max(0, Math.min(1, fluxRatio));

  const helixGeometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const turns = 6;
    const samples = 120;
    const length = 1.45;
    const radius = 0.28;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const angle = t * turns * Math.PI * 2;
      const x = -length / 2 + t * length;
      const y = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 120, 0.048, 10, false);
  }, []);

  useFrame((state) => {
    if (fieldGroupRef.current) {
      const shimmer = 1 + Math.sin(state.clock.elapsedTime * 5) * 0.04;
      const scale = (0.35 + clampedFlux * 0.95) * shimmer;
      fieldGroupRef.current.scale.set(1, scale, scale);
    }
  });

  return (
    <group position={position} rotation={rotation}>
      {/* Ferrite magnetic core */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.16, 0.16, 1.6, 18]} />
        <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.6} />
      </mesh>

      {/* Copper winding helix */}
      <mesh geometry={helixGeometry}>
        <meshStandardMaterial
          color="#d97706"
          emissive={spikeGlow > 0.1 ? '#fb7185' : '#f59e0b'}
          emissiveIntensity={spikeGlow > 0.1 ? spikeGlow * 2.2 : clampedFlux * 0.65}
          metalness={0.85}
          roughness={0.22}
        />
      </mesh>

      {/* Dynamic magnetic flux torus rings */}
      <group ref={fieldGroupRef}>
        {[-0.4, 0, 0.4].map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.56, 0.022, 10, 32]} />
            <meshBasicMaterial
              color={spikeGlow > 0.15 ? '#fb7185' : '#38bdf8'}
              transparent
              opacity={Math.max(0.08, clampedFlux * 0.55 + spikeGlow * 0.5)}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {label && (
        <Label3D
          position={[0, 0.96, 0]}
          text={label}
          subtext={sublabel}
          tone={spikeGlow > 0.2 ? 'rose' : 'amber'}
          scale={0.86}
        />
      )}
    </group>
  );
}
