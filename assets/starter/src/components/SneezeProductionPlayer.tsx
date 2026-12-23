import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { SneezeFilmScene } from "./SneezeFilmScene";
import { CinematicPostFX, MotionBlurOverrideRef } from "./CinematicPostFX";
import { getSneezeShotAtFrame, SNEEZE_TOTAL_FRAMES } from "../story/sneezeStory";
import { PostFXSettings } from "../types/studio";

declare global {
  interface Window {
    __SNEEZE_READY?: boolean;
    __SNEEZE_TOTAL_FRAMES?: number;
    __SET_FRAME?: (frame: number) => Promise<number>;
  }
}

/**
 * Full-Bleed 9:16 Deterministic Headless Render Stage for:
 * "WHAT IF EVERY SNEEZE DOUBLED YOUR SIZE?" (Exact 30s = 900 frames @ 30fps)
 * URL: /?mode=sneeze&render=1
 */
export function SneezeHeadlessRenderer({ initialFrame = 0 }: { initialFrame?: number }) {
  const [frameState, setFrameState] = useState<{ frame: number; seq: number }>({
    frame: initialFrame,
    seq: 0,
  });
  const frame = frameState.frame;
  const frameResolveRef = useRef<(() => void) | null>(null);
  const motionBlurOverrideRef = useRef<MotionBlurOverrideRef>({ forcedVelocity: null });

  useEffect(() => {
    window.__SNEEZE_TOTAL_FRAMES = SNEEZE_TOTAL_FRAMES;
    window.__SET_FRAME = (nextFrame: number) =>
      new Promise<number>((resolve) => {
        frameResolveRef.current = () => {
          requestAnimationFrame(() => resolve(nextFrame));
        };
        setFrameState((prev) => ({ frame: nextFrame, seq: prev.seq + 1 }));
      });
    setTimeout(() => {
      window.__SNEEZE_READY = true;
    }, 350);
    return () => {
      delete window.__SET_FRAME;
    };
  }, []);

  useEffect(() => {
    if (frameResolveRef.current) {
      const fn = frameResolveRef.current;
      frameResolveRef.current = null;
      fn();
    }
  }, [frameState]);

  const { shot, progress } = useMemo(() => getSneezeShotAtFrame(frame), [frame]);
  const dynamicFocusTarget: [number, number, number] = useMemo(() => {
    if (!shot.focusTargetEnd) return shot.focusTarget;
    const p = progress * progress * (3 - 2 * progress);
    return [
      shot.focusTarget[0] + (shot.focusTargetEnd[0] - shot.focusTarget[0]) * p,
      shot.focusTarget[1] + (shot.focusTargetEnd[1] - shot.focusTarget[1]) * p,
      shot.focusTarget[2] + (shot.focusTargetEnd[2] - shot.focusTarget[2]) * p,
    ];
  }, [shot, progress]);

  const postFX: PostFXSettings = useMemo(
    () => ({
      dofEnabled: true,
      bokehScale: shot.bokehScale,
      focalLength: 0.032,
      bloomIntensity: 0.45,
      motionBlurEnabled: true,
      motionBlurStrength: 0.8,
      vignetteDarkness: 0.42,
      rimLightIntensity: 1.25,
    }),
    [shot]
  );

  const showTitleBanner = frame < 55;

  return (
    <div style={{ position: "fixed", inset: 0, background: "#0b0d14", overflow: "hidden" }}>
      <Canvas
        shadows="percentage"
        dpr={1}
        camera={{ position: [0.35, 1.38, 3.65], fov: 38, near: 0.1, far: 180 }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <SneezeFilmScene frame={frame} motionBlurOverrideRef={motionBlurOverrideRef} />
        <CinematicPostFX
          settings={postFX}
          focusTarget={dynamicFocusTarget}
          worldFocusRange={1.6}
          motionBlurOverrideRef={motionBlurOverrideRef}
        />
      </Canvas>

      {/* Crisp 1.8s Opening Hook Title inside 9:16 TikTok/Shorts Safe Zone */}
      {showTitleBanner && (
        <div
          style={{
            position: "absolute",
            top: "11%",
            left: "8%",
            right: "8%",
            textAlign: "center",
            pointerEvents: "none",
            opacity: frame > 42 ? Math.max(0, 1 - (frame - 42) / 13) : 1,
          }}
        >
          <div
            style={{
              display: "inline-block",
              background: "rgba(18, 22, 32, 0.78)",
              border: "2.5px solid #ffd85c",
              borderRadius: "16px",
              padding: "12px 20px",
              color: "#ffffff",
              fontFamily: "'Segoe UI', sans-serif",
              fontWeight: 900,
              fontSize: "26px",
              lineHeight: 1.22,
              letterSpacing: "0.02em",
              boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
            }}
          >
            WHAT IF EVERY SNEEZE
            <br />
            <span style={{ color: "#ffd85c" }}>DOUBLED YOUR SIZE?</span>
          </div>
        </div>
      )}
    </div>
  );
}
