import { MutableRefObject, useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { ShotPreset } from "../types/studio";
import { MotionBlurOverrideRef } from "./CinematicPostFX";

export interface CaptureBridge {
  snapCameraToShot: (shot: ShotPreset) => void;
  captureCanvasDataUrl: () => string;
}

interface CameraRigProps {
  activeShot: ShotPreset;
  freeOrbit: boolean;
  isCapturing: boolean;
  motionBlurOverrideRef: MutableRefObject<MotionBlurOverrideRef>;
  captureBridgeRef: MutableRefObject<CaptureBridge | null>;
}

export function CameraRig({
  activeShot,
  freeOrbit,
  isCapturing,
  motionBlurOverrideRef,
  captureBridgeRef,
}: CameraRigProps) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const targetPos = useRef(new THREE.Vector3(...activeShot.cameraPosition));
  const targetLookAt = useRef(new THREE.Vector3(...activeShot.cameraTarget));
  const currentLookAt = useRef(new THREE.Vector3(...activeShot.cameraTarget));
  const sweepTime = useRef(0);

  // Sync camera target when activeShot changes
  useEffect(() => {
    targetPos.current.set(...activeShot.cameraPosition);
    targetLookAt.current.set(...activeShot.cameraTarget);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = activeShot.fov;
      camera.updateProjectionMatrix();
    }
    if (controlsRef.current) {
      controlsRef.current.target.set(...activeShot.cameraTarget);
      controlsRef.current.update();
    }
  }, [activeShot, camera]);

  // Expose imperative capture bridge for deterministic 3-frame screenshot generation
  useEffect(() => {
    captureBridgeRef.current = {
      snapCameraToShot: (shot: ShotPreset) => {
        camera.position.set(...shot.cameraPosition);
        currentLookAt.current.set(...shot.cameraTarget);
        targetPos.current.set(...shot.cameraPosition);
        targetLookAt.current.set(...shot.cameraTarget);
        camera.lookAt(currentLookAt.current);
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.fov = shot.fov;
          camera.updateProjectionMatrix();
        }
        if (controlsRef.current) {
          controlsRef.current.target.copy(currentLookAt.current);
          controlsRef.current.update();
        }
        // Apply explicit motion-blur streak during Frame 3 capture so wide camera motion reads vividly
        if (shot.motionSweep) {
          motionBlurOverrideRef.current.forcedVelocity = shot.motionSweepVelocity;
        } else {
          motionBlurOverrideRef.current.forcedVelocity = null;
        }
      },
      captureCanvasDataUrl: () => {
        return gl.domElement.toDataURL("image/png");
      },
    };
    return () => {
      captureBridgeRef.current = null;
    };
  }, [camera, gl, captureBridgeRef, motionBlurOverrideRef]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    if (isCapturing) {
      // Keep camera locked to exact preset framing during batch screenshot capture
      return;
    }

    if (freeOrbit) {
      motionBlurOverrideRef.current.forcedVelocity = null;
      return;
    }

    if (activeShot.motionSweep) {
      // Continuous smooth cinematic wide dolly/pan sweep for Frame 3!
      sweepTime.current += delta;
      const wave = Math.sin(sweepTime.current * 0.9);
      const waveDeriv = Math.cos(sweepTime.current * 0.9);
      const base = activeShot.cameraPosition;
      const desiredX = base[0] + wave * 0.85;
      const desiredY = base[1] + Math.sin(sweepTime.current * 0.45) * 0.12;
      const desiredZ = base[2] + Math.cos(sweepTime.current * 0.9) * 0.28;

      camera.position.lerp(new THREE.Vector3(desiredX, desiredY, desiredZ), 0.14);
      currentLookAt.current.lerp(targetLookAt.current, 0.14);
      camera.lookAt(currentLookAt.current);

      // Drive cinematic directional motion blur synced with actual camera sweep velocity
      motionBlurOverrideRef.current.forcedVelocity = [
        waveDeriv * 0.016,
        -0.0018 * waveDeriv,
      ];
    } else {
      // Subtle gentle handheld/breathing cinematic micro-drift on still shots
      motionBlurOverrideRef.current.forcedVelocity = null;
      sweepTime.current += delta;
      const microX = Math.sin(sweepTime.current * 0.55) * 0.018;
      const microY = Math.cos(sweepTime.current * 0.42) * 0.01;
      const desired = new THREE.Vector3(
        targetPos.current.x + microX,
        targetPos.current.y + microY,
        targetPos.current.z
      );

      camera.position.lerp(desired, 0.09);
      currentLookAt.current.lerp(targetLookAt.current, 0.1);
      camera.lookAt(currentLookAt.current);
    }

    if (camera instanceof THREE.PerspectiveCamera) {
      const nextFov = THREE.MathUtils.lerp(camera.fov, activeShot.fov, 0.12);
      if (Math.abs(nextFov - camera.fov) > 0.01) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={freeOrbit && !isCapturing}
      enableDamping
      dampingFactor={0.08}
      minDistance={0.85}
      maxDistance={6.8}
      maxPolarAngle={Math.PI / 2 - 0.04}
      target={activeShot.cameraTarget}
    />
  );
}
