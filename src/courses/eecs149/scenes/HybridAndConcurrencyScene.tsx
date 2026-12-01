import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WireFlow } from '../../../three/components/WireFlow';
import { Label3D } from '../../../three/components/Label3D';
import type {
  HybridBrakingResult,
  IsrAnalysisResult,
} from '../../../engine/cpsEngine';

interface HybridBrakingSceneProps {
  initialGapM: number;
  result: HybridBrakingResult;
  simCursorNorm: number; // 0..1 playback position along trajectory
}

/**
 * Slide 3: 3D Hybrid Automaton Robot Braking Test Track
 * Shows reaction-delay zone (v0 * tau), braking deceleration zone, and obstacle wall.
 */
export function HybridBrakingScene({
  initialGapM,
  result,
  simCursorNorm,
}: HybridBrakingSceneProps) {
  // Map track [0 .. 4.0m] onto X [-2.8 .. +2.4]
  const trackStartX = -2.8;
  const trackScale = 5.2 / Math.max(2.0, initialGapM + 0.5);
  const obstacleX = trackStartX + initialGapM * trackScale;

  const sampleIdx = Math.min(
    result.trajectory.length - 1,
    Math.max(0, Math.floor(simCursorNorm * (result.trajectory.length - 1)))
  );
  const currentPt = result.trajectory[sampleIdx];
  const traveledM = initialGapM - currentPt.gapM;
  const robotX = Math.min(obstacleX - 0.35, trackStartX + traveledM * trackScale);

  const delayZoneLen = Math.min(initialGapM, result.delayDistanceM) * trackScale;
  const brakeZoneLen = Math.min(
    Math.max(0, initialGapM - result.delayDistanceM),
    result.brakingDistanceM
  ) * trackScale;

  const modeColor =
    currentPt.mode === 'COLLISION'
      ? '#fb7185'
      : currentPt.mode === 'BRAKING'
      ? '#f59e0b'
      : currentPt.mode === 'STOPPED'
      ? '#10b981'
      : '#22d3ee';

  return (
    <group position={[0, -0.35, 0]}>
      {/* Graduated Test Track Base */}
      <mesh position={[-0.1, -0.15, 0]}>
        <boxGeometry args={[6.2, 0.16, 1.85]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.3} />
      </mesh>

      {/* Reaction Delay Zone Strip (Amber: software/network latency coasting) */}
      {delayZoneLen > 0.04 && (
        <mesh position={[trackStartX + delayZoneLen / 2, -0.05, 0]}>
          <boxGeometry args={[delayZoneLen, 0.04, 1.1]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#f59e0b"
            emissiveIntensity={0.65}
            transparent
            opacity={0.5}
          />
        </mesh>
      )}

      {/* Active Braking Zone Strip (Cyan or Rose if colliding) */}
      {brakeZoneLen > 0.04 && (
        <mesh position={[trackStartX + delayZoneLen + brakeZoneLen / 2, -0.05, 0]}>
          <boxGeometry args={[brakeZoneLen, 0.04, 1.1]} />
          <meshStandardMaterial
            color={result.collision ? '#fb7185' : '#10b981'}
            emissive={result.collision ? '#fb7185' : '#10b981'}
            emissiveIntensity={0.55}
            transparent
            opacity={0.42}
          />
        </mesh>
      )}

      {/* Animated Autonomous Mobile Robot */}
      <group position={[robotX, 0.3, 0]}>
        <mesh>
          <boxGeometry args={[0.72, 0.42, 0.62]} />
          <meshStandardMaterial
            color="#1e293b"
            emissive={modeColor}
            emissiveIntensity={0.75}
            roughness={0.3}
          />
        </mesh>
        {/* Top LiDAR puck */}
        <mesh position={[0.1, 0.3, 0]}>
          <cylinderGeometry args={[0.14, 0.15, 0.14, 18]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.2} />
        </mesh>
        <Label3D
          position={[0, 0.85, 0]}
          text={`模态: ${currentPt.mode}`}
          subtext={`v=${currentPt.velocityMps.toFixed(2)}m/s · 距障 ${currentPt.gapM.toFixed(2)}m`}
          tone={
            currentPt.mode === 'COLLISION'
              ? 'rose'
              : currentPt.mode === 'BRAKING'
              ? 'amber'
              : currentPt.mode === 'STOPPED'
              ? 'emerald'
              : 'cyan'
          }
          scale={0.78}
        />
      </group>

      {/* Obstacle Barrier Wall */}
      <group position={[obstacleX, 0.45, 0]}>
        <mesh>
          <boxGeometry args={[0.24, 1.05, 1.55]} />
          <meshStandardMaterial
            color={result.collision ? '#9f1239' : '#334155'}
            emissive={result.collision ? '#fb7185' : '#f59e0b'}
            emissiveIntensity={result.collision ? 1.5 : 0.35}
          />
        </mesh>
        <Label3D
          position={[0, 0.95, 0]}
          text={result.collision ? '💥 碰撞越界!' : `安全余量 +${result.minGapM.toFixed(2)}m`}
          tone={result.collision ? 'rose' : 'emerald'}
          scale={0.78}
        />
      </group>
    </group>
  );
}

interface IsrConcurrencySceneProps {
  architecture: 'fat-isr' | 'ring-buffer';
  analysis: IsrAnalysisResult;
}

/**
 * Slide 4: 3D Interrupt Pipeline + Circular RingBuffer Visualization
 */
export function IsrConcurrencyScene({
  architecture,
  analysis,
}: IsrConcurrencySceneProps) {
  const ringGroupRef = useRef<THREE.Group | null>(null);
  const isFat = architecture === 'fat-isr';
  const overloaded = isFat ? analysis.fatIsrOverloaded : analysis.leanDropRatePct > 0;

  const slotCoords = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      arr.push([Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0]);
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (ringGroupRef.current && !isFat) {
      ringGroupRef.current.rotation.z -= delta * 1.1;
    }
  });

  const filledSlots = isFat
    ? overloaded
      ? 12
      : 5
    : Math.min(12, Math.max(1, Math.round((analysis.ringBufferDepth / 16) * 12)));

  return (
    <group position={[0, -0.1, 0]}>
      {/* Left: Hardware IRQ / UART Pin Source */}
      <group position={[-2.4, 0.15, 0]}>
        <mesh>
          <boxGeometry args={[0.95, 0.95, 0.7]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0.48, 0, 0]}>
          <sphereGeometry args={[0.14, 14, 14]} />
          <meshStandardMaterial
            color="#22d3ee"
            emissive="#22d3ee"
            emissiveIntensity={1.6}
          />
        </mesh>
        <Label3D position={[0, 0.92, 0]} text="硬件 IRQ 中断源" tone="cyan" scale={0.78} />
      </group>

      {/* Center: RingBuffer Torus OR Blocked Fat-ISR Bottleneck Wall */}
      {!isFat ? (
        <group position={[0, 0.15, 0]}>
          <mesh>
            <torusGeometry args={[0.85, 0.08, 12, 42]} />
            <meshStandardMaterial color="#1e3a5f" metalness={0.6} roughness={0.3} />
          </mesh>
          <group ref={ringGroupRef}>
            {slotCoords.map((pos, idx) => {
              const occupied = idx < filledSlots;
              return (
                <mesh key={idx} position={pos}>
                  <sphereGeometry args={[0.13, 14, 14]} />
                  <meshStandardMaterial
                    color={occupied ? '#10b981' : '#1e293b'}
                    emissive={occupied ? '#10b981' : '#000000'}
                    emissiveIntensity={occupied ? 1.4 : 0}
                  />
                </mesh>
              );
            })}
          </group>
          <Label3D
            position={[0, 1.38, 0]}
            text="无锁 RingBuffer 环形队列"
            subtext={`ISR 仅 20μs · 队列深度 ${analysis.ringBufferDepth}/16`}
            tone="emerald"
            scale={0.78}
          />
        </group>
      ) : (
        <group position={[0, 0.15, 0]}>
          <mesh>
            <boxGeometry args={[1.45, 1.3, 0.85]} />
            <meshStandardMaterial
              color={overloaded ? '#881337' : '#78350f'}
              emissive={overloaded ? '#fb7185' : '#f59e0b'}
              emissiveIntensity={overloaded ? 1.3 : 0.55}
            />
          </mesh>
          <Label3D
            position={[0, 1.25, 0]}
            text="臃肿 ISR 阻塞瓶颈"
            subtext={
              overloaded
                ? `丢帧 ${analysis.fatIsrDropRatePct.toFixed(0)}% · 屏蔽全局中断!`
                : `ISR 占 CPU ${analysis.fatIsrCpuPct.toFixed(0)}%`
            }
            tone={overloaded ? 'rose' : 'amber'}
            scale={0.78}
          />
        </group>
      )}

      {/* Right: Background Worker Thread Core */}
      <group position={[2.4, 0.15, 0]}>
        <mesh>
          <boxGeometry args={[1.05, 1.05, 0.78]} />
          <meshStandardMaterial
            color="#0f233b"
            emissive={!isFat ? '#22d3ee' : '#334155'}
            emissiveIntensity={!isFat ? 0.55 : 0.1}
          />
        </mesh>
        <Label3D
          position={[0, 0.96, 0]}
          text={!isFat ? '后台 Worker 消费解析' : '主循环被中断饿死'}
          tone={!isFat ? 'cyan' : 'rose'}
          scale={0.76}
        />
      </group>

      {/* Input & Output Event Streams */}
      <WireFlow
        points={[
          [-1.9, 0.15, 0],
          [-0.85, 0.15, 0],
        ]}
        flowSpeed={0.85}
        particleColor={overloaded ? '#fb7185' : '#22d3ee'}
        particleCount={10}
      />
      <WireFlow
        points={[
          [0.85, 0.15, 0],
          [1.85, 0.15, 0],
        ]}
        flowSpeed={isFat && overloaded ? 0.08 : 0.65}
        particleColor={!isFat ? '#10b981' : '#f59e0b'}
        particleCount={10}
      />
    </group>
  );
}
