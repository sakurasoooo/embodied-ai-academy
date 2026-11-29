import { Resistor3D } from '../../../three/components/Resistor3D';
import { WireFlow } from '../../../three/components/WireFlow';
import { Label3D } from '../../../three/components/Label3D';
import type {
  DividerTheveninResult,
  OhmResult,
  ParallelKclResult,
} from '../../../engine/circuitPhysics';

interface OhmSceneProps {
  voltageV: number;
  resistanceOhm: number;
  result: OhmResult;
}

export function OhmCircuitScene({ voltageV, resistanceOhm, result }: OhmSceneProps) {
  // Visual speed clamped gracefully across 0.1mA..2A
  const flowSpeed = Math.min(1.6, Math.max(0.05, Math.log10(1 + result.currentMa * 0.4) * 0.42));

  return (
    <group position={[0, -0.1, 0]}>
      {/* Power Supply Unit (Left) */}
      <group position={[-2.2, 0.35, 0]}>
        <mesh>
          <boxGeometry args={[1.15, 1.35, 0.95]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.2, 0.49]}>
          <planeGeometry args={[0.85, 0.38]} />
          <meshBasicMaterial color="#022c22" />
        </mesh>
        {/* Red (+) and Black (-) binding posts */}
        <mesh position={[0.58, 0.42, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.2, 16]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[0.58, -0.42, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.09, 0.09, 0.2, 16]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
        <Label3D
          position={[0.15, 1.1, 0]}
          text={`DC 电源 V = ${voltageV.toFixed(1)}V`}
          tone="amber"
          scale={0.82}
        />
      </group>

      {/* Main Rectangular DC Loop */}
      <WireFlow
        points={[
          [-1.55, 0.77, 0],
          [1.8, 0.77, 0],
          [1.8, -0.07, 0],
          [-1.55, -0.07, 0],
        ]}
        flowSpeed={flowSpeed}
        particleColor={result.isOverheated ? '#fb7185' : '#22d3ee'}
        particleCount={18}
      />

      {/* Dynamic 3D Axial Resistor on top rail */}
      <Resistor3D
        position={[0.25, 0.77, 0]}
        ohms={resistanceOhm}
        heatRatio={result.heatRatio}
        label={`R = ${resistanceOhm >= 1000 ? `${(resistanceOhm / 1000).toFixed(1)}kΩ` : `${resistanceOhm}Ω`}`}
        sublabel={`P = ${result.powerW.toFixed(3)}W ${result.isOverheated ? '🔥 过热烧毁!' : '(安全 ≤ 0.25W)'}`}
      />
    </group>
  );
}

interface KclSceneProps {
  voltageV: number;
  r1Ohm: number;
  r2Ohm: number;
  result: ParallelKclResult;
}

export function KclKvlScene({ voltageV, r1Ohm, r2Ohm, result }: KclSceneProps) {
  const sTot = Math.min(1.5, Math.max(0.08, result.iTotalA * 0.22));
  const s1 = Math.min(1.5, Math.max(0.06, result.i1A * 0.22));
  const s2 = Math.min(1.5, Math.max(0.06, result.i2A * 0.22));
  const voltHeight = Math.max(0.4, (voltageV / 24) * 1.45);

  return (
    <group position={[0, -0.45, 0]}>
      {/* Voltage Potential Pillar (Node A = +V) */}
      <mesh position={[-2.2, voltHeight / 2, 0]}>
        <cylinderGeometry args={[0.28, 0.28, voltHeight, 24]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#f59e0b"
          emissiveIntensity={0.65}
          transparent
          opacity={0.78}
        />
      </mesh>
      <Label3D
        position={[-2.1, voltHeight + 0.45, 0]}
        text={`母线 +${voltageV.toFixed(0)}V · I总=${result.iTotalA.toFixed(2)}A`}
        tone="amber"
        scale={0.8}
      />

      {/* Ground Potential Pillar (Node GND = 0V) */}
      <mesh position={[2.3, 0.14, 0]}>
        <cylinderGeometry args={[0.28, 0.28, 0.28, 24]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
      </mesh>
      <Label3D position={[2.3, 0.6, 0]} text="公共地 GND = 0V" tone="slate" scale={0.78} />

      {/* Main Trunk feeding Node A */}
      <WireFlow
        points={[
          [-2.2, 0.15, 0],
          [-2.2, voltHeight, 0],
          [-1.3, voltHeight, 0],
        ]}
        flowSpeed={sTot}
        particleColor="#f59e0b"
        particleCount={10}
      />

      {/* Branch 1 (Front: Compute / Jetson+LiDAR) */}
      <WireFlow
        points={[
          [-1.3, voltHeight, 0],
          [-1.3, voltHeight, 1.15],
          [1.6, voltHeight, 1.15],
          [1.6, 0.15, 1.15],
          [2.3, 0.15, 0],
        ]}
        flowSpeed={s1}
        particleColor="#22d3ee"
        particleCount={14}
      />
      <Resistor3D
        position={[0.15, voltHeight, 1.15]}
        ohms={r1Ohm}
        scale={0.85}
        label={`支路1 计算域 R1=${r1Ohm}Ω`}
        sublabel={`I1 = ${result.i1A.toFixed(2)}A (${result.p1W.toFixed(1)}W)`}
      />

      {/* Branch 2 (Back: Dual Wheel Motor Load) */}
      <WireFlow
        points={[
          [-1.3, voltHeight, 0],
          [-1.3, voltHeight, -1.15],
          [1.6, voltHeight, -1.15],
          [1.6, 0.15, -1.15],
          [2.3, 0.15, 0],
        ]}
        flowSpeed={s2}
        particleColor="#10b981"
        particleCount={14}
      />
      <Resistor3D
        position={[0.15, voltHeight, -1.15]}
        ohms={r2Ohm}
        scale={0.85}
        label={`支路2 电机域 R2=${r2Ohm}Ω`}
        sublabel={`I2 = ${result.i2A.toFixed(2)}A (${result.p2W.toFixed(1)}W)`}
      />

      {/* Return Bus from GND back to Source */}
      <WireFlow
        points={[
          [2.3, 0.15, 0],
          [-2.2, 0.15, 0],
        ]}
        flowSpeed={sTot}
        particleColor="#94a3b8"
        particleCount={12}
      />
    </group>
  );
}

interface DividerSceneProps {
  vIn: number;
  r1Ohm: number;
  r2Ohm: number;
  rLoadOhm: number | null;
  showThevenin: boolean;
  result: DividerTheveninResult;
}

export function DividerTheveninScene({
  vIn,
  r1Ohm,
  r2Ohm,
  rLoadOhm,
  showThevenin,
  result,
}: DividerSceneProps) {
  const loadFlow = rLoadOhm === null ? 0 : Math.min(1.2, Math.max(0.08, result.iLoadMa * 0.25));
  const isSagging = result.dropPercent > 15;

  return (
    <group position={[0, -0.1, 0]}>
      {!showThevenin ? (
        <>
          {/* Original 2-Resistor Voltage Divider */}
          <WireFlow
            points={[
              [-2.5, 1.0, 0],
              [0.35, 1.0, 0],
              [0.35, -0.8, 0],
              [-2.5, -0.8, 0],
              [-2.5, 1.0, 0],
            ]}
            flowSpeed={0.32}
            particleColor="#22d3ee"
            particleCount={18}
          />
          <Resistor3D
            position={[-1.05, 1.0, 0]}
            ohms={r1Ohm}
            scale={0.85}
            label={`R1 = ${(r1Ohm / 1000).toFixed(1)}kΩ`}
          />
          <Resistor3D
            position={[0.35, 0.1, 0]}
            rotation={[0, 0, Math.PI / 2]}
            ohms={r2Ohm}
            scale={0.82}
            label={`R2 = ${(r2Ohm / 1000).toFixed(1)}kΩ`}
          />
          <Label3D
            position={[-2.3, 1.48, 0]}
            text={`输入 V_in = ${vIn.toFixed(0)}V`}
            tone="amber"
            scale={0.8}
          />
        </>
      ) : (
        <>
          {/* Thevenin Equivalent Encapsulated Black Box */}
          <mesh position={[-1.25, 0.1, 0]}>
            <boxGeometry args={[2.5, 2.0, 1.1]} />
            <meshStandardMaterial
              color="#1e1b4b"
              emissive="#6366f1"
              emissiveIntensity={0.35}
              transparent
              opacity={0.78}
            />
          </mesh>
          <Resistor3D
            position={[-0.7, 0.65, 0.62]}
            ohms={result.rTh}
            scale={0.68}
            label={`R_th = ${(result.rTh / 1000).toFixed(2)}kΩ`}
          />
          <Label3D
            position={[-1.25, 1.52, 0]}
            text={`戴维南等效 · V_th=${result.vTh.toFixed(2)}V`}
            subtext={`内阻 R_th=${(result.rTh / 1000).toFixed(2)}kΩ`}
            tone="indigo"
            scale={0.82}
          />
        </>
      )}

      {/* Output Node Probe & Optional MCU ADC Load Branch */}
      <mesh position={[0.35, 1.0, 0]}>
        <sphereGeometry args={[0.14, 16, 16]} />
        <meshStandardMaterial
          color={isSagging ? '#fb7185' : '#10b981'}
          emissive={isSagging ? '#fb7185' : '#10b981'}
          emissiveIntensity={1.6}
        />
      </mesh>
      <Label3D
        position={[1.05, 1.56, 0]}
        text={`V_out = ${result.vOutLoaded.toFixed(2)}V`}
        subtext={isSagging ? `拉垮 -${result.dropPercent.toFixed(0)}%` : '输出正常'}
        tone={isSagging ? 'rose' : 'emerald'}
        scale={0.82}
      />

      {/* Output branch to ADC Load */}
      <WireFlow
        points={[
          [0.35, 1.0, 0],
          [2.15, 1.0, 0],
          [2.15, -0.8, 0],
          [0.35, -0.8, 0],
        ]}
        flowSpeed={loadFlow}
        particleColor={isSagging ? '#fb7185' : '#10b981'}
        particleCount={rLoadOhm === null ? 0 : 12}
      />

      {rLoadOhm !== null ? (
        <Resistor3D
          position={[2.15, 0.1, 0]}
          rotation={[0, 0, Math.PI / 2]}
          ohms={rLoadOhm}
          scale={0.82}
          label={`MCU ADC 负载`}
          sublabel={`R_load = ${(rLoadOhm / 1000).toFixed(1)}kΩ`}
        />
      ) : (
        <Label3D position={[2.0, 0.1, 0]} text="空载开路 (R_load = ∞)" tone="slate" scale={0.78} />
      )}
    </group>
  );
}
