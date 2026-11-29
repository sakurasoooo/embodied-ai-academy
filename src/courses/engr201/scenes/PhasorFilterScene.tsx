import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { Resistor3D } from '../../../three/components/Resistor3D';
import { Capacitor3D } from '../../../three/components/Capacitor3D';
import { WireFlow } from '../../../three/components/WireFlow';
import { Label3D } from '../../../three/components/Label3D';
import type { PhasorElementMode, PhasorResult } from '../../../engine/circuitPhysics';

interface Phasor3DSceneProps {
  mode: PhasorElementMode;
  freqHz: number;
  phasor: PhasorResult;
}

/**
 * 3Blue1Brown-inspired 3D Rotating Complex Phasor projecting live time-domain
 * Voltage & Current sine waves along the +X axis.
 */
export function Phasor3DScene({ mode, freqHz, phasor }: Phasor3DSceneProps) {
  const vArrowRef = useRef<THREE.Group | null>(null);
  const iArrowRef = useRef<THREE.Group | null>(null);
  const vWaveRef = useRef<THREE.Line | null>(null);
  const iWaveRef = useRef<THREE.Line | null>(null);
  const vProjRef = useRef<THREE.Mesh | null>(null);
  const iProjRef = useRef<THREE.Mesh | null>(null);

  const wavePoints = 110;
  const circleX = -2.25;
  const waveStartX = -1.6;
  const waveLength = 4.6;
  const vRadius = 1.25;
  const iRadius = Math.min(1.05, Math.max(0.45, 0.72 + Math.log10(1 + phasor.currentPeakA * 8) * 0.25));

  const circlePoints = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let k = 0; k <= 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      pts.push([circleX, Math.sin(a) * vRadius, Math.cos(a) * vRadius]);
    }
    return pts;
  }, []);

  const { vGeo, iGeo, vMat, iMat } = useMemo(() => {
    const vg = new THREE.BufferGeometry();
    vg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wavePoints * 3), 3));
    const ig = new THREE.BufferGeometry();
    ig.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wavePoints * 3), 3));
    return {
      vGeo: vg,
      iGeo: ig,
      vMat: new THREE.LineBasicMaterial({ color: '#22d3ee' }),
      iMat: new THREE.LineBasicMaterial({ color: '#f59e0b' }),
    };
  }, []);

  const vLineObj = useMemo(() => new THREE.Line(vGeo, vMat), [vGeo, vMat]);
  const iLineObj = useMemo(() => new THREE.Line(iGeo, iMat), [iGeo, iMat]);

  useFrame((state) => {
    // Visual angular velocity mapped nicely from 10..120Hz -> 1.2..5.0 rad/s
    const visOmega = 1.0 + (freqHz / 120) * 3.8;
    const theta = state.clock.elapsedTime * visOmega;
    const phi = phasor.currentPhaseRad;

    if (vArrowRef.current) {
      vArrowRef.current.rotation.x = -theta;
    }
    if (iArrowRef.current) {
      iArrowRef.current.rotation.x = -(theta + phi);
    }

    const vTipY = Math.sin(theta) * vRadius;
    const vTipZ = Math.cos(theta) * vRadius;
    const iTipY = Math.sin(theta + phi) * iRadius;
    const iTipZ = Math.cos(theta + phi) * iRadius;

    if (vProjRef.current) {
      vProjRef.current.position.set((circleX + waveStartX) / 2, vTipY, vTipZ * 0.5);
    }
    if (iProjRef.current) {
      iProjRef.current.position.set((circleX + waveStartX) / 2, iTipY, iTipZ * 0.5);
    }

    const vPos = vGeo.attributes.position as THREE.BufferAttribute;
    const iPos = iGeo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < wavePoints; k++) {
      const u = k / (wavePoints - 1);
      const x = waveStartX + u * waveLength;
      const spatialPhase = u * Math.PI * 3.2;
      vPos.setXYZ(k, x, Math.sin(theta - spatialPhase) * vRadius, 0);
      iPos.setXYZ(k, x, Math.sin(theta + phi - spatialPhase) * iRadius, 0.08);
    }
    vPos.needsUpdate = true;
    iPos.needsUpdate = true;
  });

  const modeLabel =
    mode === 'R'
      ? '纯电阻 R：电流与电压同相 (0°)'
      : mode === 'L'
      ? '纯电感 L：电流滞后电压 90°'
      : '纯电容 C：电流超前电压 90°';

  return (
    <group position={[0, 0.1, 0]}>
      {/* Complex Plane Unit Circle */}
      <Line points={circlePoints} color="#334155" lineWidth={1.5} />
      <Line
        points={[
          [circleX, -1.5, 0],
          [circleX, 1.5, 0],
        ]}
        color="#475569"
        lineWidth={1}
      />
      <Line
        points={[
          [circleX, 0, -1.5],
          [circleX, 0, 1.5],
        ]}
        color="#475569"
        lineWidth={1}
      />
      {/* Time Axis */}
      <Line
        points={[
          [waveStartX, 0, 0],
          [waveStartX + waveLength, 0, 0],
        ]}
        color="#334155"
        lineWidth={1}
      />

      {/* Rotating Voltage Phasor Vector (Cyan) */}
      <group ref={vArrowRef} position={[circleX, 0, 0]}>
        <mesh position={[0, 0, vRadius / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, vRadius, 12]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.4} />
        </mesh>
        <mesh position={[0, 0, vRadius]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.1, 0.24, 14]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.8} />
        </mesh>
      </group>

      {/* Rotating Current Phasor Vector (Amber) */}
      <group ref={iArrowRef} position={[circleX, 0, 0]}>
        <mesh position={[0, 0, iRadius / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.036, 0.036, iRadius, 12]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={1.4} />
        </mesh>
        <mesh position={[0, 0, iRadius]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.095, 0.22, 14]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={1.8} />
        </mesh>
      </group>

      {/* Live Projection Beads */}
      <mesh ref={vProjRef}>
        <sphereGeometry args={[0.06, 10, 10]} />
        <meshBasicMaterial color="#22d3ee" />
      </mesh>
      <mesh ref={iProjRef}>
        <sphereGeometry args={[0.06, 10, 10]} />
        <meshBasicMaterial color="#f59e0b" />
      </mesh>

      {/* Projected 3D Time-Domain Sine Waves */}
      <primitive ref={vWaveRef} object={vLineObj} />
      <primitive ref={iWaveRef} object={iLineObj} />

      <Label3D
        position={[circleX, 1.85, 0]}
        text="复平面相量圆 (Re / j·Im)"
        tone="cyan"
        scale={0.82}
      />
      <Label3D
        position={[1.55, 1.65, 0]}
        text={modeLabel}
        tone="amber"
        scale={0.84}
      />
    </group>
  );
}

interface RcFilter3DSceneProps {
  mode: 'lowpass' | 'highpass';
  rOhm: number;
  cMicroF: number;
  cutoffHz: number;
}

export function RcFilter3DScene({ mode, rOhm, cMicroF, cutoffHz }: RcFilter3DSceneProps) {
  const isLP = mode === 'lowpass';
  const acInputFn = (t: number) => Math.sin(t * 4.5) * 0.55 + Math.sin(t * 22) * 0.22;
  const acOutputFn = (t: number) => (isLP ? Math.sin(t * 4.5) * 0.55 : Math.sin(t * 22) * 0.32);

  return (
    <group position={[0, -0.1, 0]}>
      {/* Input Series Branch */}
      <WireFlow
        points={[
          [-2.8, 0.85, 0],
          [0.4, 0.85, 0],
        ]}
        acSpeedFn={acInputFn}
        particleColor="#f59e0b"
        particleCount={12}
      />

      {/* Shunt to Ground Branch */}
      <WireFlow
        points={[
          [0.4, 0.85, 0],
          [0.4, -0.95, 0],
          [-2.8, -0.95, 0],
        ]}
        acSpeedFn={(t) => Math.sin(t * 16) * 0.35}
        particleColor="#38bdf8"
        particleCount={12}
      />

      {/* Clean Filtered Output Branch */}
      <WireFlow
        points={[
          [0.4, 0.85, 0],
          [2.7, 0.85, 0],
        ]}
        acSpeedFn={acOutputFn}
        particleColor="#10b981"
        particleCount={10}
      />

      {isLP ? (
        <>
          <Resistor3D
            position={[-1.15, 0.85, 0]}
            ohms={rOhm}
            scale={0.85}
            label={`R = ${(rOhm / 1000).toFixed(1)}kΩ`}
          />
          <Capacitor3D
            position={[0.4, -0.05, 0]}
            rotation={[0, 0, Math.PI / 2]}
            chargeRatio={0.62}
            label={`C = ${cMicroF.toFixed(2)}μF`}
            sublabel="高频旁路到地"
          />
        </>
      ) : (
        <>
          <Capacitor3D
            position={[-1.15, 0.85, 0]}
            chargeRatio={0.55}
            label={`C = ${cMicroF.toFixed(2)}μF`}
            sublabel="隔直流 · 通高频"
          />
          <Resistor3D
            position={[0.4, -0.05, 0]}
            rotation={[0, 0, Math.PI / 2]}
            ohms={rOhm}
            scale={0.85}
            label={`R = ${(rOhm / 1000).toFixed(1)}kΩ`}
          />
        </>
      )}

      <Label3D
        position={[2.1, 1.4, 0]}
        text={`V_out · f_c = ${cutoffHz >= 1000 ? `${(cutoffHz / 1000).toFixed(2)}kHz` : `${cutoffHz.toFixed(1)}Hz`}`}
        tone="emerald"
        scale={0.82}
      />
    </group>
  );
}
