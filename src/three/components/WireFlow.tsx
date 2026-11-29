import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface WireFlowProps {
  points: [number, number, number][];
  /** Signed speed of charge particles along path. Positive = forward, 0 = stopped */
  flowSpeed?: number;
  /** Optional AC velocity multiplier function(elapsedTime) => signed speed */
  acSpeedFn?: (elapsed: number) => number;
  wireColor?: string;
  particleColor?: string;
  particleCount?: number;
  wireRadius?: number;
  particleRadius?: number;
}

export function WireFlow({
  points,
  flowSpeed = 0.25,
  acSpeedFn,
  wireColor = '#334155',
  particleColor = '#22d3ee',
  particleCount = 14,
  wireRadius = 0.045,
  particleRadius = 0.085,
}: WireFlowProps) {
  const instancedRef = useRef<THREE.InstancedMesh | null>(null);
  const phaseRef = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const pointVec = useMemo(() => new THREE.Vector3(), []);

  const curvePath = useMemo(() => {
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 0; i < points.length - 1; i++) {
      path.add(
        new THREE.LineCurve3(
          new THREE.Vector3(...points[i]),
          new THREE.Vector3(...points[i + 1])
        )
      );
    }
    return path;
  }, [points]);

  const tubeGeometry = useMemo(() => {
    return new THREE.TubeGeometry(curvePath, Math.max(24, points.length * 12), wireRadius, 10, false);
  }, [curvePath, points.length, wireRadius]);

  useFrame((state, delta) => {
    if (!instancedRef.current || particleCount <= 0) return;

    const currentSpeed = acSpeedFn ? acSpeedFn(state.clock.elapsedTime) : flowSpeed;
    phaseRef.current = (phaseRef.current + currentSpeed * delta) % 1;
    if (phaseRef.current < 0) phaseRef.current += 1;

    const isActive = Math.abs(currentSpeed) > 0.002;
    const scale = isActive ? 1 : 0.35;

    for (let i = 0; i < particleCount; i++) {
      let u = (i / particleCount + phaseRef.current) % 1;
      if (u < 0) u += 1;
      curvePath.getPointAt(u, pointVec);
      dummy.position.copy(pointVec);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      instancedRef.current.setMatrixAt(i, dummy.matrix);
    }
    instancedRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <mesh geometry={tubeGeometry}>
        <meshStandardMaterial color={wireColor} metalness={0.65} roughness={0.35} />
      </mesh>
      <instancedMesh ref={instancedRef} args={[undefined, undefined, particleCount]}>
        <sphereGeometry args={[particleRadius, 10, 10]} />
        <meshStandardMaterial
          color={particleColor}
          emissive={particleColor}
          emissiveIntensity={1.6}
          roughness={0.2}
        />
      </instancedMesh>
    </group>
  );
}
