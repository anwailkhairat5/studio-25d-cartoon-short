import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { MeshReflectorMaterial } from "@react-three/drei";
import { getQualityProfile, QualityProfileId } from "../../config/studioConfig";

export interface ConditionalPlanarReflectionProps {
  /** Strictly enable ONLY on genuinely reflective surfaces (wet ground, puddles, polished marble, glass). */
  enabled?: boolean;
  position?: [number, number, number];
  size?: [number, number];
  /** Clamped safe range 0.20..0.40 for believable stylized reflections without mirror-floor overload */
  opacity?: number;
  blur?: [number, number];
  roughness?: number;
  tintColor?: string;
  /** Soft feathered radial mask (ideal for rain puddles / damp street patches) vs full floor plane */
  radialMask?: boolean;
  qualityProfile?: QualityProfileId;
}

function createSoftRadialPuddleMask(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.49);
  grad.addColorStop(0.0, "rgba(255,255,255,1)");
  grad.addColorStop(0.62, "rgba(255,255,255,0.85)");
  grad.addColorStop(0.86, "rgba(255,255,255,0.28)");
  grad.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Lightweight Conditional Planar Reflection Surface using Drei's MeshReflectorMaterial.
 * Returns null immediately when `enabled` is false so dry/matte sets incur ZERO render overhead.
 */
export function ConditionalPlanarReflection({
  enabled = false,
  position = [0, 0.004, 0],
  size = [6, 6],
  opacity = 0.28,
  blur = [300, 100],
  roughness = 0.28,
  tintColor = "#343b4a",
  radialMask = false,
  qualityProfile = "balanced",
}: ConditionalPlanarReflectionProps) {
  const maskTex = useMemo(() => (radialMask ? createSoftRadialPuddleMask() : null), [radialMask]);

  useEffect(() => {
    return () => {
      maskTex?.dispose();
    };
  }, [maskTex]);

  if (!enabled) return null;

  const clampedOpacity = Math.max(0.12, Math.min(0.45, opacity));
  const resolution = getQualityProfile(qualityProfile).reflectionResolution;

  return (
    <mesh
      name="ConditionalPlanarReflection"
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={size} />
      <MeshReflectorMaterial
        mirror={0.68}
        blur={blur}
        resolution={resolution}
        mixBlur={0.85}
        mixStrength={1.25}
        roughness={roughness}
        depthScale={0.85}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.4}
        color={tintColor}
        metalness={0.12}
        transparent
        opacity={clampedOpacity}
        alphaMap={maskTex ?? undefined}
      />
    </mesh>
  );
}
