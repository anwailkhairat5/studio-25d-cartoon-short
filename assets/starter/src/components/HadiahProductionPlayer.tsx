import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { AudioEnvData, HadiahFilmScene } from "./HadiahFilmScene";
import { CinematicPostFX, MotionBlurOverrideRef } from "./CinematicPostFX";
import {
  getHadiahShotAtFrame,
  HADIAH_FPS,
  HADIAH_SHOTS,
  HADIAH_TOTAL_FRAMES,
} from "../story/hadiahStory";
import { PostFXSettings } from "../types/studio";

export interface SubtitleWord {
  word: string;
  start: number;
  end: number;
  startFrame: number;
  endFrame: number;
}

export interface SubtitleCue {
  start: number;
  end: number;
  startFrame: number;
  endFrame: number;
  text: string;
  words: SubtitleWord[];
}

export interface SubtitlesData {
  fps: number;
  duration: number;
  totalFrames: number;
  cues: SubtitleCue[];
}

declare global {
  interface Window {
    __HADIAH_READY?: boolean;
    __HADIAH_TOTAL_FRAMES?: number;
    __SET_FRAME?: (frame: number) => Promise<number>;
  }
}

function findActiveCue(subs: SubtitlesData | null, frame: number): SubtitleCue | null {
  if (!subs) return null;
  for (let i = 0; i < subs.cues.length; i++) {
    const c = subs.cues[i];
    if (frame >= c.startFrame - 1 && frame <= c.endFrame + 3) {
      return c;
    }
  }
  return null;
}

/**
 * Pure Full-Bleed 1080x1920 Deterministic Headless Render Stage
 * Activated via URL: /?mode=hadiah&render=1&subs=1
 */
export function HadiahHeadlessRenderer({
  initialFrame = 0,
  showSubtitles = true,
}: {
  initialFrame?: number;
  showSubtitles?: boolean;
}) {
  const [frameState, setFrameState] = useState<{ frame: number; seq: number }>({
    frame: initialFrame,
    seq: 0,
  });
  const frame = frameState.frame;
  const [audioEnv, setAudioEnv] = useState<AudioEnvData | null>(null);
  const [subs, setSubs] = useState<SubtitlesData | null>(null);
  const frameResolveRef = useRef<(() => void) | null>(null);
  const motionBlurOverrideRef = useRef<MotionBlurOverrideRef>({ forcedVelocity: null });

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/story/hadiah_audio_env.json").then((r) => r.json()),
      fetch("/story/hadiah_subtitles.json").then((r) => r.json()),
    ])
      .then(([envData, subData]) => {
        if (!active) return;
        setAudioEnv(envData as AudioEnvData);
        setSubs(subData as SubtitlesData);
        window.__HADIAH_TOTAL_FRAMES = HADIAH_TOTAL_FRAMES;
        setTimeout(() => {
          window.__HADIAH_READY = true;
        }, 350);
      })
      .catch((err) => console.error("Failed loading film data:", err));
    return () => {
      active = false;
    };
  }, []);

  // Expose deterministic frame stepper for Playwright renderer (1 rAF after React commit!)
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

  const { shot } = useMemo(() => getHadiahShotAtFrame(frame), [frame]);
  const activeCue = useMemo(() => findActiveCue(subs, frame), [subs, frame]);

  const postFX: PostFXSettings = useMemo(
    () => ({
      dofEnabled: true,
      bokehScale: shot.bokehScale,
      focalLength: 0.032,
      bloomIntensity: 0.58,
      motionBlurEnabled: false, // Clean sharp deterministic per-frame render without cross-cut streaks
      motionBlurStrength: 0,
      vignetteDarkness: shot.set === "hospital" ? 0.34 : 0.52,
      rimLightIntensity: shot.rimIntensity,
    }),
    [shot]
  );

  // Subtle opening fade-in (f0-f10) & closing fade-to-black (f5285-f5303)
  let fadeOpacity = 0;
  if (frame < 10) fadeOpacity = 1 - frame / 10;
  else if (frame > HADIAH_TOTAL_FRAMES - 18) {
    fadeOpacity = Math.min(1, (frame - (HADIAH_TOTAL_FRAMES - 18)) / 18);
  }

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
        <HadiahFilmScene
          frame={frame}
          audioEnv={audioEnv}
          freeOrbit={false}
          motionBlurOverrideRef={motionBlurOverrideRef}
        />
        <CinematicPostFX
          settings={postFX}
          focusTarget={shot.focusTarget}
          worldFocusRange={shot.worldFocusRange}
          motionBlurOverrideRef={motionBlurOverrideRef}
        />
      </Canvas>

      {/* Crisp Editorial 9:16 Vertical Subtitles (60-70% smart placement, +15% larger readable font!) */}
      {showSubtitles && activeCue && (
        <div
          style={{
            position: "absolute",
            left: "8%",
            right: "8%",
            bottom: "21.5%",
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
            zIndex: 20,
          }}
        >
          <div
            style={{
              background: "rgba(9, 11, 18, 0.72)",
              border: "1.5px solid rgba(255, 255, 255, 0.14)",
              borderRadius: "24px",
              padding: "16px 28px",
              textAlign: "center",
              boxShadow: "0 10px 28px rgba(0, 0, 0, 0.52)",
              maxWidth: "100%",
            }}
          >
            <div
              style={{
                fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif",
                fontSize: "46px",
                fontWeight: 800,
                lineHeight: 1.3,
                letterSpacing: "-0.01em",
                color: "#f7f8fc",
                textShadow: "0 3px 12px rgba(0,0,0,0.9)",
              }}
            >
              {activeCue.words.map((w, idx) => {
                const isActive = frame >= w.startFrame - 1 && frame <= w.endFrame + 2;
                const isSpoken = frame > w.endFrame + 2;
                return (
                  <span
                    key={idx}
                    style={{
                      color: isActive ? "#ffd982" : isSpoken ? "#ffffff" : "rgba(232,238,250,0.82)",
                      display: "inline-block",
                      marginRight: "0.26em",
                    }}
                  >
                    {w.word}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Cinema Opening / Closing Fade Overlay */}
      {fadeOpacity > 0.005 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "#040508",
            opacity: fadeOpacity,
            pointerEvents: "none",
            zIndex: 30,
          }}
        />
      )}
    </div>
  );
}

/**
 * Interactive 9:16 Film Preview Stage (embedded inside main Studio App)
 */
export function HadiahInteractiveCanvas({
  frame,
  freeOrbit,
  showSubtitles,
}: {
  frame: number;
  freeOrbit: boolean;
  showSubtitles: boolean;
}) {
  const [audioEnv, setAudioEnv] = useState<AudioEnvData | null>(null);
  const [subs, setSubs] = useState<SubtitlesData | null>(null);
  const motionBlurOverrideRef = useRef<MotionBlurOverrideRef>({ forcedVelocity: null });

  useEffect(() => {
    Promise.all([
      fetch("/story/hadiah_audio_env.json").then((r) => r.json()),
      fetch("/story/hadiah_subtitles.json").then((r) => r.json()),
    ])
      .then(([e, s]) => {
        setAudioEnv(e as AudioEnvData);
        setSubs(s as SubtitlesData);
      })
      .catch(() => {});
  }, []);

  const { shot } = useMemo(() => getHadiahShotAtFrame(frame), [frame]);
  const activeCue = useMemo(() => findActiveCue(subs, frame), [subs, frame]);

  const postFX: PostFXSettings = useMemo(
    () => ({
      dofEnabled: true,
      bokehScale: shot.bokehScale,
      focalLength: 0.032,
      bloomIntensity: 0.58,
      motionBlurEnabled: false,
      motionBlurStrength: 0,
      vignetteDarkness: shot.set === "hospital" ? 0.34 : 0.52,
      rimLightIntensity: shot.rimIntensity,
    }),
    [shot]
  );

  return (
    <>
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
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
        <HadiahFilmScene
          frame={frame}
          audioEnv={audioEnv}
          freeOrbit={freeOrbit}
          motionBlurOverrideRef={motionBlurOverrideRef}
        />
        <OrbitControls
          makeDefault
          enabled={freeOrbit}
          enableDamping
          dampingFactor={0.08}
          minDistance={0.9}
          maxDistance={10}
          target={[0, 1.25, -0.3]}
        />
        <CinematicPostFX
          settings={postFX}
          focusTarget={shot.focusTarget}
          worldFocusRange={shot.worldFocusRange}
          motionBlurOverrideRef={motionBlurOverrideRef}
        />
      </Canvas>

      {showSubtitles && activeCue && (
        <div
          style={{
            position: "absolute",
            left: "7%",
            right: "7%",
            bottom: "12%",
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
            zIndex: 12,
          }}
        >
          <div
            style={{
              background: "rgba(9, 11, 18, 0.65)",
              backdropFilter: "blur(6px)",
              border: "1px solid rgba(255, 255, 255, 0.14)",
              borderRadius: "14px",
              padding: "9px 15px",
              textAlign: "center",
              boxShadow: "0 8px 24px rgba(0, 0, 0, 0.5)",
            }}
          >
            <div
              style={{
                fontFamily: "'Segoe UI', system-ui, sans-serif",
                fontSize: "clamp(12px, 1.8vw, 17px)",
                fontWeight: 800,
                lineHeight: 1.32,
                color: "#f7f8fc",
              }}
            >
              {activeCue.words.map((w, idx) => {
                const isActive = frame >= w.startFrame - 1 && frame <= w.endFrame + 2;
                return (
                  <span
                    key={idx}
                    style={{
                      color: isActive ? "#ffd982" : "#f7f8fc",
                      marginRight: "0.26em",
                    }}
                  >
                    {w.word}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Subtle Progress Bar */}
      <div className="story-progress-track">
        <div
          className="story-progress-fill"
          style={{ width: `${Math.min(100, (frame / HADIAH_TOTAL_FRAMES) * 100)}%` }}
        />
      </div>
    </>
  );
}

export { HADIAH_FPS, HADIAH_SHOTS, HADIAH_TOTAL_FRAMES };
