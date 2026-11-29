import { RelayOptoBoard3D } from '../../../three/components/RelayOptoBoard3D';
import { OpAmpChip3D } from '../../../three/components/OpAmpChip3D';
import { Resistor3D } from '../../../three/components/Resistor3D';
import { WireFlow } from '../../../three/components/WireFlow';
import type { OpAmpMode, OpAmpResult } from '../../../engine/circuitPhysics';

interface GalvanicIsolationSceneProps {
  mcuPowered: boolean;
  commandActive: boolean;
}

export function GalvanicIsolationScene({
  mcuPowered,
  commandActive,
}: GalvanicIsolationSceneProps) {
  const relayClosed = mcuPowered && commandActive;

  return (
    <group>
      <RelayOptoBoard3D
        mcuPowered={mcuPowered}
        commandActive={commandActive}
        hasFlybackDiode={true}
      />

      {/* Left 24V Isolated Dry-Contact Loop (Only flows when NO contact closes) */}
      <WireFlow
        points={[
          [-2.9, 0.2, 0.6],
          [-2.1, 0.2, 0.6],
          [-0.4, 0.2, -0.58],
          [-2.1, 0.2, -0.95],
          [-2.9, 0.2, -0.95],
        ]}
        flowSpeed={relayClosed ? 0.55 : 0}
        wireColor="#065f46"
        particleColor="#10b981"
        particleCount={relayClosed ? 14 : 0}
      />

      {/* Right 3.3V MCU Drive Loop */}
      <WireFlow
        points={[
          [2.0, 0.15, 0.68],
          [0.42, 0.15, 0.68],
          [0.42, 0.15, -0.58],
          [2.0, 0.15, -0.58],
        ]}
        flowSpeed={relayClosed ? 0.45 : 0}
        wireColor="#1e3a8a"
        particleColor="#38bdf8"
        particleCount={relayClosed ? 12 : 0}
      />
    </group>
  );
}

interface OpAmpSceneProps {
  mode: OpAmpMode;
  rInOhm: number;
  rFOhm: number;
  result: OpAmpResult;
}

export function OpAmpScene({ mode, rInOhm, rFOhm, result }: OpAmpSceneProps) {
  const gainStr =
    mode === 'inverting'
      ? `Av = ${result.idealGain.toFixed(1)}x (反相)`
      : mode === 'non-inverting'
      ? `Av = +${result.idealGain.toFixed(1)}x (同相)`
      : `Av = ${result.idealGain.toFixed(1)}x (差分)`;

  return (
    <group position={[0, -0.15, 0]}>
      <OpAmpChip3D
        position={[0.25, 0.2, 0]}
        isClipped={result.isClipped}
        gainText={gainStr}
        vOutText={`V_out = ${result.vOutClamped.toFixed(2)}V`}
      />

      {/* Input Trace + R_in */}
      <WireFlow
        points={[
          [-3.1, 0.2, 0.45],
          [-0.85, 0.2, 0.45],
        ]}
        flowSpeed={0.28}
        particleColor="#22d3ee"
        particleCount={8}
      />
      <Resistor3D
        position={[-1.95, 0.2, 0.45]}
        ohms={rInOhm}
        scale={0.74}
        label={`R_in = ${(rInOhm / 1000).toFixed(1)}kΩ`}
      />

      {/* Feedback Path + R_f bridging Output back to Inverting Input */}
      <WireFlow
        points={[
          [1.55, 0.2, 0],
          [1.55, 0.2, -1.25],
          [-0.95, 0.2, -1.25],
          [-0.95, 0.2, 0.45],
        ]}
        flowSpeed={0.38}
        particleColor={result.isClipped ? '#fb7185' : '#f59e0b'}
        particleCount={14}
      />
      <Resistor3D
        position={[0.3, 0.2, -1.25]}
        ohms={rFOhm}
        scale={0.78}
        label={`反馈电阻 R_f = ${(rFOhm / 1000).toFixed(1)}kΩ`}
      />

      {/* Amplified Output Bus */}
      <WireFlow
        points={[
          [1.3, 0.2, 0],
          [3.15, 0.2, 0],
        ]}
        flowSpeed={Math.min(1.3, 0.35 + Math.abs(result.vOutClamped) * 0.12)}
        particleColor={result.isClipped ? '#fb7185' : '#10b981'}
        particleCount={10}
      />
    </group>
  );
}
