import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
  Camera,
  Clapperboard,
  Compass,
  Eye,
  EyeOff,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  AspectRatioMode,
  CapturedFrame,
  CastMode,
  CharacterControlState,
  EnvironmentMode,
  ExpressionId,
  MouthViseme,
  PoseId,
  PostFXSettings,
  ShotPreset,
  ShotPresetId,
} from "./types/studio";
import { POSE_PRESETS, SHOT_PRESETS, SHOT_PRESET_LIST } from "./presets/shots";
import { StudioRoom } from "./components/StudioRoom";
import { CityEnvironment } from "./components/CityEnvironment";
import { CityNPCs } from "./components/CityNPCs";
import { Character25D, LipSyncLiveSignal } from "./components/Character25D";
import { CharacterGirl25D } from "./components/CharacterGirl25D";
import { StoryDirectorScene } from "./components/StoryDirectorScene";
import { StudioLighting } from "./components/StudioLighting";
import { CinematicPostFX, MotionBlurOverrideRef } from "./components/CinematicPostFX";
import { CameraRig, CaptureBridge } from "./components/CameraRig";
import { ComparisonModal, DirectorSidebar } from "./components/DirectorHUD";
import {
  CITY_STORY_BEATS,
  CITY_STORY_DURATION,
  getActiveStoryBeat,
} from "./story/cityStory";
import { StorySFXEngine } from "./story/sfxEngine";

function waitAnimationFrames(count: number): Promise<void> {
  return new Promise((resolve) => {
    let remaining = count;
    const step = () => {
      remaining -= 1;
      if (remaining <= 0) resolve();
      else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

export default function App() {
  const [envMode, setEnvMode] = useState<EnvironmentMode>("city");
  const [storyMode, setStoryMode] = useState<boolean>(true);
  const [storyPlaying, setStoryPlaying] = useState<boolean>(false);
  const [storyTime, setStoryTime] = useState<number>(0);
  const [storySoundOn, setStorySoundOn] = useState<boolean>(true);

  const [activeShotId, setActiveShotId] = useState<ShotPresetId>("frame1_medium");
  const [castMode, setCastMode] = useState<CastMode>("duo");
  const [aspectRatio, setAspectRatio] = useState<AspectRatioMode>("16:9");
  const [freeOrbit, setFreeOrbit] = useState(false);
  const [showViewfinder, setShowViewfinder] = useState(true);

  const initialShot = SHOT_PRESETS.frame1_medium;
  const [control, setControl] = useState<CharacterControlState>({
    expression: initialShot.character.expression,
    pose: initialShot.character.pose,
    autoBlink: true,
    eyeGazeX: initialShot.character.eyeGazeX,
    eyeGazeY: initialShot.character.eyeGazeY,
    mouthOverride: initialShot.character.mouthOverride,
    lipSyncMode: "off",
    joints: { ...initialShot.character.joints },
  });

  const [postFX, setPostFX] = useState<PostFXSettings>({
    dofEnabled: true,
    bokehScale: initialShot.bokehScale,
    focalLength: initialShot.focalLength,
    bloomIntensity: 0.65,
    motionBlurEnabled: true,
    motionBlurStrength: initialShot.motionBlurStrength,
    vignetteDarkness: 0.48,
    rimLightIntensity: 6.4,
  });

  const [isCapturing, setIsCapturing] = useState(false);
  const [captureStatus, setCaptureStatus] = useState<string>("");
  const [capturedFrames, setCapturedFrames] = useState<CapturedFrame[]>([]);
  const [showGallery, setShowGallery] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [lipSyncMeter, setLipSyncMeter] = useState<{ volume: number; viseme: MouthViseme }>({
    volume: 0,
    viseme: "neutral",
  });

  const storyTimeRef = useRef<number>(0);
  const lastTriggeredBeatIdRef = useRef<string | null>(null);
  const sfxRef = useRef<StorySFXEngine | null>(null);

  const lipSyncRef = useRef<LipSyncLiveSignal>({
    volume: 0,
    spectralCentroid: 0.5,
    activeViseme: "neutral",
  });
  const motionBlurOverrideRef = useRef<MotionBlurOverrideRef>({
    forcedVelocity: null,
  });
  const captureBridgeRef = useRef<CaptureBridge | null>(null);

  const activeShot = SHOT_PRESETS[activeShotId];
  const { beat: activeBeat } = getActiveStoryBeat(storyTime);

  // Initialize & dispose Web Audio SFX engine cleanly
  useEffect(() => {
    sfxRef.current = new StorySFXEngine();
    return () => {
      sfxRef.current?.dispose();
      sfxRef.current = null;
    };
  }, []);

  // Story Playback Clock + Beat SFX Trigger
  useEffect(() => {
    if (!storyMode || !storyPlaying) {
      sfxRef.current?.stopCityAmbience();
      return;
    }

    if (storySoundOn) {
      sfxRef.current?.startCityAmbience();
    }

    let rafId = 0;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastNow) * 0.001, 0.05);
      lastNow = now;

      let next = storyTimeRef.current + dt;
      if (next >= CITY_STORY_DURATION) {
        next = 0;
        lastTriggeredBeatIdRef.current = null;
      }
      storyTimeRef.current = next;
      setStoryTime(next);

      const { beat } = getActiveStoryBeat(next);
      if (lastTriggeredBeatIdRef.current !== beat.id) {
        lastTriggeredBeatIdRef.current = beat.id;
        if (storySoundOn) {
          sfxRef.current?.playBeatCue(beat.id);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      sfxRef.current?.stopCityAmbience();
    };
  }, [storyMode, storyPlaying, storySoundOn]);

  const handleTogglePlayStory = useCallback(() => {
    setEnvMode("city");
    setStoryMode(true);
    setFreeOrbit(false);
    setStoryPlaying((prev) => {
      const next = !prev;
      if (next) {
        lastTriggeredBeatIdRef.current = null;
        if (storyTimeRef.current >= CITY_STORY_DURATION - 0.1) {
          storyTimeRef.current = 0;
          setStoryTime(0);
        }
      }
      return next;
    });
  }, []);

  const handleJumpToBeat = useCallback(
    (startSec: number, beatId: string) => {
      setEnvMode("city");
      setStoryMode(true);
      setFreeOrbit(false);
      storyTimeRef.current = startSec + 0.05;
      setStoryTime(startSec + 0.05);
      lastTriggeredBeatIdRef.current = beatId;
      if (storySoundOn && storyPlaying) {
        sfxRef.current?.playBeatCue(beatId);
      }
    },
    [storySoundOn, storyPlaying]
  );

  const handleRestartStory = useCallback(() => {
    storyTimeRef.current = 0;
    setStoryTime(0);
    lastTriggeredBeatIdRef.current = null;
    setEnvMode("city");
    setStoryMode(true);
    setFreeOrbit(false);
    setStoryPlaying(true);
  }, []);

  const applyShotPreset = useCallback((shot: ShotPreset) => {
    setStoryPlaying(false);
    setStoryMode(false);
    setActiveShotId(shot.id);
    setFreeOrbit(false);
    setControl((prev) => ({
      ...prev,
      expression: shot.character.expression,
      pose: shot.character.pose,
      eyeGazeX: shot.character.eyeGazeX,
      eyeGazeY: shot.character.eyeGazeY,
      mouthOverride: shot.character.mouthOverride,
      lipSyncMode: "off",
      joints: { ...shot.character.joints },
    }));
    setPostFX((prev) => ({
      ...prev,
      bokehScale: shot.bokehScale,
      focalLength: shot.focalLength,
      motionBlurStrength: shot.motionSweep ? shot.motionBlurStrength : 0.35,
    }));
  }, []);

  // Manual Rig Audio Lip-Sync Loop
  useEffect(() => {
    if (storyMode) return;
    let rafId = 0;
    let audioCtx: AudioContext | null = null;
    let stream: MediaStream | null = null;
    let analyser: AnalyserNode | null = null;
    let freqData: Uint8Array<ArrayBuffer> | null = null;

    setMicError(null);

    const start = async () => {
      if (control.lipSyncMode === "mic") {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          audioCtx = new AudioContext();
          const source = audioCtx.createMediaStreamSource(stream);
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        } catch {
          setMicError("Akses mikrofon ditolak/tidak tersedia. Gunakan mode 'Sim VO'.");
          setControl((prev) => ({ ...prev, lipSyncMode: "off" }));
          return;
        }
      }

      const startTime = performance.now();
      let meterTick = 0;

      const loop = (now: number) => {
        const elapsed = (now - startTime) * 0.001;

        if (control.lipSyncMode === "simulated") {
          const phraseGate = Math.sin(elapsed * 1.45) > -0.35 ? 1 : 0.08;
          const syllable =
            (Math.sin(elapsed * 13.5) * 0.45 +
              Math.sin(elapsed * 21.0 + 1.2) * 0.35 +
              Math.cos(elapsed * 7.8) * 0.2 +
              1.0) *
            0.5;
          const vol = Math.min(1, Math.max(0, phraseGate * syllable * 0.92));
          const centroid =
            (Math.sin(elapsed * 5.2) * 0.5 + 0.5) * 0.65 +
            (Math.cos(elapsed * 11.4) * 0.5 + 0.5) * 0.35;

          lipSyncRef.current.volume = vol;
          lipSyncRef.current.spectralCentroid = centroid;
        } else if (control.lipSyncMode === "mic" && analyser && freqData) {
          analyser.getByteFrequencyData(freqData);
          let sum = 0;
          let weighted = 0;
          const len = freqData.length;
          for (let i = 0; i < len; i++) {
            const v = freqData[i] / 255;
            sum += v;
            weighted += v * (i / len);
          }
          const avg = sum / len;
          const vol = Math.min(1, avg * 3.4);
          const centroid = sum > 0.001 ? Math.min(1, (weighted / sum) * 2.2) : 0.5;
          lipSyncRef.current.volume = vol;
          lipSyncRef.current.spectralCentroid = centroid;
        } else {
          lipSyncRef.current.volume = 0;
        }

        meterTick++;
        if (meterTick % 4 === 0) {
          setLipSyncMeter({
            volume: lipSyncRef.current.volume,
            viseme: lipSyncRef.current.activeViseme,
          });
        }

        rafId = requestAnimationFrame(loop);
      };

      rafId = requestAnimationFrame(loop);
    };

    start();

    return () => {
      cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (audioCtx) void audioCtx.close();
    };
  }, [control.lipSyncMode, storyMode]);

  // Generate 3 Test Frames (works in Rig Test Mode)
  const handleGenerateAllThreeFrames = useCallback(async () => {
    setStoryPlaying(false);
    setStoryMode(false);
    await waitAnimationFrames(3);
    if (!captureBridgeRef.current || isCapturing) return;

    setIsCapturing(true);
    setFreeOrbit(false);
    const results: CapturedFrame[] = [];

    try {
      for (const shot of SHOT_PRESET_LIST) {
        setCaptureStatus(`Merender ${shot.badge}: ${shot.shortLabel}...`);
        setActiveShotId(shot.id);
        setControl({
          expression: shot.character.expression,
          pose: shot.character.pose,
          autoBlink: false,
          eyeGazeX: shot.character.eyeGazeX,
          eyeGazeY: shot.character.eyeGazeY,
          mouthOverride: shot.character.mouthOverride,
          lipSyncMode: "off",
          joints: { ...shot.character.joints },
        });
        setPostFX((prev) => ({
          ...prev,
          dofEnabled: true,
          bokehScale: shot.bokehScale,
          focalLength: shot.focalLength,
          motionBlurEnabled: true,
          motionBlurStrength: shot.motionSweep ? shot.motionBlurStrength : 0.0,
        }));

        await waitAnimationFrames(4);
        captureBridgeRef.current.snapCameraToShot(shot);
        await waitAnimationFrames(22);
        captureBridgeRef.current.snapCameraToShot(shot);
        await waitAnimationFrames(4);

        const dataUrl = captureBridgeRef.current.captureCanvasDataUrl();
        results.push({
          id: shot.id,
          badge: shot.badge,
          title: shot.title,
          description: shot.description,
          dataUrl,
          specs: `FOV ${shot.fov}mm · Bokeh ${shot.bokehScale.toFixed(1)} · MotionBlur ${
            shot.motionSweep ? shot.motionBlurStrength.toFixed(2) : "OFF"
          }`,
          capturedAt: new Date().toLocaleTimeString(),
        });
      }

      setCapturedFrames(results);
      setShowGallery(true);
    } finally {
      setIsCapturing(false);
      setCaptureStatus("");
      setControl((prev) => ({ ...prev, autoBlink: true }));
    }
  }, [isCapturing]);

  const handleCaptureCurrent = useCallback(() => {
    const canvas = document.querySelector("canvas");
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const frame: CapturedFrame = {
      id: activeShot.id,
      badge: storyMode ? activeBeat.label.split("·")[0].trim() : activeShot.badge,
      title: storyMode ? activeBeat.label : activeShot.title,
      description: storyMode ? activeBeat.dialogue : activeShot.description,
      dataUrl,
      specs: storyMode
        ? `${storyTime.toFixed(1)}s · Bokeh ${activeBeat.bokehScale.toFixed(1)}`
        : `FOV ${activeShot.fov}mm · Bokeh ${postFX.bokehScale.toFixed(1)}`,
      capturedAt: new Date().toLocaleTimeString(),
    };
    setCapturedFrames((prev) => {
      const filtered = prev.filter((item) => item.id !== frame.id);
      return [...filtered, frame].sort((a, b) => a.badge.localeCompare(b.badge));
    });
  }, [activeShot, postFX.bokehScale, storyMode, activeBeat, storyTime]);

  const handleDownloadFrame = useCallback(
    (frame: CapturedFrame) => {
      const link = document.createElement("a");
      link.href = frame.dataUrl;
      link.download = `${frame.id}_${aspectRatio.replace(":", "x")}.png`;
      link.click();
    },
    [aspectRatio]
  );

  const handleDownloadAll = useCallback(() => {
    capturedFrames.forEach((f, idx) => {
      setTimeout(() => handleDownloadFrame(f), idx * 180);
    });
  }, [capturedFrames, handleDownloadFrame]);

  // Effective PostFX settings (driven by Story Beat in Story Mode, or live sliders in Rig Mode)
  const effectivePostFX: PostFXSettings = storyMode
    ? {
        ...postFX,
        bokehScale: activeBeat.bokehScale,
        motionBlurStrength: storyPlaying ? activeBeat.motionBlur : 0.25,
      }
    : postFX;
  const effectiveFocusTarget = storyMode ? activeBeat.focusTarget : activeShot.focusTarget;
  const effectiveFocusRange = storyMode ? activeBeat.worldFocusRange : activeShot.worldFocusRange;

  return (
    <div className="app-shell">
      {/* ================= LEFT 3D CINEMATIC STAGE ================= */}
      <main className="viewport-column">
        <header className="viewport-header">
          <div className="brand-badge">
            <span className="brand-dot" />
            <div>
              <div className="brand-title">Studio 2.5D Hybrid</div>
              <div className="brand-sub">
                {storyMode ? "Cerita Kota: Salah Kode di Trotoar (11.5s)" : "Mode Uji Rig & Kamera"}
              </div>
            </div>
          </div>

          <div className="viewport-pills">
            {/* Environment Switcher */}
            <div className="pill-group">
              <button
                className={`pill-btn ${envMode === "city" ? "active" : ""}`}
                onClick={() => setEnvMode("city")}
              >
                Perkotaan
              </button>
              <button
                className={`pill-btn ${envMode === "studio" ? "active" : ""}`}
                onClick={() => {
                  setStoryPlaying(false);
                  setStoryMode(false);
                  setEnvMode("studio");
                }}
              >
                Studio
              </button>
            </div>

            {/* Mode Switcher: Cerita vs Tes Rig */}
            <div className="pill-group">
              <button
                className={`pill-btn ${storyMode ? "active" : ""}`}
                onClick={() => {
                  setEnvMode("city");
                  setStoryMode(true);
                }}
              >
                Cerita 11.5s
              </button>
              <button
                className={`pill-btn ${!storyMode ? "active" : ""}`}
                onClick={() => {
                  setStoryPlaying(false);
                  setStoryMode(false);
                }}
              >
                Tes Rig
              </button>
            </div>

            {/* Cast Switcher (when in Rig Test Mode) */}
            {!storyMode && (
              <div className="pill-group">
                {(
                  [
                    { id: "boy", label: "Cowok" },
                    { id: "girl", label: "Cewek" },
                    { id: "duo", label: "Duo" },
                  ] as Array<{ id: CastMode; label: string }>
                ).map((c) => (
                  <button
                    key={c.id}
                    className={`pill-btn ${castMode === c.id ? "active" : ""}`}
                    onClick={() => setCastMode(c.id)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}

            {/* Aspect Ratio Toggle */}
            <div className="pill-group">
              <button
                className={`pill-btn ${aspectRatio === "16:9" ? "active" : ""}`}
                onClick={() => setAspectRatio("16:9")}
              >
                16:9
              </button>
              <button
                className={`pill-btn ${aspectRatio === "9:16" ? "active" : ""}`}
                onClick={() => setAspectRatio("9:16")}
              >
                9:16
              </button>
            </div>

            {/* Orbit & Viewfinder */}
            <div className="pill-group">
              <button
                className={`pill-btn ${freeOrbit ? "active" : ""}`}
                onClick={() => setFreeOrbit((v) => !v)}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <Compass size={12} /> {freeOrbit ? "Orbit ON" : "Orbit"}
                </span>
              </button>
              <button
                className={`pill-btn ${showViewfinder ? "active" : ""}`}
                onClick={() => setShowViewfinder((v) => !v)}
              >
                {showViewfinder ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>
            </div>
          </div>
        </header>

        {/* Aspect-Locked 3D Canvas Viewport */}
        <div className="canvas-stage-wrapper">
          <div
            className={`canvas-frame ${
              aspectRatio === "16:9" ? "aspect-16-9" : "aspect-9-16"
            }`}
          >
            <Canvas
              shadows="percentage"
              dpr={[1, 2]}
              camera={{
                position: storyMode ? activeBeat.cameraStart : activeShot.cameraPosition,
                fov: storyMode ? activeBeat.fovStart : activeShot.fov,
                near: 0.1,
                far: 55,
              }}
              gl={{
                antialias: true,
                preserveDrawingBuffer: true,
                powerPreference: "high-performance",
              }}
            >
              <color
                attach="background"
                args={[envMode === "city" ? "#261f2d" : "#121620"]}
              />
              <fog
                attach="fog"
                args={[
                  envMode === "city" ? "#2e2432" : "#141822",
                  envMode === "city" ? 11.5 : 6.8,
                  envMode === "city" ? 26 : 15,
                ]}
              />

              <StudioLighting rimLightIntensity={postFX.rimLightIntensity} />

              {envMode === "city" ? (
                <>
                  <CityEnvironment storyTime={storyTime} />
                  <CityNPCs />
                </>
              ) : (
                <StudioRoom />
              )}

              {storyMode ? (
                <>
                  <StoryDirectorScene
                    storyTimeRef={storyTimeRef}
                    activeBeat={activeBeat}
                    isPlaying={storyPlaying}
                    freeOrbit={freeOrbit}
                    motionBlurOverrideRef={motionBlurOverrideRef}
                  />
                  <OrbitControls
                    makeDefault
                    enabled={freeOrbit}
                    enableDamping
                    dampingFactor={0.08}
                    minDistance={0.9}
                    maxDistance={9.5}
                    maxPolarAngle={Math.PI / 2 - 0.03}
                    target={[0, 1.25, 0]}
                  />
                </>
              ) : (
                <>
                  {castMode === "boy" && (
                    <Character25D
                      control={control}
                      lipSyncRef={lipSyncRef}
                      position={[0, 0, 0]}
                      freezeIdle={isCapturing}
                    />
                  )}
                  {castMode === "girl" && (
                    <CharacterGirl25D
                      control={control}
                      lipSyncRef={lipSyncRef}
                      position={[0, 0, 0]}
                      freezeIdle={isCapturing}
                    />
                  )}
                  {castMode === "duo" && (
                    <>
                      <Character25D
                        control={control}
                        lipSyncRef={lipSyncRef}
                        position={[-0.38, 0, -0.02]}
                        rotation={[0, 0.18, 0]}
                        freezeIdle={isCapturing}
                      />
                      <CharacterGirl25D
                        control={control}
                        lipSyncRef={lipSyncRef}
                        position={[0.38, 0, 0.02]}
                        rotation={[0, -0.18, 0]}
                        freezeIdle={isCapturing}
                      />
                    </>
                  )}

                  <CameraRig
                    activeShot={activeShot}
                    freeOrbit={freeOrbit}
                    isCapturing={isCapturing}
                    motionBlurOverrideRef={motionBlurOverrideRef}
                    captureBridgeRef={captureBridgeRef}
                  />
                </>
              )}

              <CinematicPostFX
                settings={effectivePostFX}
                focusTarget={effectiveFocusTarget}
                worldFocusRange={effectiveFocusRange}
                motionBlurOverrideRef={motionBlurOverrideRef}
              />
            </Canvas>

            {/* Cinematic Story Dialogue Subtitles + SFX Indicator */}
            {storyMode && (
              <>
                <div className="story-subtitle-wrap">
                  {activeBeat.speaker && (
                    <span
                      className={`story-speaker-tag ${
                        activeBeat.speaker === "Raka" ? "raka" : "mila"
                      }`}
                    >
                      {activeBeat.speaker}
                    </span>
                  )}
                  <div className="story-dialogue-line">“{activeBeat.dialogue}”</div>
                  <div className="story-sfx-pill">SFX: {activeBeat.sfxTag}</div>
                </div>
                <div className="story-progress-track">
                  <div
                    className="story-progress-fill"
                    style={{
                      width: `${Math.min(100, (storyTime / CITY_STORY_DURATION) * 100)}%`,
                    }}
                  />
                </div>
              </>
            )}

            {/* Non-destructive Viewfinder HUD Overlay */}
            {showViewfinder && (
              <div className="camera-hud-overlay">
                <div className="vf-corner vf-tl" />
                <div className="vf-corner vf-tr" />
                <div className="vf-corner vf-bl" />
                <div className="vf-corner vf-br" />

                <div className="camera-hud-top">
                  <span className="rec-badge">
                    <span
                      className={`rec-dot ${
                        isCapturing || storyPlaying ? "capturing" : ""
                      }`}
                    />
                    {isCapturing
                      ? captureStatus
                      : storyMode
                        ? `${activeBeat.label} · ${storyTime.toFixed(1)}s / ${CITY_STORY_DURATION.toFixed(1)}s`
                        : `${activeShot.badge} · ${activeShot.shortLabel}`}
                  </span>
                  <span>
                    {aspectRatio} · DOF {effectivePostFX.bokehScale.toFixed(1)}
                  </span>
                </div>

                <div className="camera-hud-bottom">
                  <span>
                    {storyMode
                      ? `SCENE: PERKOTAAN + 4 NPC`
                      : `EXP: ${control.expression.toUpperCase()} · POSE: ${control.pose.toUpperCase()}`}
                  </span>
                  <span>
                    {freeOrbit
                      ? "CAM: FREE ORBIT"
                      : storyMode
                        ? storyPlaying
                          ? "STORY: PLAYING"
                          : "STORY: PAUSED"
                        : activeShot.motionSweep
                          ? "CAM: DOLLY MOTION BLUR"
                          : "CAM: LOCKED SHOT"}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Director Action Bar */}
        <footer className="viewport-footer-bar">
          {storyMode ? (
            <>
              {/* Story Beat Quick-Jump Chips */}
              <div className="shot-switcher-bar">
                {CITY_STORY_BEATS.map((beat, idx) => (
                  <button
                    key={beat.id}
                    className={`shot-chip ${activeBeat.id === beat.id ? "active" : ""}`}
                    onClick={() => handleJumpToBeat(beat.startSec, beat.id)}
                  >
                    <span className="shot-num">0{idx + 1}</span>
                    {beat.startSec.toFixed(1)}s · {beat.speaker}
                  </button>
                ))}
              </div>

              {/* Story Playback Controls */}
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <button
                  className="ctrl-btn"
                  style={{
                    padding: "9px 11px",
                    background: "rgba(18, 22, 32, 0.9)",
                    color: "#f2f4f8",
                  }}
                  onClick={() => setStorySoundOn((s) => !s)}
                  title="Toggle SFX & Ambience Kota"
                >
                  {storySoundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
                </button>
                <button
                  className="ctrl-btn"
                  style={{
                    padding: "9px 11px",
                    background: "rgba(18, 22, 32, 0.9)",
                    color: "#f2f4f8",
                  }}
                  onClick={handleRestartStory}
                  title="Ulangi dari 0.0s"
                >
                  <RotateCcw size={14} />
                </button>
                <button className="primary-cta" onClick={handleTogglePlayStory}>
                  {storyPlaying ? (
                    <>
                      <Pause size={15} /> Pause Cerita
                    </>
                  ) : (
                    <>
                      <Play size={15} /> Play Cerita (11.5s)
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="shot-switcher-bar">
                {SHOT_PRESET_LIST.map((shot, idx) => (
                  <button
                    key={shot.id}
                    className={`shot-chip ${activeShotId === shot.id ? "active" : ""}`}
                    onClick={() => applyShotPreset(shot)}
                    disabled={isCapturing}
                  >
                    <span className="shot-num">0{idx + 1}</span>
                    {shot.shortLabel.replace(/^\d+\.\s*/, "")}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  className="ctrl-btn"
                  style={{
                    padding: "9px 13px",
                    background: "rgba(18, 22, 32, 0.9)",
                    color: "#f2f4f8",
                  }}
                  onClick={handleCaptureCurrent}
                  disabled={isCapturing}
                >
                  <Camera size={14} /> Snap Frame Ini
                </button>

                <button
                  className="primary-cta"
                  onClick={handleGenerateAllThreeFrames}
                  disabled={isCapturing}
                >
                  {isCapturing ? (
                    <>
                      <Loader2 size={15} className="spin" /> Rendering...
                    </>
                  ) : (
                    <>
                      <Clapperboard size={15} /> Generate 3 Test Frames
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </footer>
      </main>

      {/* ================= RIGHT DIRECTOR SIDEBAR ================= */}
      <DirectorSidebar
        control={control}
        postFX={postFX}
        capturedFrames={capturedFrames}
        lipSyncMeter={lipSyncMeter}
        micError={micError}
        onChangeExpression={(exp: ExpressionId) => {
          setStoryPlaying(false);
          setStoryMode(false);
          setControl((prev) => ({ ...prev, expression: exp, mouthOverride: null }));
        }}
        onChangePose={(pose: PoseId) => {
          setStoryPlaying(false);
          setStoryMode(false);
          setControl((prev) => ({
            ...prev,
            pose,
            joints: { ...POSE_PRESETS[pose] },
          }));
        }}
        onUpdateControl={(patch) => setControl((prev) => ({ ...prev, ...patch }))}
        onUpdateJoint={(key, val) => {
          setStoryPlaying(false);
          setStoryMode(false);
          setControl((prev) => ({
            ...prev,
            joints: { ...prev.joints, [key]: val },
          }));
        }}
        onUpdatePostFX={(patch) => setPostFX((prev) => ({ ...prev, ...patch }))}
        onToggleLipSync={(mode) => {
          setStoryPlaying(false);
          setStoryMode(false);
          setControl((prev) => ({
            ...prev,
            lipSyncMode: mode,
            mouthOverride: mode === "off" ? prev.mouthOverride : null,
          }));
        }}
        onOpenGallery={() => setShowGallery(true)}
        onDownloadFrame={handleDownloadFrame}
      />

      {showGallery && capturedFrames.length > 0 && (
        <ComparisonModal
          frames={capturedFrames}
          onClose={() => setShowGallery(false)}
          onDownloadFrame={handleDownloadFrame}
          onDownloadAll={handleDownloadAll}
        />
      )}
    </div>
  );
}
