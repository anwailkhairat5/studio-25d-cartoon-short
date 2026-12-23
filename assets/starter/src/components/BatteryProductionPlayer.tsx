import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { BatteryAudioEnvData, BatteryFilmScene } from "./BatteryFilmScene";
import { CinematicPostFX, MotionBlurOverrideRef } from "./CinematicPostFX";
import { BATTERY_TOTAL_FRAMES, getBatteryShotAtFrame } from "../story/batteryStory";
import { SubtitlesData, SubtitleCue } from "./HadiahProductionPlayer";
import { PostFXSettings } from "../types/studio";

declare global {
  interface Window {
    __BATTERY_READY?: boolean;
    __BATTERY_TOTAL_FRAMES?: number;
    __SET_FRAME?: (frame: number) => Promise<number>;
  }
}

function findActiveCue(subs: SubtitlesData | null, frame: number): SubtitleCue | null {
  if (!subs) return null;
  for (let i = 0; i < subs.cues.length; i++) {
    const c = subs.cues[i];
    if (frame >= c.startFrame && frame <= c.endFrame) return c;
  }
  return null;
}

/**
 * Full-Bleed 1080x1920 Deterministic Headless Render Stage for:
 * "What If You Could See Everyone's Remaining Battery Above Their Head?"
 * URL: /?mode=battery&render=1&subs=1
 */
export function BatteryHeadlessRenderer({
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
  const [audioEnv, setAudioEnv] = useState<BatteryAudioEnvData | null>(null);
  const [subs, setSubs] = useState<SubtitlesData | null>(null);
  const frameResolveRef = useRef<(() => void) | null>(null);
  const motionBlurOverrideRef = useRef<MotionBlurOverrideRef>({ forcedVelocity: null });

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/story/battery_audio_env.json").then((r) => r.json()),
      fetch("/story/battery_subtitles.json").then((r) => r.json()),
    ])
      .then(([envData, subData]) => {
        if (!active) return;
        setAudioEnv(envData as BatteryAudioEnvData);
        setSubs(subData as SubtitlesData);
        window.__BATTERY_TOTAL_FRAMES = BATTERY_TOTAL_FRAMES;
        setTimeout(() => {
          window.__BATTERY_READY = true;
        }, 350);
      })
      .catch((err) => console.error("Failed loading battery film data:", err));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    window.__SET_FRAME = (nextFrame: number) =>
      new Promise<number>((resolve) => {
        frameResolveRef.current = () => {
          requestAnimationFrame(() => resolve(nextFrame));
        };
        setFrameState((prev) => ({ frame: nextFrame, seq: prev.seq + 1 }));
      });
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

  const { shot, progress } = useMemo(() => getBatteryShotAtFrame(frame), [frame]);
  const activeCue = useMemo(() => findActiveCue(subs, frame), [subs, frame]);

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
      bloomIntensity: frame >= 1450 ? 0.56 : 0.46,
      motionBlurEnabled: true,
      motionBlurStrength: 0.78,
      vignetteDarkness: 0.42,
      rimLightIntensity: 1.35,
    }),
    [shot, frame]
  );

  return (
    <div style={{ position: "fixed", inset: 0, background: "#0d111a", overflow: "hidden" }}>
      <Canvas
        shadows="percentage"
        dpr={1}
        camera={{ position: [2.8, 1.3, 4.8], fov: 38, near: 0.1, far: 120 }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <BatteryFilmScene frame={frame} audioEnv={audioEnv} motionBlurOverrideRef={motionBlurOverrideRef} />
        <CinematicPostFX
          settings={postFX}
          focusTarget={dynamicFocusTarget}
          worldFocusRange={1.6}
          motionBlurOverrideRef={motionBlurOverrideRef}
        />
      </Canvas>

      {/* Karaoke Highlight Subtitles in 9:16 Safe Zone (bottom ~74%, steady non-jumping position) */}
      {showSubtitles && activeCue && (
        <div
          style={{
            position: "absolute",
            left: "8%",
            right: "8%",
            bottom: "21%",
            textAlign: "center",
            pointerEvents: "none",
          }}
        >
          <span
            style={{
              display: "inline-block",
              maxWidth: "100%",
              fontFamily: "'Segoe UI', sans-serif",
              fontWeight: 800,
              fontSize: "22px",
              lineHeight: 1.3,
              wordBreak: "normal",
              textShadow: "0 3px 10px rgba(0,0,0,0.92), -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000",
            }}
          >
            {activeCue.words.map((w, wi) => {
              const spoken = frame >= w.startFrame;
              return (
                <span key={wi} style={{ color: spoken ? "#ffd85c" : "#ffffff", marginRight: "7px" }}>
                  {w.word}
                </span>
              );
            })}
          </span>
        </div>
      )}
    </div>
  );
}
