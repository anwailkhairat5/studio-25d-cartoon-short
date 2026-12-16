import {
  Camera,
  Download,
  Eye,
  Film,
  Maximize2,
  Mic,
  MicOff,
  Sliders,
  Sparkles,
  User,
  Volume2,
  X,
} from "lucide-react";
import {
  CapturedFrame,
  CharacterControlState,
  ExpressionId,
  MouthViseme,
  PoseId,
  PostFXSettings,
} from "../types/studio";

interface DirectorSidebarProps {
  control: CharacterControlState;
  postFX: PostFXSettings;
  capturedFrames: CapturedFrame[];
  lipSyncMeter: { volume: number; viseme: MouthViseme };
  micError: string | null;
  onChangeExpression: (exp: ExpressionId) => void;
  onChangePose: (pose: PoseId) => void;
  onUpdateControl: (patch: Partial<CharacterControlState>) => void;
  onUpdateJoint: (key: keyof CharacterControlState["joints"], val: number) => void;
  onUpdatePostFX: (patch: Partial<PostFXSettings>) => void;
  onToggleLipSync: (mode: "off" | "simulated" | "mic") => void;
  onOpenGallery: () => void;
  onDownloadFrame: (frame: CapturedFrame) => void;
}

const EXPRESSIONS: Array<{ id: ExpressionId; label: string }> = [
  { id: "neutral", label: "Netral" },
  { id: "talking", label: "Bicara" },
  { id: "surprised", label: "Terkejut" },
  { id: "happy", label: "Senang" },
  { id: "annoyed", label: "Kesal" },
  { id: "suspicious", label: "Curiga" },
];

const POSES: Array<{ id: PoseId; label: string }> = [
  { id: "relaxed", label: "Santai" },
  { id: "explaining", label: "Menjelaskan" },
  { id: "surprised", label: "Kaget" },
  { id: "thinking", label: "Berpikir" },
  { id: "stride", label: "Melangkah" },
  { id: "waving", label: "Melambai" },
];

const VISEMES: MouthViseme[] = ["neutral", "closed", "A", "E", "I", "O", "U", "surprised", "smile"];

export function DirectorSidebar({
  control,
  postFX,
  capturedFrames,
  lipSyncMeter,
  micError,
  onChangeExpression,
  onChangePose,
  onUpdateControl,
  onUpdateJoint,
  onUpdatePostFX,
  onToggleLipSync,
  onOpenGallery,
  onDownloadFrame,
}: DirectorSidebarProps) {
  return (
    <aside className="director-sidebar">
      {/* 1. CAPTURED TEST FRAMES PREVIEW */}
      <section className="panel-section">
        <div className="section-header">
          <span className="section-header-left">
            <Film size={13} color="#f5a65b" />
            Hasil Test Frame ({capturedFrames.length}/3)
          </span>
          {capturedFrames.length > 0 && (
            <button
              className="ctrl-btn"
              style={{ padding: "3px 8px", fontSize: "10.5px" }}
              onClick={onOpenGallery}
            >
              <Maximize2 size={11} /> Bandingkan
            </button>
          )}
        </div>

        {capturedFrames.length === 0 ? (
          <p style={{ fontSize: "11.5px", color: "#8c96a8", lineHeight: 1.5 }}>
            Klik tombol <strong style={{ color: "#f5a65b" }}>Generate 3 Test Frames</strong> di
            bawah layar untuk merender otomatis Frame 1 (Medium Netral), Frame 2 (Close-Up Bokeh),
            dan Frame 3 (Wide Motion Blur).
          </p>
        ) : (
          <div className="captured-grid">
            {capturedFrames.map((frame) => (
              <div key={frame.id} className="captured-card">
                <img src={frame.dataUrl} alt={frame.title} onClick={onOpenGallery} />
                <div className="captured-meta">
                  <div>
                    <div className="captured-meta-title">
                      {frame.badge} · {frame.title.split("—")[0].trim()}
                    </div>
                    <div className="captured-meta-sub">{frame.specs}</div>
                  </div>
                  <button
                    className="icon-btn"
                    title="Unduh PNG"
                    onClick={() => onDownloadFrame(frame)}
                  >
                    <Download size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. FACIAL EXPRESSION & LIP-SYNC */}
      <section className="panel-section">
        <div className="section-header">
          <span className="section-header-left">
            <Eye size={13} color="#58c7f3" />
            Ekspresi & Lip-Sync Wajah
          </span>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              fontSize: "10.5px",
              textTransform: "none",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={control.autoBlink}
              onChange={(e) => onUpdateControl({ autoBlink: e.target.checked })}
            />
            Auto-Blink
          </label>
        </div>

        <div className="btn-grid-3">
          {EXPRESSIONS.map((exp) => (
            <button
              key={exp.id}
              className={`ctrl-btn ${control.expression === exp.id ? "active" : ""}`}
              onClick={() => onChangeExpression(exp.id)}
            >
              {exp.label}
            </button>
          ))}
        </div>

        {/* Lip-Sync Audio Mode */}
        <div className="btn-grid-3" style={{ marginTop: "2px" }}>
          <button
            className={`ctrl-btn cyan ${control.lipSyncMode === "off" ? "active" : ""}`}
            onClick={() => onToggleLipSync("off")}
          >
            <MicOff size={12} /> Manual
          </button>
          <button
            className={`ctrl-btn cyan ${control.lipSyncMode === "simulated" ? "active" : ""}`}
            onClick={() => onToggleLipSync("simulated")}
          >
            <Volume2 size={12} /> Sim VO
          </button>
          <button
            className={`ctrl-btn cyan ${control.lipSyncMode === "mic" ? "active" : ""}`}
            onClick={() => onToggleLipSync("mic")}
          >
            <Mic size={12} /> Mic Live
          </button>
        </div>

        {micError && (
          <div style={{ fontSize: "10.5px", color: "#f87171" }}>{micError}</div>
        )}

        {/* Live Volume & Active Viseme Readout */}
        <div className="slider-row">
          <div className="slider-label">
            <span>Lip-Sync Signal</span>
            <span className="slider-val">
              Viseme: <strong style={{ color: "#58c7f3" }}>{lipSyncMeter.viseme}</strong>
            </span>
          </div>
          <div className="lipsync-meter">
            <div
              className="lipsync-meter-fill"
              style={{ width: `${Math.min(100, Math.round(lipSyncMeter.volume * 100))}%` }}
            />
          </div>
        </div>

        {/* Manual Viseme Selector */}
        {control.lipSyncMode === "off" && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
            {VISEMES.map((v) => (
              <button
                key={v}
                className={`ctrl-btn ${control.mouthOverride === v ? "active" : ""}`}
                style={{ padding: "4px 7px", fontSize: "10.5px" }}
                onClick={() =>
                  onUpdateControl({
                    mouthOverride: control.mouthOverride === v ? null : v,
                  })
                }
              >
                {v}
              </button>
            ))}
          </div>
        )}

        {/* Pupil Gaze Sliders */}
        <div className="slider-row">
          <div className="slider-label">
            <span>Lirikan Pupil X</span>
            <span className="slider-val">{control.eyeGazeX.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={control.eyeGazeX}
            onChange={(e) => onUpdateControl({ eyeGazeX: parseFloat(e.target.value) })}
          />
        </div>
        <div className="slider-row">
          <div className="slider-label">
            <span>Lirikan Pupil Y</span>
            <span className="slider-val">{control.eyeGazeY.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={control.eyeGazeY}
            onChange={(e) => onUpdateControl({ eyeGazeY: parseFloat(e.target.value) })}
          />
        </div>
      </section>

      {/* 3. RIGGED POSE & JOINT PIVOT INSPECTOR */}
      <section className="panel-section">
        <div className="section-header">
          <span className="section-header-left">
            <User size={13} color="#34d399" />
            Pose & Sendi Rig 2.5D
          </span>
        </div>

        <div className="btn-grid-3">
          {POSES.map((p) => (
            <button
              key={p.id}
              className={`ctrl-btn ${control.pose === p.id ? "active" : ""}`}
              onClick={() => onChangePose(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="slider-row">
          <div className="slider-label">
            <span>Kepala Yaw (Toleh)</span>
            <span className="slider-val">{(control.joints.headYaw * 57.3).toFixed(0)}°</span>
          </div>
          <input
            type="range"
            min={-0.65}
            max={0.65}
            step={0.02}
            value={control.joints.headYaw}
            onChange={(e) => onUpdateJoint("headYaw", parseFloat(e.target.value))}
          />
        </div>

        <div className="slider-row">
          <div className="slider-label">
            <span>Lengan Kanan (Angkat & Tekuk)</span>
            <span className="slider-val">
              {(control.joints.rightShoulderAbduct * 57.3).toFixed(0)}°
            </span>
          </div>
          <input
            type="range"
            min={0.05}
            max={1.7}
            step={0.03}
            value={control.joints.rightShoulderAbduct}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              onUpdateJoint("rightShoulderAbduct", v);
              onUpdateJoint("rightShoulderPitch", Math.min(0.6, v * 0.45));
              onUpdateJoint("rightElbowFlex", Math.min(1.65, 0.15 + v * 0.95));
            }}
          />
        </div>

        <div className="slider-row">
          <div className="slider-label">
            <span>Lengan Kiri (Angkat & Tekuk)</span>
            <span className="slider-val">
              {(control.joints.leftShoulderAbduct * 57.3).toFixed(0)}°
            </span>
          </div>
          <input
            type="range"
            min={0.05}
            max={1.7}
            step={0.03}
            value={control.joints.leftShoulderAbduct}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              onUpdateJoint("leftShoulderAbduct", v);
              onUpdateJoint("leftShoulderPitch", Math.min(0.6, v * 0.45));
              onUpdateJoint("leftElbowFlex", Math.min(1.65, 0.15 + v * 0.95));
            }}
          />
        </div>

        <div className="slider-row">
          <div className="slider-label">
            <span>Langkah Kaki (Hip/Knee)</span>
            <span className="slider-val">{control.joints.legStride.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={0.48}
            step={0.02}
            value={control.joints.legStride}
            onChange={(e) => onUpdateJoint("legStride", parseFloat(e.target.value))}
          />
        </div>
      </section>

      {/* 4. CINEMATIC POST-PROCESSING & LIGHTING */}
      <section className="panel-section">
        <div className="section-header">
          <span className="section-header-left">
            <Sliders size={13} color="#f5a65b" />
            Post-Processing & Lighting
          </span>
        </div>

        <div className="slider-row">
          <div className="slider-label">
            <span>Depth of Field (Bokeh)</span>
            <span className="slider-val">{postFX.bokehScale.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={11}
            step={0.2}
            value={postFX.bokehScale}
            onChange={(e) => onUpdatePostFX({ bokehScale: parseFloat(e.target.value) })}
          />
        </div>

        <div className="slider-row">
          <div className="slider-label">
            <span>Motion Blur</span>
            <span className="slider-val">{postFX.motionBlurStrength.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={1.2}
            step={0.05}
            value={postFX.motionBlurStrength}
            onChange={(e) => onUpdatePostFX({ motionBlurStrength: parseFloat(e.target.value) })}
          />
        </div>

        <div className="slider-row">
          <div className="slider-label">
            <span>Bloom Glow</span>
            <span className="slider-val">{postFX.bloomIntensity.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={1.6}
            step={0.05}
            value={postFX.bloomIntensity}
            onChange={(e) => onUpdatePostFX({ bloomIntensity: parseFloat(e.target.value) })}
          />
        </div>

        <div className="slider-row">
          <div className="slider-label">
            <span>Character Rim Light</span>
            <span className="slider-val">{postFX.rimLightIntensity.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={12}
            step={0.3}
            value={postFX.rimLightIntensity}
            onChange={(e) => onUpdatePostFX({ rimLightIntensity: parseFloat(e.target.value) })}
          />
        </div>
      </section>
    </aside>
  );
}

interface ComparisonModalProps {
  frames: CapturedFrame[];
  onClose: () => void;
  onDownloadFrame: (frame: CapturedFrame) => void;
  onDownloadAll: () => void;
}

export function ComparisonModal({
  frames,
  onClose,
  onDownloadFrame,
  onDownloadAll,
}: ComparisonModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Sparkles size={16} color="#f5a65b" />
              <h2 style={{ fontFamily: "Space Grotesk, sans-serif", fontSize: "18px" }}>
                Preview 3 Test Frames — Evaluasi Visual & Pencahayaan
              </h2>
            </div>
            <p style={{ fontSize: "12.5px", color: "#98a2b3", marginTop: "4px" }}>
              Periksa detail karakter 2.5D rigged, outline hitam, bayangan lantai 3D, bokeh, bloom,
              dan motion blur sebelum lanjut ke tahap naskah & suara.
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button className="primary-cta" onClick={onDownloadAll}>
              <Download size={14} /> Unduh Semua (3 PNG)
            </button>
            <button className="icon-btn" style={{ width: "36px", height: "36px" }} onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="modal-frames-grid">
          {frames.map((f) => (
            <div key={f.id} className="modal-frame-item">
              <img src={f.dataUrl} alt={f.title} />
              <div className="modal-frame-caption">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "JetBrains Mono, monospace",
                      fontSize: "10.5px",
                      color: "#f5a65b",
                      fontWeight: 600,
                    }}
                  >
                    {f.badge}
                  </span>
                  <button
                    className="ctrl-btn"
                    style={{ padding: "3px 8px", fontSize: "10.5px" }}
                    onClick={() => onDownloadFrame(f)}
                  >
                    <Camera size={11} /> PNG
                  </button>
                </div>
                <strong style={{ fontSize: "13px" }}>{f.title}</strong>
                <p style={{ fontSize: "11.5px", color: "#98a2b3", lineHeight: 1.45 }}>
                  {f.description}
                </p>
                <span
                  style={{
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: "10px",
                    color: "#667085",
                    marginTop: "3px",
                  }}
                >
                  {f.specs}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
