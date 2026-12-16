import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createLightPlasterWallTextures, createRugFabricTextures } from "../../utils/proceduralTextures";

export type NicuPowerState = "calm" | "blackout" | "rescued";

function createMonitorCanvas(active: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  if (!active) {
    ctx.fillStyle = "#080b10";
    ctx.fillRect(0, 0, 384, 256);
    ctx.fillStyle = "#18202c";
    ctx.font = "bold 24px monospace";
    ctx.textAlign = "center";
    ctx.fillText("POWER LOST", 192, 136);
  } else {
    ctx.fillStyle = "#081922";
    ctx.fillRect(0, 0, 384, 256);
    ctx.strokeStyle = "#103242";
    ctx.lineWidth = 1;
    for (let x = 0; x < 384; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    ctx.strokeStyle = "#4ff5b4";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(16, 130);
    ctx.lineTo(95, 130);
    ctx.lineTo(118, 92);
    ctx.lineTo(136, 174);
    ctx.lineTo(156, 60);
    ctx.lineTo(178, 152);
    ctx.lineTo(204, 130);
    ctx.lineTo(286, 130);
    ctx.lineTo(308, 96);
    ctx.lineTo(328, 166);
    ctx.lineTo(346, 78);
    ctx.lineTo(368, 130);
    ctx.stroke();

    ctx.fillStyle = "#5cf5be";
    ctx.font = "bold 36px monospace";
    ctx.fillText("HR 138", 24, 52);
    ctx.fillStyle = "#7ed4ff";
    ctx.font = "bold 26px monospace";
    ctx.fillText("36.8°C  SpO2 98%", 24, 224);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createControlPanelCanvas(active: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 140;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#141d29";
  ctx.fillRect(0, 0, 512, 140);
  if (active) {
    ctx.fillStyle = "#0b242c";
    ctx.fillRect(16, 18, 290, 104);
    ctx.strokeStyle = "#2c6d7a";
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 18, 290, 104);
    ctx.fillStyle = "#56f7c2";
    ctx.font = "bold 40px monospace";
    ctx.fillText("36.8°C", 34, 68);
    ctx.fillStyle = "#87d8ff";
    ctx.font = "bold 24px monospace";
    ctx.fillText("O2 38%   HUM 65%", 34, 106);

    ctx.fillStyle = "#7e95a8";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("INCUBATOR ACTIVE", 326, 48);
    ctx.fillStyle = "#48ff9b";
    ctx.font = "bold 22px monospace";
    ctx.fillText("STATUS: OK", 326, 98);
  } else {
    ctx.fillStyle = "#080b10";
    ctx.fillRect(16, 18, 290, 104);
    ctx.fillStyle = "#2a3342";
    ctx.font = "bold 28px monospace";
    ctx.fillText("--.-°C", 34, 78);
    ctx.fillStyle = "#542228";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("NO AC POWER", 326, 78);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Director's Cut Hospital NICU Incubator Nursery Scene
 * - Detailed sculpted premature newborn baby (warm soft-peach skin, peaceful sleeping face,
 *   ribbed pastel knit cap, folded quilted swaddle, tiny fingers peeking out, soft NICU nest bolster)
 * - Unobstructed crystal-clear center view through acrylic canopy (hand ports positioned wide at ±0.42!)
 * - Balanced interior clinical illumination (ZERO blown-out white glare!)
 * - Physically switches OFF monitor, control panel, green LED, and hood glow on blackout!
 */
export function NicuIncubatorScene({
  powerState = "calm",
  deterministicTime = 0,
}: {
  powerState?: NicuPowerState;
  deterministicTime?: number;
}) {
  const plaster = useMemo(() => createLightPlasterWallTextures(), []);
  const fabric = useMemo(() => createRugFabricTextures(), []);
  const activeMonitorTex = useMemo(() => createMonitorCanvas(true), []);
  const deadMonitorTex = useMemo(() => createMonitorCanvas(false), []);
  const activePanelTex = useMemo(() => createControlPanelCanvas(true), []);
  const deadPanelTex = useMemo(() => createControlPanelCanvas(false), []);

  // Subtle curved NICU pulse-oximeter sensor cable from swaddle edge to back port
  const sensorWireGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, 0.91, -0.02),
      new THREE.Vector3(0.28, 0.89, -0.08),
      new THREE.Vector3(0.42, 0.88, -0.18),
      new THREE.Vector3(0.52, 0.86, -0.24),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.0045, 8, false);
  }, []);

  useEffect(() => {
    return () => {
      plaster.map.dispose();
      plaster.roughnessMap.dispose();
      plaster.bumpMap.dispose();
      fabric.map.dispose();
      fabric.roughnessMap.dispose();
      fabric.bumpMap.dispose();
      activeMonitorTex.dispose();
      deadMonitorTex.dispose();
      activePanelTex.dispose();
      deadPanelTex.dispose();
      sensorWireGeo.dispose();
    };
  }, [plaster, fabric, activeMonitorTex, deadMonitorTex, activePanelTex, deadPanelTex, sensorWireGeo]);

  const isBlackout = powerState === "blackout";
  const isRescued = powerState === "rescued";
  const powerOn = !isBlackout;

  const babyBreath = Math.sin(deterministicTime * (isBlackout ? 1.2 : 2.5)) * (isBlackout ? 0.003 : 0.006);
  const emergencyPulse = isBlackout ? 0.65 + 0.35 * Math.sin(deterministicTime * 3.8) : 0.0;

  return (
    <group name="NicuIncubatorScene">
      {/* Hospital Terrazzo / Vinyl Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial
          color={isBlackout ? "#2e3646" : "#cfdbe3"}
          roughness={0.46}
          metalness={0.05}
        />
      </mesh>
      {/* Subtle hospital vinyl floor seams */}
      {[-2, -1, 0, 1, 2].map((p, idx) => (
        <mesh key={idx} rotation={[-Math.PI / 2, 0, 0]} position={[p, 0.002, 0]}>
          <planeGeometry args={[0.012, 8]} />
          <meshStandardMaterial color={isBlackout ? "#222938" : "#bac8d1"} roughness={0.65} />
        </mesh>
      ))}

      {/* NICU Nursery Walls with Textured Plaster & Protective Medical Bumper Rail */}
      <mesh position={[0, 2.1, -2.15]} receiveShadow>
        <boxGeometry args={[10, 4.2, 0.16]} />
        <meshStandardMaterial
          map={plaster.map}
          bumpMap={plaster.bumpMap}
          bumpScale={0.008}
          roughness={0.88}
          color={isBlackout ? "#344056" : "#dce9f0"}
        />
      </mesh>
      <mesh position={[0, 0.58, -2.05]} receiveShadow>
        <boxGeometry args={[9.8, 1.16, 0.06]} />
        <meshStandardMaterial color={isBlackout ? "#273142" : "#b4cdd9"} roughness={0.68} />
      </mesh>
      <mesh position={[0, 1.16, -2.0]} receiveShadow>
        <boxGeometry args={[9.8, 0.08, 0.07]} />
        <meshStandardMaterial color={isBlackout ? "#435066" : "#d0dde5"} roughness={0.5} />
      </mesh>
      <mesh position={[-3.3, 2.1, 0.4]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[7, 4.2, 0.16]} />
        <meshStandardMaterial map={plaster.map} roughness={0.88} color={isBlackout ? "#313b4f" : "#dce9f0"} />
      </mesh>
      <mesh position={[3.3, 2.1, 0.4]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[7, 4.2, 0.16]} />
        <meshStandardMaterial map={plaster.map} roughness={0.88} color={isBlackout ? "#313b4f" : "#dce9f0"} />
      </mesh>

      {/* Slatted Hospital Night Window on Back-Left */}
      <group position={[-1.45, 1.82, -2.04]}>
        <mesh>
          <boxGeometry args={[1.55, 1.5, 0.06]} />
          <meshStandardMaterial color="#c6d3dc" roughness={0.52} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[1.4, 1.35]} />
          <meshStandardMaterial
            color="#0e182e"
            emissive="#1a2c54"
            emissiveIntensity={isBlackout ? 0.52 : 0.35}
          />
        </mesh>
        {[-0.5, -0.3, -0.1, 0.1, 0.3, 0.5].map((by, idx) => (
          <mesh key={idx} position={[0, by, 0.04]} rotation={[0.32, 0, 0]}>
            <boxGeometry args={[1.38, 0.065, 0.012]} />
            <meshStandardMaterial color={isBlackout ? "#465269" : "#d4dfe6"} roughness={0.55} />
          </mesh>
        ))}
      </group>

      {/* Corridor Observation Window / Emergency Exit Glow on Back-Right */}
      <group position={[1.55, 1.8, -2.04]}>
        <mesh>
          <boxGeometry args={[1.42, 1.24, 0.06]} />
          <meshStandardMaterial color="#879aa8" roughness={0.48} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[1.28, 1.1]} />
          <meshStandardMaterial
            color={isBlackout ? "#2b1620" : "#c5ddeb"}
            emissive={isBlackout ? "#b8363a" : "#8fc2e0"}
            emissiveIntensity={isBlackout ? 0.45 * emergencyPulse : 0.55}
          />
        </mesh>
      </group>

      {/* Emergency Red Corridor Accent Light ONLY during blackout */}
      {isBlackout && (
        <pointLight
          position={[1.55, 1.9, -1.4]}
          intensity={1.1 * emergencyPulse}
          distance={6.5}
          decay={2}
          color="#ff4d4d"
        />
      )}

      {/* === HIGH-CRAFT MEDICAL INFANT INCUBATOR (Center Hero Prop at [0, 0, -0.35]) === */}
      <group position={[0, 0, -0.35]} name="HospitalIncubator">
        {/* Rolling Medical Cart Base + 4 Lockable Caster Wheels */}
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.26, 0.09, 0.74]} />
          <meshStandardMaterial color="#c4d1da" roughness={0.4} metalness={0.32} />
        </mesh>
        {[
          [-0.54, -0.27],
          [0.54, -0.27],
          [-0.54, 0.27],
          [0.54, 0.27],
        ].map(([wx, wz], idx) => (
          <mesh key={idx} position={[wx, 0.045, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.04, 14]} />
            <meshStandardMaterial color="#2a303a" roughness={0.62} />
          </mesh>
        ))}

        {/* Main White-Blue Control Cabinet Pedestal with Recessed Drawer */}
        <mesh position={[0, 0.47, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.16, 0.62, 0.66]} />
          <meshStandardMaterial color="#e3edf4" roughness={0.42} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.3, 0.335]}>
          <boxGeometry args={[0.88, 0.16, 0.018]} />
          <meshStandardMaterial color="#d2dfe8" roughness={0.46} />
        </mesh>
        <mesh position={[0, 0.3, 0.352]}>
          <boxGeometry args={[0.24, 0.022, 0.018]} />
          <meshStandardMaterial color="#8fa3b2" roughness={0.32} metalness={0.55} />
        </mesh>

        {/* Detailed Digital Control Panel Canvas + LED Power Indicators */}
        <mesh position={[0, 0.56, 0.336]}>
          <boxGeometry args={[0.84, 0.22, 0.024]} />
          <meshStandardMaterial color="#1f2d3d" roughness={0.45} />
        </mesh>
        <mesh position={[-0.04, 0.56, 0.351]}>
          <planeGeometry args={[0.64, 0.175]} />
          <meshStandardMaterial
            map={powerOn ? activePanelTex : deadPanelTex}
            emissive={powerOn ? "#4ff2c4" : "#000000"}
            emissiveMap={powerOn ? activePanelTex : undefined}
            emissiveIntensity={powerOn ? 0.65 : 0.0}
            roughness={0.28}
          />
        </mesh>
        {/* Power Status LED Indicator (GREEN when ON, DEAD DARK on blackout!) */}
        <mesh position={[0.33, 0.59, 0.352]}>
          <sphereGeometry args={[0.022, 14, 14]} />
          <meshStandardMaterial
            color={powerOn ? "#48ff9b" : "#1c1f24"}
            emissive={powerOn ? "#36ff88" : "#000000"}
            emissiveIntensity={powerOn ? 1.85 : 0.0}
          />
        </mesh>
        {/* Faint Red Power-Failure Dot ONLY during blackout */}
        <mesh position={[0.33, 0.53, 0.352]}>
          <sphereGeometry args={[0.018, 12, 12]} />
          <meshStandardMaterial
            color={isBlackout ? "#5c1a1a" : "#25303d"}
            emissive={isBlackout ? "#ff2e2e" : "#000000"}
            emissiveIntensity={isBlackout ? 0.7 * emergencyPulse : 0.0}
          />
        </mesh>

        {/* Incubator Deck Rim + Soft Contoured Pastel-Blue Infant Mattress (ZERO blown-out white!) */}
        <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.22, 0.07, 0.72]} />
          <meshStandardMaterial color="#96bad0" roughness={0.44} />
        </mesh>
        <mesh position={[0, 0.848, 0]} receiveShadow>
          <boxGeometry args={[1.02, 0.055, 0.54]} />
          <meshStandardMaterial
            bumpMap={fabric.bumpMap}
            bumpScale={0.004}
            color="#d4e6f2"
            roughness={0.93}
          />
        </mesh>
        {/* Soft Rolled U-Shaped NICU Positioning Nest Bolster cradling the fragile newborn */}
        <mesh position={[0.0, 0.885, 0.0]} rotation={[Math.PI * 0.5, 0, 0]} scale={[1.22, 0.74, 0.65]} receiveShadow>
          <torusGeometry args={[0.25, 0.042, 14, 28]} />
          <meshStandardMaterial
            bumpMap={fabric.bumpMap}
            bumpScale={0.004}
            color="#eef4f8"
            roughness={0.94}
          />
        </mesh>

        {/* Subtle Translucent Medical SpO2 Sensor Wire routing cleanly to rear port */}
        <mesh geometry={sensorWireGeo}>
          <meshStandardMaterial color="#7daec4" roughness={0.4} transparent opacity={0.75} />
        </mesh>

        {/* ================================================================= */}
        {/* SCULPTED PREMATURE NEWBORN BABY (Warm Peach Skin, Detailed Face,  */}
        {/* Folded Swaddle, Tiny Fingers, Knit Beanie — 100% UNOBSTRUCTED!)   */}
        {/* ================================================================= */}
        <group
          position={[-0.02, 0.892 + babyBreath, 0.02]}
          rotation={[0.08, 0.16, -0.05]}
          name="PrematureNewbornBaby"
        >
          {/* Soft Folded Pastel-Rose Quilted Swaddle Body */}
          <mesh position={[0.075, 0.028, 0]} rotation={[0, 0, Math.PI * 0.48]} scale={[0.92, 1.0, 1.18]} castShadow receiveShadow>
            <capsuleGeometry args={[0.068, 0.195, 14, 20]} />
            <meshStandardMaterial
              bumpMap={fabric.bumpMap}
              bumpScale={0.004}
              color="#f2c6d4"
              roughness={0.93}
            />
          </mesh>
          <mesh position={[0.075, 0.028, 0]} rotation={[0, 0, Math.PI * 0.48]} scale={[0.98, 1.03, 1.24]}>
            <capsuleGeometry args={[0.068, 0.195, 10, 14]} />
            <meshBasicMaterial color="#231c24" side={THREE.BackSide} />
          </mesh>

          {/* Diagonal Folded Cream Cotton Swaddle Lapels */}
          <mesh position={[0.03, 0.052, 0.036]} rotation={[0.35, 0.2, 0.35]} scale={[1.32, 0.44, 0.84]} castShadow>
            <sphereGeometry args={[0.054, 16, 12]} />
            <meshStandardMaterial color="#faf0f3" roughness={0.93} />
          </mesh>
          <mesh position={[0.055, 0.046, -0.032]} rotation={[-0.3, -0.18, -0.25]} scale={[1.24, 0.42, 0.84]} castShadow>
            <sphereGeometry args={[0.052, 16, 12]} />
            <meshStandardMaterial color="#f6e3ea" roughness={0.93} />
          </mesh>

          {/* Two Tiny Newborn Hands with Delicate Curled Fingers nestled softly at swaddle collar! */}
          {[
            [-0.015, 0.056, 0.046],
            [0.018, 0.052, 0.056],
          ].map(([hx, hy, hz], idx) => (
            <group key={idx} position={[hx, hy, hz]}>
              <mesh scale={[1.05, 0.78, 0.98]} castShadow>
                <sphereGeometry args={[0.017, 14, 12]} />
                <meshStandardMaterial color="#efc2ac" roughness={0.78} />
              </mesh>
              {[-0.006, 0, 0.006].map((fz, fi) => (
                <mesh key={fi} position={[-0.012, 0.001, fz]}>
                  <sphereGeometry args={[0.005, 8, 8]} />
                  <meshStandardMaterial color="#e8b69e" roughness={0.78} />
                </mesh>
              ))}
            </group>
          ))}

          {/* Contoured Soft Newborn Pillow Wedge beneath head */}
          <mesh position={[-0.125, 0.016, 0]} scale={[1.1, 0.42, 1.25]} receiveShadow>
            <sphereGeometry args={[0.088, 16, 12]} />
            <meshStandardMaterial color="#eef4f8" roughness={0.94} />
          </mesh>

          {/* Sculpted Premature Newborn Head (Turned gently toward viewer so face reads tenderly!) */}
          <group position={[-0.115, 0.078, 0.005]} rotation={[0.14, 0.34, -0.18]}>
            {/* Warm Soft-Peach Newborn Head */}
            <mesh scale={[1.02, 1.0, 0.96]} castShadow receiveShadow>
              <sphereGeometry args={[0.082, 26, 22]} />
              <meshStandardMaterial color="#f0c4ae" roughness={0.76} metalness={0.0} />
            </mesh>
            <mesh scale={[1.06, 1.04, 1.0]}>
              <sphereGeometry args={[0.082, 20, 16]} />
              <meshBasicMaterial color="#2a2026" side={THREE.BackSide} />
            </mesh>

            {/* Tiny Chubby Newborn Cheeks */}
            {[-0.04, 0.04].map((cx, i) => (
              <mesh key={i} position={[cx, -0.012, 0.064]} scale={[1.15, 0.9, 0.65]}>
                <sphereGeometry args={[0.022, 12, 10]} />
                <meshStandardMaterial color="#ebb0a6" roughness={0.8} />
              </mesh>
            ))}

            {/* Tiny Rounded Newborn Ears */}
            {[-0.078, 0.078].map((ex, i) => (
              <mesh key={i} position={[ex, -0.004, 0.0]} scale={[0.55, 0.9, 0.72]}>
                <sphereGeometry args={[0.018, 10, 10]} />
                <meshStandardMaterial color="#e8b8a0" roughness={0.78} />
              </mesh>
            ))}

            {/* Ribbed Pastel-Pink Knitted Newborn Beanie Cap + Folded Cuff (clean pastel, no dark rug map!) */}
            <mesh position={[0, 0.012, -0.008]} rotation={[-0.36, 0, 0]} scale={[1.05, 1.02, 1.05]} castShadow>
              <sphereGeometry args={[0.083, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
              <meshStandardMaterial
                bumpMap={fabric.bumpMap}
                bumpScale={0.004}
                color="#f0a8bc"
                roughness={0.9}
              />
            </mesh>
            {/* Knitted Cuff Band */}
            <mesh position={[0, 0.025, 0.004]} rotation={[Math.PI * 0.5 - 0.36, 0, 0]}>
              <torusGeometry args={[0.081, 0.014, 10, 24]} />
              <meshStandardMaterial color="#f9cbd8" roughness={0.9} />
            </mesh>
            {/* Cute Tiny Knit Cap Top Knot */}
            <mesh position={[0, 0.095, -0.032]}>
              <sphereGeometry args={[0.016, 12, 10]} />
              <meshStandardMaterial color="#f0a8bc" roughness={0.9} />
            </mesh>

            {/* Peaceful Sleeping Closed Newborn Eyes (delicate downward curved arcs + soft horizontal eyebrows!) */}
            {[-0.028, 0.028].map((ex, i) => (
              <group key={i} position={[ex, 0.006, 0.075]} rotation={[0, ex < 0 ? -0.22 : 0.22, 0]}>
                <mesh rotation={[0, 0, Math.PI]}>
                  <torusGeometry args={[0.013, 0.0028, 8, 14, Math.PI]} />
                  <meshBasicMaterial color="#251d22" />
                </mesh>
                {/* Soft HORIZONTAL arched eyebrow (Math.PI/2 rotates capsule horizontal!) */}
                <mesh position={[0, 0.014, -0.002]} rotation={[0, 0, Math.PI * 0.5 + (ex < 0 ? 0.14 : -0.14)]}>
                  <capsuleGeometry args={[0.0018, 0.013, 4, 6]} />
                  <meshBasicMaterial color="#7d5f56" />
                </mesh>
              </group>
            ))}

            {/* Tiny Button Newborn Nose */}
            <mesh position={[0, -0.008, 0.082]} scale={[1.1, 0.85, 0.9]}>
              <sphereGeometry args={[0.009, 10, 10]} />
              <meshStandardMaterial color="#e8b29b" roughness={0.74} />
            </mesh>

            {/* Tiny Peaceful Sleeping Newborn Mouth */}
            <mesh position={[0, -0.028, 0.078]} scale={[1.2, 0.72, 0.5]}>
              <sphereGeometry args={[0.008, 10, 8]} />
              <meshStandardMaterial color="#d4868e" roughness={0.62} />
            </mesh>
          </group>
        </group>

        {/* Clear Acrylic Incubator Canopy (Hand ports moved wide to ±0.42 so center view is 100% CLEAR!) */}
        <group position={[0, 1.09, 0]}>
          <mesh>
            <boxGeometry args={[1.14, 0.48, 0.62]} />
            <meshPhysicalMaterial
              color={powerOn ? "#dff3ff" : "#566c8c"}
              transparent
              opacity={0.14}
              roughness={0.08}
              metalness={0.05}
              depthWrite={false}
            />
          </mesh>
          {[
            [-0.57, -0.31],
            [0.57, -0.31],
            [-0.57, 0.31],
            [0.57, 0.31],
          ].map(([px, pz], idx) => (
            <mesh key={idx} position={[px, 0, pz]}>
              <cylinderGeometry args={[0.013, 0.013, 0.49, 10]} />
              <meshStandardMaterial color="#cedee8" roughness={0.34} metalness={0.45} />
            </mesh>
          ))}
          <mesh position={[0, 0.245, 0]}>
            <boxGeometry args={[1.16, 0.024, 0.64]} />
            <meshStandardMaterial color="#d0e0ea" roughness={0.36} metalness={0.38} />
          </mesh>
          {/* Wide-Set Medical Hand Access Ports (NEVER block baby's face!) */}
          {[-0.41, 0.41].map((hx, idx) => (
            <mesh key={idx} position={[hx, -0.05, 0.314]}>
              <torusGeometry args={[0.072, 0.012, 10, 22]} />
              <meshStandardMaterial color="#dce8ef" roughness={0.42} />
            </mesh>
          ))}
        </group>

        {/* Controlled Soft Incubator Interior Light (ZERO blown-out white glare!) */}
        {powerOn && (
          <pointLight
            position={[-0.12, 1.28, 0.22]}
            intensity={isRescued ? 0.95 : 0.72}
            distance={2.8}
            decay={2}
            color="#e2f4ff"
          />
        )}
      </group>

      {/* === VITAL SIGNS MONITOR STAND (Right side of Incubator) === */}
      <group position={[1.04, 0, -0.58]} rotation={[0, -0.34, 0]}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.24, 0.06, 18]} />
          <meshStandardMaterial color="#8fa0ac" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.72, 0]} castShadow>
          <cylinderGeometry args={[0.028, 0.032, 1.38, 14]} />
          <meshStandardMaterial color="#bac8d2" roughness={0.32} metalness={0.65} />
        </mesh>
        <mesh position={[0, 1.38, 0.04]} castShadow>
          <boxGeometry args={[0.52, 0.38, 0.14]} />
          <meshStandardMaterial color="#d2dce3" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.38, 0.114]}>
          <planeGeometry args={[0.45, 0.3]} />
          <meshStandardMaterial
            map={powerOn ? activeMonitorTex : deadMonitorTex}
            emissive={powerOn ? "#4ff5b4" : "#000000"}
            emissiveMap={powerOn ? activeMonitorTex : undefined}
            emissiveIntensity={powerOn ? 0.95 : 0.0}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* IV Drip Pole Stand (Left side of Incubator) */}
      <group position={[-1.02, 0, -0.62]}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.2, 0.05, 16]} />
          <meshStandardMaterial color="#96a8b5" roughness={0.38} metalness={0.55} />
        </mesh>
        <mesh position={[0, 0.96, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.022, 1.88, 12]} />
          <meshStandardMaterial color="#cad6df" roughness={0.28} metalness={0.78} />
        </mesh>
        <mesh position={[0, 1.88, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.32, 10]} />
          <meshStandardMaterial color="#cad6df" roughness={0.28} metalness={0.78} />
        </mesh>
        <mesh position={[0.11, 1.7, 0]} castShadow>
          <boxGeometry args={[0.11, 0.18, 0.055]} />
          <meshStandardMaterial color="#d8edf7" transparent opacity={0.82} roughness={0.22} />
        </mesh>
      </group>
    </group>
  );
}
