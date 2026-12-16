import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { RokiAudioEnvData, RokiFilmScene } from "./RokiFilmScene";
import { CinematicPostFX, MotionBlurOverrideRef } from "./CinematicPostFX";
import { getRokiShotAtFrame, ROKI_SHOTS, ROKI_TOTAL_FRAMES } from "../story/rokiStory";
import { PostFXSettings } from "../types/studio";
import { SubtitlesData, SubtitleCue } from "./HadiahProductionPlayer";

declare global {
  interface Window {
    __ROKI_READY?: boolean;
    __ROKI_TOTAL_FRAMES?: number;
    __SET_FRAME?: (frame: number) => Promise<number>;
  }
}

function findActiveCue(subs: SubtitlesData | null, frame: number): SubtitleCue | null {
  if (!subs) return null;
  for (let i = 0; i < subs.cues.length; i++) {
    const c = subs.cues[i];
    if (frame >= c.startFrame && frame <= c.endFrame) {
      return c;
    }
  }
  return null;
}

/**
 * Pure Full-Bleed 1080x1920 Deterministic Headless Render Stage for ROKI
 * Activated via URL: /?mode=roki&render=1&subs=0 (or subs=1 for QA preview)
 */
export function RokiHeadlessRenderer({
  initialFrame = 0,
  showSubtitles = false,
}: {
  initialFrame?: number;
  showSubtitles?: boolean;
}) {
  const [frameState, setFrameState] = useState<{ frame: number; seq: number }>({
    frame: initialFrame,
    seq: 0,
  });
  const frame = frameState.frame;
  const [audioEnv, setAudioEnv] = useState<RokiAudioEnvData | null>(null);
  const [subs, setSubs] = useState<SubtitlesData | null>(null);
  const frameResolveRef = useRef<(() => void) | null>(null);
  const motionBlurOverrideRef = useRef<MotionBlurOverrideRef>({ forcedVelocity: null });

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/story/roki_audio_env.json").then((r) => r.json()),
      fetch("/story/roki_subtitles.json").then((r) => r.json()),
    ])
      .then(([envData, subData]) => {
        if (!active) return;
        setAudioEnv(envData as RokiAudioEnvData);
        setSubs(subData as SubtitlesData);
        window.__ROKI_TOTAL_FRAMES = ROKI_TOTAL_FRAMES;
        setTimeout(() => {
          window.__ROKI_READY = true;
        }, 350);
      })
      .catch((err) => console.error("Failed loading Roki film data:", err));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    window.__SET_FRAME = (nextFrame: number) => {
      return new Promise<number>((resolve) => {
        frameResolveRef.current = () => {
          requestAnimationFrame(() => resolve(nextFrame));
        };
        setFrameState((prev) => ({ frame: nextFrame, seq: prev.seq + 1 }));
      });
    };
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

  const { shot, progress } = useMemo(() => getRokiShotAtFrame(frame), [frame]);
  const activeCue = useMemo(() => findActiveCue(subs, frame), [subs, frame]);

  // Smooth rack-focus target interpolation when focusTargetEnd is provided!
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
      bloomIntensity: shot.set === "nicu" ? 0.6 : shot.isFlashback === "warm" ? 0.56 : 0.46,
      motionBlurEnabled: true,
      motionBlurStrength: 0.78,
      vignetteDarkness: shot.set === "nicu" ? 0.44 : 0.46,
      rimLightIntensity: shot.rimIntensity,
    }),
    [shot]
  );

  // Intentional Cinema Transitions (opening fade-in, smooth warm-white memory dissolves,
  // solemn dark dips into/out of NICU blackout, and dignified final silence fade-out!)
  let darkOpacity = 0;
  let whiteFlashOpacity = 0;
  if (frame < 12) {
    darkOpacity = 1 - frame / 12;
  } else if (frame > ROKI_TOTAL_FRAMES - 30) {
    darkOpacity = Math.min(1, (frame - (ROKI_TOTAL_FRAMES - 30)) / 30);
  } else {
    for (let i = 0; i < ROKI_SHOTS.length; i++) {
      const s = ROKI_SHOTS[i];
      if (!s.transitionIn || s.transitionIn === "none") continue;
      const dist = Math.abs(frame - s.startFrame);
      const halfSpan = s.transitionIn === "whiteFlash" ? 7 : 9;
      if (dist <= halfSpan) {
        // Smooth cosine bell peaking gently right across the cut boundary!
        const bell = Math.pow(Math.cos((dist / halfSpan) * (Math.PI * 0.5)), 1.6);
        if (s.transitionIn === "whiteFlash") {
          whiteFlashOpacity = Math.max(whiteFlashOpacity, bell * 0.84);
        } else if (s.transitionIn === "darkFade") {
          darkOpacity = Math.max(darkOpacity, bell * 0.9);
        }
      }
    }
  }

  const canvasFilter =
    shot.isFlashback === "warm"
      ? "sepia(0.06) saturate(1.06) contrast(1.02)"
      : shot.isFlashback === "cool"
        ? "saturate(0.95) contrast(1.03)"
        : "none";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
        background: "#07080c",
      }}
    >
      <div style={{ width: "100%", height: "100%", filter: canvasFilter }}>
        <Canvas
        shadows="percentage"
        dpr={1}
        camera={{
          position: shot.cameraStart,
          fov: shot.fovStart,
          near: 0.1,
          far: 60,
        }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
        }}
      >
        <RokiFilmScene
          frame={frame}
          audioEnv={audioEnv}
          motionBlurOverrideRef={motionBlurOverrideRef}
        />
        <CinematicPostFX
          settings={postFX}
          focusTarget={dynamicFocusTarget}
          worldFocusRange={shot.worldFocusRange}
          motionBlurOverrideRef={motionBlurOverrideRef}
        />
      </Canvas>
      </div>

      {/* Subtle Flashback Atmosphere Edge Halo (Warm golden memory mist vs cool hospital flashback) */}
      {shot.isFlashback === "warm" && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background:
              "radial-gradient(ellipse at center, rgba(255,232,190,0) 56%, rgba(255,216,154,0.16) 100%)",
            pointerEvents: "none",
          }}
        />
      )}
      {shot.isFlashback === "cool" && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background:
              "radial-gradient(ellipse at center, rgba(160,205,255,0) 60%, rgba(110,165,230,0.11) 100%)",
            pointerEvents: "none",
          }}
        />
      )}

      {/* Optional QA Preview Subtitles matching steady ASS MarginV=420 (74.5% from top) */}
      {showSubtitles && activeCue && (
        <div
          style={{
            position: "fixed",
            left: "10%",
            right: "10%",
            bottom: "21.8%",
            textAlign: "center",
            pointerEvents: "none",
            fontFamily: '"Segoe UI", sans-serif',
            fontWeight: 800,
            fontSize: "48px",
            lineHeight: 1.25,
            wordWrap: "break-word",
            color: "#ffffff",
            textShadow:
              "0 4px 12px rgba(0,0,0,0.92), -3px -3px 0 #0a0c10, 3px -3px 0 #0a0c10, -3px 3px 0 #0a0c10, 3px 3px 0 #0a0c10",
          }}
        >
          {activeCue.words.map((w, idx) => {
            const isActive = frame >= w.startFrame && frame <= w.endFrame;
            return (
              <span
                key={idx}
                style={{
                  color: isActive ? "#ffd97d" : "#ffffff",
                  marginRight: "0.24em",
                }}
              >
                {w.word}
              </span>
            );
          })}
        </div>
      )}

      {/* Soft Pearlescent White Memory Dissolve Overlay */}
      {whiteFlashOpacity > 0.005 && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background:
              "radial-gradient(circle at center, #fffdf7 0%, #fff4dc 65%, #ffe9c4 100%)",
            opacity: whiteFlashOpacity,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Subtle Cinematic Dark Fade / NICU Dip Overlay */}
      {darkOpacity > 0.005 && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "#06070a",
            opacity: darkOpacity,
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
}
