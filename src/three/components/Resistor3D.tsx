import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getResistorColorBands } from '../../engine/circuitPhysics';
import { Label3D } from './Label3D';

interface Resistor3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  ohms: number;
  heatRatio?: number; // > 1 triggers thermal red glow
  label?: string;
  sublabel?: string;
  scale?: number;
}

export function Resistor3D({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  ohms,
  heatRatio = 0,
  label,
  sublabel,
  scale = 1,
}: Resistor3DProps) {
  const bands = useMemo(() => getResistorColorBands(ohms), [ohms]);
  const haloRef = useRef<THREE.Mesh | null>(null);
  const isHot = heatRatio > 1;
  const clampedGlow = Math.min(1.6, Math.max(0, (heatRatio - 0.5) * 1.1));

  useFrame((state) => {
    if (haloRef.current && isHot) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 10) * 0.14;
      haloRef.current.scale.set(pulse, pulse, pulse);
    }
  });

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Metallic axial leads */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 2.2, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Ceramic body */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.24, 0.24, 1.15, 24]} />
        <meshStandardMaterial
          color={isHot ? '#b45309' : '#d6c19f'}
          emissive={isHot ? '#ef4444' : '#000000'}
          emissiveIntensity={clampedGlow}
          roughness={0.45}
          metalness={0.1}
        />
      </mesh>

      {/* End caps */}
      {[-0.56, 0.56].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.28, 0.28, 0.18, 24]} />
          <meshStandardMaterial
            color={isHot ? '#991b1b' : '#c7b08a'}
            emissive={isHot ? '#dc2626' : '#000000'}
            emissiveIntensity={clampedGlow * 0.8}
            roughness={0.4}
          />
        </mesh>
      ))}

      {/* Standard 4 IEC color bands */}
      {[-0.32, -0.12, 0.08, 0.34].map((x, idx) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.248, 0.248, 0.095, 24]} />
          <meshStandardMaterial color={bands[idx]} roughness={0.3} metalness={idx === 3 ? 0.65 : 0.15} />
        </mesh>
      ))}

      {/* Thermal danger halo when exceeding power rating */}
      {isHot && (
        <mesh ref={haloRef} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.38, 0.38, 1.35, 20]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.22} depthWrite={false} />
        </mesh>
      )}

      {label && (
        <Label3D
          position={[0, 0.72, 0]}
          text={label}
          subtext={sublabel}
          tone={isHot ? 'rose' : 'cyan'}
          scale={0.85}
        />
      )}
    </group>
  );
}
