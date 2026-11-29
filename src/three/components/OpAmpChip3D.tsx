import { Label3D } from './Label3D';

interface OpAmpChip3DProps {
  position?: [number, number, number];
  isClipped: boolean;
  gainText: string;
  vOutText: string;
}

export function OpAmpChip3D({
  position = [0, 0, 0],
  isClipped,
  gainText,
  vOutText,
}: OpAmpChip3DProps) {
  return (
    <group position={position}>
      {/* DIP-8 Epoxy Body */}
      <mesh>
        <boxGeometry args={[2.1, 0.42, 1.3]} />
        <meshStandardMaterial color="#111827" roughness={0.35} metalness={0.25} />
      </mesh>

      {/* Glowing Op-Amp triangle top plate */}
      <mesh position={[0, 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.42, 3]} />
        <meshStandardMaterial
          color={isClipped ? '#fb7185' : '#22d3ee'}
          emissive={isClipped ? '#fb7185' : '#22d3ee'}
          emissiveIntensity={isClipped ? 1.8 : 0.9}
        />
      </mesh>

      {/* DIP-8 Pins */}
      {[-0.75, -0.25, 0.25, 0.75].map((x) => (
        <group key={x}>
          <mesh position={[x, -0.18, 0.72]}>
            <boxGeometry args={[0.1, 0.42, 0.14]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[x, -0.18, -0.72]}>
            <boxGeometry args={[0.1, 0.42, 0.14]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Virtual Short Holographic Bridge between V+ and V- */}
      <mesh position={[-1.12, 0.12, 0]}>
        <boxGeometry args={[0.08, 0.08, 0.85]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
      </mesh>

      {/* Output Clipping Warning Beacon */}
      <mesh position={[0.8, 0.27, 0]}>
        <sphereGeometry args={[0.11, 14, 14]} />
        <meshStandardMaterial
          color={isClipped ? '#fb7185' : '#10b981'}
          emissive={isClipped ? '#fb7185' : '#10b981'}
          emissiveIntensity={isClipped ? 2.4 : 1.1}
        />
      </mesh>

      <Label3D
        position={[0, 0.95, 0]}
        text={`Op-Amp · ${gainText}`}
        subtext={`${vOutText} ${isClipped ? '⚠ 电源轨削波' : '· 虚短 V+≈V-'}`}
        tone={isClipped ? 'rose' : 'cyan'}
        scale={0.86}
      />
    </group>
  );
}
