import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

export type AtmospherePreset = "sunlit_dust" | "golden_dust" | "park_pollen" | "porch_warm" | "none";

interface ParticleSeed {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  size: number;
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Motivated, 100% deterministic subtle atmospheric particles & soft volumetric window sun shafts.
 * - Sunlit bedroom / golden silence: delicate dust motes drifting inside angled warm window sunbeams
 * - Sunny park / porch: subtle wind-drifting warm pollen motes with natural parallax depth
 * - Sterile NICU / clinic: disabled cleanly ("none") so particles are NEVER decorative clutter!
 */
export function AtmosphericParticles({
  preset,
  deterministicTime = 0,
  showSunShafts = false,
}: {
  preset: AtmospherePreset;
  deterministicTime?: number;
  showSunShafts?: boolean;
}) {
  const instRef = useRef<THREE.InstancedMesh>(null);

  const count = preset === "park_pollen" ? 42 : preset === "none" ? 0 : 28;

  const seeds = useMemo<ParticleSeed[]>(() => {
    const rand = seededRand(preset === "park_pollen" ? 419 : preset === "porch_warm" ? 733 : 211);
    const arr: ParticleSeed[] = [];
    for (let i = 0; i < count; i++) {
      const spreadX = preset === "park_pollen" ? 5.2 : 3.2;
      const spreadZ = preset === "park_pollen" ? 4.4 : 2.8;
      arr.push({
        x: (rand() - 0.5) * spreadX,
        y: 0.45 + rand() * 2.15,
        z: (rand() - 0.5) * spreadZ,
        vx: (preset === "park_pollen" ? 0.14 : 0.03) * (0.5 + rand()),
        vy: (rand() - 0.35) * 0.035,
        vz: (rand() - 0.5) * 0.025,
        phase: rand() * Math.PI * 2,
        size: (preset === "park_pollen" ? 0.011 : 0.0085) * (0.7 + rand() * 0.75),
      });
    }
    return arr;
  }, [count, preset]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  const shaftMat = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, "rgba(255, 232, 184, 0.0)");
    grad.addColorStop(0.18, "rgba(255, 234, 188, 0.16)");
    grad.addColorStop(0.68, "rgba(255, 224, 170, 0.08)");
    grad.addColorStop(1.0, "rgba(255, 224, 170, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
    // Soft lateral fade so ray edges never look like hard geometry!
    ctx.globalCompositeOperation = "destination-in";
    const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
    hGrad.addColorStop(0.0, "rgba(255,255,255,0)");
    hGrad.addColorStop(0.32, "rgba(255,255,255,1)");
    hGrad.addColorStop(0.68, "rgba(255,255,255,1)");
    hGrad.addColorStop(1.0, "rgba(255,255,255,0)");
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, 128, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: preset === "golden_dust" ? 0.42 : 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
  }, [preset]);

  useEffect(() => {
    return () => {
      shaftMat.map?.dispose();
      shaftMat.dispose();
    };
  }, [shaftMat]);

  useFrame(({ clock }) => {
    const mesh = instRef.current;
    if (!mesh || count === 0) return;
    const t = deterministicTime !== undefined ? deterministicTime : clock.getElapsedTime();
    const wrapX = preset === "park_pollen" ? 5.2 : 3.2;

    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      // Deterministic wrapping drift with natural wind curl (never mechanical grid loops!)
      const rawX = s.x + s.vx * t + Math.sin(t * 0.48 + s.phase) * 0.14;
      const wx = ((((rawX + wrapX * 0.5) % wrapX) + wrapX) % wrapX) - wrapX * 0.5;
      const wy = s.y + Math.sin(t * 0.62 + s.phase * 1.3) * 0.14 + Math.cos(t * 0.31 + s.phase) * 0.07;
      const wz = s.z + Math.cos(t * 0.44 + s.phase * 0.8) * 0.12;
      const twinkle = 0.65 + 0.35 * Math.sin(t * 1.7 + s.phase * 2.1);
      dummy.position.set(wx, wy, wz);
      dummy.scale.setScalar(s.size * twinkle);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (preset === "none") return null;

  const moteColor =
    preset === "golden_dust" || preset === "porch_warm"
      ? "#ffe2a8"
      : preset === "park_pollen"
        ? "#fff7dc"
        : "#fff5e2";

  return (
    <group name={`AtmosphericParticles_${preset}`}>
      {count > 0 && (
        <instancedMesh ref={instRef} args={[undefined, undefined, count]} frustumCulled={false}>
          <sphereGeometry args={[1, 6, 6]} />
          <meshBasicMaterial
            color={moteColor}
            transparent
            opacity={preset === "golden_dust" ? 0.52 : 0.4}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </instancedMesh>
      )}

      {/* Subtle volumetric diagonal window sunbeams ONLY in sunlit indoor rooms */}
      {showSunShafts && (
        <group position={[0.45, 1.82, -0.35]} rotation={[0.14, 0.25, 0.46]}>
          <mesh material={shaftMat} position={[-0.35, 0, 0]} renderOrder={4}>
            <planeGeometry args={[1.05, 2.7]} />
          </mesh>
          <mesh material={shaftMat} position={[0.42, -0.1, 0.18]} renderOrder={4}>
            <planeGeometry args={[0.82, 2.45]} />
          </mesh>
        </group>
      )}
    </group>
  );
}
