import { useMemo } from 'react';
import * as THREE from 'three';
import { Resistor3D } from '../../../three/components/Resistor3D';
import { Capacitor3D } from '../../../three/components/Capacitor3D';
import { Inductor3D } from '../../../three/components/Inductor3D';
import { WireFlow } from '../../../three/components/WireFlow';
import { Label3D } from '../../../three/components/Label3D';
import type {
  InductorKickbackResult,
  RlcSecondOrderResult,
} from '../../../engine/circuitPhysics';

interface RcTransientSceneProps {
  rOhm: number;
  cMicroF: number;
  chargeRatio: number; // 0..1 live step progression
  vCapNow: number;
}

export function RcTransientScene({
  rOhm,
  cMicroF,
  chargeRatio,
  vCapNow,
}: RcTransientSceneProps) {
  // Charging current decays exponentially as capacitor approaches V_step
  const iFlowSpeed = Math.max(0.02, (1 - chargeRatio) * 1.15);

  return (
    <group position={[0, -0.1, 0]}>
      <WireFlow
        points={[
          [-2.5, 0.85, 0],
          [1.2, 0.85, 0],
          [1.2, -0.85, 0],
          [-2.5, -0.85, 0],
          [-2.5, 0.85, 0],
        ]}
        flowSpeed={iFlowSpeed}
        particleColor="#22d3ee"
        particleCount={18}
      />

      <Resistor3D
        position={[-0.75, 0.85, 0]}
        ohms={rOhm}
        scale={0.86}
        label={`线缆/上拉 R = ${(rOhm / 1000).toFixed(1)}kΩ`}
      />
      <Capacitor3D
        position={[1.2, 0.0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        chargeRatio={chargeRatio}
        label={`寄生电容 C = ${cMicroF.toFixed(1)}μF`}
        sublabel={`v_C(t) = ${vCapNow.toFixed(2)}V (${(chargeRatio * 100).toFixed(0)}%)`}
      />
    </group>
  );
}

interface FlybackSceneProps {
  switchClosed: boolean;
  hasFlybackDiode: boolean;
  kickback: InductorKickbackResult;
  spikeIntensity: number; // 0..1 transient pulse after switch opens
}

export function FlybackTransientScene({
  switchClosed,
  hasFlybackDiode,
  kickback,
  spikeIntensity,
}: FlybackSceneProps) {
  const fluxRatio = switchClosed ? 1 : Math.max(0, kickback.iCoilA / Math.max(0.01, kickback.iSteadyA));
  const dangerousFlash = !switchClosed && !hasFlybackDiode ? spikeIntensity : 0;

  return (
    <group position={[0, -0.1, 0]}>
      {/* Main 24V -> Coil -> MOSFET Switch Loop */}
      <WireFlow
        points={[
          [-2.4, 0.95, 0],
          [0.0, 0.95, 0],
          [1.6, 0.95, 0],
          [1.6, -0.85, 0],
          [-2.4, -0.85, 0],
          [-2.4, 0.95, 0],
        ]}
        flowSpeed={switchClosed ? 0.65 : 0}
        particleColor="#f59e0b"
        particleCount={switchClosed ? 18 : 0}
      />

      {/* Relay Coil Inductor */}
      <Inductor3D
        position={[-0.6, 0.95, 0]}
        fluxRatio={fluxRatio}
        spikeGlow={dangerousFlash}
        label="24V 继电器线圈 L = 100mH"
        sublabel={
          switchClosed
            ? `稳态储能 I = ${(kickback.iSteadyA * 1000).toFixed(0)}mA`
            : hasFlybackDiode
            ? `续流钳位 V_max = ${kickback.vPeakV.toFixed(1)}V (安全)`
            : `⚡ 反峰飙升 ${kickback.vPeakV.toFixed(0)}V (击穿!)`
        }
      />

      {/* Flyback Diode Parallel Freewheeling Loop */}
      {hasFlybackDiode && (
        <group>
          <WireFlow
            points={[
              [0.35, 0.95, 0],
              [0.35, 0.95, 1.25],
              [-1.55, 0.95, 1.25],
              [-1.55, 0.95, 0],
            ]}
            flowSpeed={!switchClosed && fluxRatio > 0.04 ? 0.85 * fluxRatio : 0}
            wireColor="#065f46"
            particleColor="#10b981"
            particleCount={!switchClosed && fluxRatio > 0.04 ? 12 : 0}
          />
          {/* Diode Cylinder */}
          <group position={[-0.6, 0.95, 1.25]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.15, 0.15, 0.65, 18]} />
              <meshStandardMaterial
                color="#0f172a"
                emissive={!switchClosed && fluxRatio > 0.05 ? '#10b981' : '#000000'}
                emissiveIntensity={0.8}
              />
            </mesh>
            <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.156, 0.156, 0.12, 18]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
            </mesh>
            <Label3D
              position={[0, 0.52, 0]}
              text="续流二极管 1N4007 (安全泄放)"
              tone="emerald"
              scale={0.76}
            />
          </group>
        </group>
      )}

      {/* MOSFET Low-Side Switch */}
      <group position={[1.6, 0.05, 0]}>
        <mesh>
          <boxGeometry args={[0.72, 0.88, 0.36]} />
          <meshStandardMaterial
            color={dangerousFlash > 0.15 ? '#9f1239' : '#1e293b'}
            emissive={dangerousFlash > 0.15 ? '#fb7185' : switchClosed ? '#22d3ee' : '#000000'}
            emissiveIntensity={dangerousFlash > 0.15 ? dangerousFlash * 2.8 : switchClosed ? 0.45 : 0}
          />
        </mesh>
        <Label3D
          position={[0.4, -0.78, 0]}
          text={
            switchClosed
              ? 'MOSFET 导通 (ON)'
              : dangerousFlash > 0.15
              ? '💥 MOSFET 雪崩击穿!'
              : 'MOSFET 安全关断 (OFF)'
          }
          tone={dangerousFlash > 0.15 ? 'rose' : 'slate'}
          scale={0.8}
        />
      </group>
    </group>
  );
}

interface LaplaceSPlaneSceneProps {
  rlc: RlcSecondOrderResult;
}

/**
 * 3D Laplace s-Plane Surface |H(s)| with live glowing Pole Spires
 * moving continuously as damping ratio zeta varies.
 */
export function LaplaceSPlaneScene({ rlc }: LaplaceSPlaneSceneProps) {
  // Normalize s-plane coordinates to [-3.2..1.6] for Re(s) and [-2.6..2.6] for Im(s)
  const scaleCoord = 0.22;

  const surfaceGeo = useMemo(() => {
    const segX = 48;
    const segZ = 48;
    const geo = new THREE.PlaneGeometry(5.0, 5.0, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();

    const p1 = rlc.poles[0];
    const p2 = rlc.poles[1];
    const w0Sq = rlc.omega0 * rlc.omega0;

    for (let i = 0; i < pos.count; i++) {
      const worldX = pos.getX(i); // maps to sigma = (worldX - 0.8) / scaleCoord
      const worldZ = pos.getZ(i); // maps to j*omega = worldZ / scaleCoord
      const sigma = (worldX - 0.8) / scaleCoord;
      const omega = worldZ / scaleCoord;

      const d1 = Math.hypot(sigma - p1.re, omega - p1.im);
      const d2 = Math.hypot(sigma - p2.re, omega - p2.im);
      const mag = Math.min(2.25, (w0Sq / Math.max(0.9, d1 * d2)) * 0.22);

      pos.setY(i, mag - 0.65);

      if (sigma > 0.05) {
        // Right-Half Plane = Unstable danger tint
        col.set('#4c0519');
      } else {
        const t = Math.min(1, mag / 1.9);
        col.setHSL(0.54 - t * 0.36, 0.82, 0.18 + t * 0.44);
      }
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [rlc]);

  const poleMarkers = rlc.poles.map((p) => ({
    x: Math.max(-2.4, Math.min(0.8, p.re * scaleCoord + 0.8)),
    z: Math.max(-2.3, Math.min(2.3, p.im * scaleCoord)),
    label: `${p.re.toFixed(1)}${p.im >= 0 ? '+' : ''}${p.im.toFixed(1)}j`,
  }));

  return (
    <group position={[0, -0.2, 0]}>
      {/* 3D Transfer Function Magnitude Surface |H(s)| */}
      <mesh geometry={surfaceGeo}>
        <meshStandardMaterial
          vertexColors
          wireframe={false}
          roughness={0.35}
          metalness={0.25}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={surfaceGeo} position={[0, 0.01, 0]}>
        <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.18} />
      </mesh>

      {/* jω Imaginary Axis Divider (x = 0.8) */}
      <mesh position={[0.8, -0.62, 0]}>
        <boxGeometry args={[0.04, 0.06, 5.1]} />
        <meshBasicMaterial color="#fb7185" />
      </mesh>

      {/* Glowing Pole Spires */}
      {poleMarkers.map((pm, idx) => (
        <group key={idx} position={[pm.x, 0.45, pm.z]}>
          <mesh>
            <cylinderGeometry args={[0.04, 0.14, 2.2, 16]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive="#f59e0b"
              emissiveIntensity={1.7}
              transparent
              opacity={0.85}
            />
          </mesh>
          <mesh position={[0, 1.15, 0]}>
            <octahedronGeometry args={[0.16]} />
            <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={2.2} />
          </mesh>
        </group>
      ))}

      <Label3D
        position={[1.55, 0.05, 0.8]}
        text="右半平面 Re(s)>0 (不稳定)"
        tone="rose"
        scale={0.78}
      />
      <Label3D
        position={[-1.0, 2.05, 0]}
        text={`极点 s = ${poleMarkers[0].label}`}
        subtext={
          rlc.regime === 'underdamped'
            ? '欠阻尼振铃 (Underdamped)'
            : rlc.regime === 'critically-damped'
            ? '临界阻尼 · 最快无超调'
            : '过阻尼迟缓 (Overdamped)'
        }
        tone="amber"
        scale={0.86}
      />
    </group>
  );
}
