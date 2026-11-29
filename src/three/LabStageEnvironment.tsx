import { useEffect, useRef, type ComponentRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

interface LabStageEnvironmentProps {
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  resetCounter: number;
}

export function LabStageEnvironment({
  cameraPosition,
  cameraTarget,
  resetCounter,
}: LabStageEnvironmentProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();
  const isTransitioning = useRef(true);
  const desiredPos = useRef(new THREE.Vector3(...cameraPosition));
  const desiredTarget = useRef(new THREE.Vector3(...cameraTarget));

  useEffect(() => {
    desiredPos.current.set(...cameraPosition);
    desiredTarget.current.set(...cameraTarget);
    isTransitioning.current = true;
  }, [
    cameraPosition[0],
    cameraPosition[1],
    cameraPosition[2],
    cameraTarget[0],
    cameraTarget[1],
    cameraTarget[2],
    resetCounter,
  ]);

  useFrame((_, delta) => {
    if (!isTransitioning.current) return;
    const alpha = Math.min(1, delta * 5.5);
    camera.position.lerp(desiredPos.current, alpha);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget.current, alpha);
      controlsRef.current.update();
    }
    const posDone = camera.position.distanceTo(desiredPos.current) < 0.03;
    const targetDone =
      !controlsRef.current ||
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.03;
    if (posDone && targetDone) {
      isTransitioning.current = false;
    }
  });

  return (
    <>
      <color attach="background" args={['#060913']} />
      <fog attach="fog" args={['#060913', 14, 34]} />

      <ambientLight intensity={0.55} color="#cbd5e1" />
      <directionalLight position={[6, 10, 8]} intensity={1.35} color="#f8fafc" />
      <directionalLight position={[-7, 5, -5]} intensity={0.65} color="#22d3ee" />
      <pointLight position={[0, 4, 3]} intensity={0.75} color="#38bdf8" distance={15} />
      <pointLight position={[4, -2, -4]} intensity={0.4} color="#f59e0b" distance={12} />

      {/* Lab workbench base plane + subtle neon grid */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.65, 0]} receiveShadow>
        <circleGeometry args={[14, 64]} />
        <meshStandardMaterial color="#091022" roughness={0.85} metalness={0.25} />
      </mesh>
      <gridHelper args={[24, 32, '#1e3a5f', '#0f1d36']} position={[0, -1.64, 0]} />

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        minDistance={2.5}
        maxDistance={18}
        maxPolarAngle={Math.PI * 0.49}
        onStart={() => {
          isTransitioning.current = false;
        }}
      />
    </>
  );
}
