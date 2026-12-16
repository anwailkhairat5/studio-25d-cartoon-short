import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CartoonEye2D, CartoonEyeHandle } from "./CartoonEye2D";

const INK = "#090a0d";
const WHITE = "#f6f7fa";

interface NPCSpec {
  name: string;
  gender: "male" | "female";
  headgear: "slick_brown" | "ponytail" | "backward_cap" | "beanie";
  topColor: string;
  accentColor: string;
  shoeColor: string;
  accessory: "briefcase" | "coffee_tote" | "coffee_backpack" | "headphones";
  hasGlasses?: boolean;
  hasSkirt?: boolean;
  startX: number;
  z: number;
  walkSpeed: number; // 0 = standing/idle
  walkSpan?: number;
  facingY: number;
  scale?: number;
}

function ProceduralCityNPC({ spec }: { spec: NPCSpec }) {
  const rootRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const lHipRef = useRef<THREE.Group>(null);
  const rHipRef = useRef<THREE.Group>(null);
  const lArmRef = useRef<THREE.Group>(null);
  const rArmRef = useRef<THREE.Group>(null);
  const lEyeRef = useRef<CartoonEyeHandle>(null);
  const rEyeRef = useRef<CartoonEyeHandle>(null);
  const blinkTimer = useRef(1.5 + Math.abs(spec.startX) * 0.4);
  const blinkProg = useRef(0);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const isWalking = Math.abs(spec.walkSpeed) > 0.01;

    // Auto-blink
    blinkTimer.current -= dt;
    if (blinkTimer.current <= 0) {
      blinkTimer.current = 2.6 + (Math.sin(t * 9.1 + spec.startX) * 0.5 + 0.5) * 2.5;
      blinkProg.current = 1.0;
    }
    if (blinkProg.current > 0) {
      blinkProg.current = Math.max(0, blinkProg.current - dt * 6.8);
    }
    const blink = Math.pow(Math.sin(blinkProg.current * Math.PI), 1.35);
    lEyeRef.current?.setState({
      pupilX: 0.08,
      pupilY: 0,
      pupilRadius: 0.28,
      upperLid: blink,
      lowerLid: blink * 0.9,
      lidTilt: 0,
      lidCurve: blink * 0.12,
    });
    rEyeRef.current?.setState({
      pupilX: 0.08,
      pupilY: 0,
      pupilRadius: 0.28,
      upperLid: blink,
      lowerLid: blink * 0.9,
      lidTilt: 0,
      lidCurve: blink * 0.12,
    });

    if (isWalking && rootRef.current) {
      const span = spec.walkSpan ?? 11;
      const raw = (t * spec.walkSpeed + spec.startX + span * 0.5) % span;
      const x = (raw < 0 ? raw + span : raw) - span * 0.5;
      rootRef.current.position.x = x;

      const phase = t * 5.0 + spec.startX;
      const s = Math.sin(phase);
      const bob = (-Math.cos(phase * 2) * 0.5 + 0.5) * 0.02;

      if (torsoRef.current) {
        torsoRef.current.position.y = 0.72 + bob;
        torsoRef.current.rotation.y = -s * 0.1;
      }
      if (lHipRef.current) lHipRef.current.rotation.x = -s * 0.28;
      if (rHipRef.current) rHipRef.current.rotation.x = s * 0.28;
      if (lArmRef.current) lArmRef.current.rotation.x = s * 0.28;
      if (rArmRef.current) {
        // Keep coffee-cup hand steady while walking!
        rArmRef.current.rotation.x =
          spec.accessory === "coffee_tote" || spec.accessory === "coffee_backpack"
            ? -0.58 + s * 0.05
            : -s * 0.28;
      }
      if (headRef.current) {
        headRef.current.rotation.x = Math.cos(phase * 2) * 0.025;
      }
    } else {
      // Relaxed idle breathing & subtle glance
      const breath = Math.sin(t * 1.8 + spec.startX);
      if (torsoRef.current) torsoRef.current.position.y = 0.72 + breath * 0.008;
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 0.65 + spec.startX) * 0.22;
        headRef.current.rotation.z = Math.cos(t * 0.8) * 0.04;
      }
      if (rArmRef.current && spec.accessory === "coffee_backpack") {
        rArmRef.current.rotation.x = -0.62 + Math.sin(t * 1.4) * 0.04;
      }
    }
  });

  return (
    <group
      ref={rootRef}
      name={spec.name}
      position={[spec.startX, 0, spec.z]}
      rotation={[0, spec.facingY, 0]}
      scale={spec.scale ?? 0.96}
    >
      {/* Stick Legs + Chunky Shoes */}
      {[
        { ref: lHipRef, x: -0.075 },
        { ref: rHipRef, x: 0.075 },
      ].map((leg, idx) => (
        <group key={idx} ref={leg.ref} position={[leg.x, 0.74, 0]}>
          <mesh position={[0, -0.32, 0]} castShadow>
            <cylinderGeometry args={[0.017, 0.017, 0.64, 12]} />
            <meshStandardMaterial color={INK} roughness={0.75} />
          </mesh>
          {/* Shoe */}
          <group position={[0, -0.67, 0.03]}>
            <mesh castShadow>
              <boxGeometry args={[0.095, 0.08, 0.18]} />
              <meshStandardMaterial color={spec.shoeColor} roughness={0.72} />
            </mesh>
            <mesh scale={[1.14, 1.16, 1.08]}>
              <boxGeometry args={[0.095, 0.08, 0.18]} />
              <meshBasicMaterial color={INK} side={THREE.BackSide} />
            </mesh>
            <mesh position={[0, -0.045, 0]}>
              <boxGeometry args={[0.098, 0.025, 0.185]} />
              <meshStandardMaterial color="#d9dde4" roughness={0.75} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Optional Skirt */}
      {spec.hasSkirt && (
        <group position={[0, 0.56, 0]}>
          <mesh scale={[1.05, 1, 0.86]} castShadow>
            <cylinderGeometry args={[0.15, 0.24, 0.36, 18]} />
            <meshStandardMaterial color="#2c303d" roughness={0.84} />
          </mesh>
          <mesh scale={[1.1, 1.03, 0.92]}>
            <cylinderGeometry args={[0.15, 0.24, 0.36, 18]} />
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
        </group>
      )}

      {/* Torso */}
      <group ref={torsoRef} position={[0, 0.72, 0]}>
        <mesh position={[0, 0.25, 0]} scale={[1.05, 1, 0.65]} castShadow receiveShadow>
          <capsuleGeometry args={[0.165, 0.24, 10, 20]} />
          <meshStandardMaterial color={spec.topColor} roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.25, 0]} scale={[1.12, 1.04, 0.72]}>
          <capsuleGeometry args={[0.165, 0.24, 10, 20]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>

        {/* Outfit Accent: Tie for office worker, stripe for beanie teen */}
        {spec.accessory === "briefcase" && (
          <>
            <mesh position={[0, 0.3, 0.115]}>
              <boxGeometry args={[0.06, 0.28, 0.015]} />
              <meshStandardMaterial color="#f2f4f8" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.28, 0.125]}>
              <boxGeometry args={[0.028, 0.24, 0.012]} />
              <meshStandardMaterial color={spec.accentColor} roughness={0.65} />
            </mesh>
          </>
        )}

        {spec.accessory === "headphones" && (
          <>
            {/* Stripe on hoodie + Headphones resting around neck */}
            <mesh position={[0, 0.24, 0.112]}>
              <boxGeometry args={[0.31, 0.06, 0.015]} />
              <meshStandardMaterial color={spec.accentColor} roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.49, 0.02]} rotation={[Math.PI / 2.2, 0, 0]}>
              <torusGeometry args={[0.088, 0.016, 10, 20, Math.PI * 1.4]} />
              <meshStandardMaterial color="#1f222a" roughness={0.4} metalness={0.5} />
            </mesh>
            {[-0.085, 0.085].map((hx, hi) => (
              <mesh key={hi} position={[hx, 0.45, 0.065]} castShadow>
                <cylinderGeometry args={[0.032, 0.032, 0.028, 14]} />
                <meshStandardMaterial color="#e07a5f" roughness={0.45} />
              </mesh>
            ))}
          </>
        )}

        {/* Backpack Accessory */}
        {spec.accessory === "coffee_backpack" && (
          <group position={[0, 0.26, -0.15]}>
            <mesh castShadow>
              <boxGeometry args={[0.25, 0.34, 0.13]} />
              <meshStandardMaterial color="#3c4352" roughness={0.85} />
            </mesh>
            <mesh scale={[1.08, 1.07, 1.12]}>
              <boxGeometry args={[0.25, 0.34, 0.13]} />
              <meshBasicMaterial color={INK} side={THREE.BackSide} />
            </mesh>
          </group>
        )}

        {/* Left & Right Arms + Hand Props */}
        <group ref={lArmRef} position={[-0.185, 0.43, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.046, 0.28, 8, 14]} />
            <meshStandardMaterial color={spec.topColor} roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.17, 0]}>
            <capsuleGeometry args={[0.056, 0.28, 8, 14]} />
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
          <mesh position={[0, -0.34, 0]} castShadow>
            <sphereGeometry args={[0.032, 12, 12]} />
            <meshStandardMaterial color={WHITE} emissive="#ffffff" emissiveIntensity={0.25} />
          </mesh>
          {/* Leather Briefcase */}
          {spec.accessory === "briefcase" && (
            <group position={[-0.02, -0.46, 0.02]}>
              <mesh castShadow>
                <boxGeometry args={[0.08, 0.22, 0.32]} />
                <meshStandardMaterial color="#6b4229" roughness={0.58} />
              </mesh>
              <mesh scale={[1.15, 1.08, 1.06]}>
                <boxGeometry args={[0.08, 0.22, 0.32]} />
                <meshBasicMaterial color={INK} side={THREE.BackSide} />
              </mesh>
            </group>
          )}
          {/* Tote Bag */}
          {spec.accessory === "coffee_tote" && (
            <group position={[-0.03, -0.42, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.075, 0.24, 0.22]} />
                <meshStandardMaterial color="#f0e4d2" roughness={0.88} />
              </mesh>
              <mesh scale={[1.15, 1.08, 1.08]}>
                <boxGeometry args={[0.075, 0.24, 0.22]} />
                <meshBasicMaterial color={INK} side={THREE.BackSide} />
              </mesh>
            </group>
          )}
        </group>

        <group ref={rArmRef} position={[0.185, 0.43, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.046, 0.28, 8, 14]} />
            <meshStandardMaterial color={spec.topColor} roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.17, 0]}>
            <capsuleGeometry args={[0.056, 0.28, 8, 14]} />
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
          <mesh position={[0, -0.34, 0]} castShadow>
            <sphereGeometry args={[0.032, 12, 12]} />
            <meshStandardMaterial color={WHITE} emissive="#ffffff" emissiveIntensity={0.25} />
          </mesh>
          {/* Iced Coffee Cup Prop! */}
          {(spec.accessory === "coffee_tote" || spec.accessory === "coffee_backpack") && (
            <group position={[0, -0.34, 0.05]} rotation={[0.55, 0, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.042, 0.032, 0.13, 14]} />
                <meshStandardMaterial color="#d29c6e" roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.068, 0]}>
                <cylinderGeometry args={[0.046, 0.044, 0.015, 14]} />
                <meshStandardMaterial color="#f5f6f8" roughness={0.5} />
              </mesh>
              <mesh position={[0.008, 0.1, 0]} rotation={[0, 0, -0.18]}>
                <cylinderGeometry args={[0.006, 0.006, 0.085, 8]} />
                <meshStandardMaterial color="#44b89d" roughness={0.5} />
              </mesh>
            </group>
          )}
        </group>

        {/* Neck & Head */}
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[0.022, 0.024, 0.12, 12]} />
          <meshStandardMaterial color={WHITE} emissive="#ffffff" emissiveIntensity={0.25} />
        </mesh>

        <group ref={headRef} position={[0, 0.82, 0.01]}>
          <mesh scale={[1.0, 0.96, 0.8]} castShadow receiveShadow>
            <sphereGeometry args={[0.225, 28, 24]} />
            <meshStandardMaterial color={WHITE} roughness={0.86} emissive="#ffffff" emissiveIntensity={0.42} />
          </mesh>
          <mesh scale={[1.06, 1.02, 0.86]}>
            <sphereGeometry args={[0.225, 28, 24]} />
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>

          {/* Eyes */}
          <CartoonEye2D
            ref={lEyeRef}
            position={[-0.072, 0.015, 0.182]}
            rotation={[0, -0.2, 0]}
            size={0.132}
            eyelashes={spec.gender === "female"}
            side="left"
          />
          <CartoonEye2D
            ref={rEyeRef}
            position={[0.072, 0.015, 0.182]}
            rotation={[0, 0.2, 0]}
            size={0.132}
            eyelashes={spec.gender === "female"}
            side="right"
          />

          {/* Simple Neutral Mouth */}
          <mesh position={[0, -0.095, 0.165]} rotation={[0.4, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.0048, 0.036, 6, 10]} />
            <meshBasicMaterial color={INK} />
          </mesh>

          {/* Optional Glasses for Office Worker */}
          {spec.hasGlasses && (
            <group position={[0, 0.015, 0.194]}>
              {[-0.076, 0.076].map((gx, gi) => (
                <mesh key={gi} position={[gx, 0, 0]}>
                  <ringGeometry args={[0.056, 0.068, 4]} />
                  <meshBasicMaterial color="#181a20" side={THREE.DoubleSide} />
                </mesh>
              ))}
              <mesh position={[0, 0.012, 0]}>
                <boxGeometry args={[0.04, 0.01, 0.008]} />
                <meshBasicMaterial color="#181a20" />
              </mesh>
            </group>
          )}

          {/* Hair / Hat Varieties */}
          {spec.headgear === "slick_brown" && (
            <group position={[0, 0.05, -0.015]} rotation={[-0.42, 0, 0]}>
              <mesh scale={[1.08, 1.02, 0.88]} castShadow>
                <sphereGeometry args={[0.23, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
                <meshStandardMaterial color="#4e3629" roughness={0.78} />
              </mesh>
              <mesh scale={[1.14, 1.08, 0.94]}>
                <sphereGeometry args={[0.23, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
                <meshBasicMaterial color={INK} side={THREE.BackSide} />
              </mesh>
            </group>
          )}

          {spec.headgear === "ponytail" && (
            <group>
              <group position={[0, 0.04, -0.015]} rotation={[-0.45, 0, 0]}>
                <mesh scale={[1.08, 1.02, 0.88]} castShadow>
                  <sphereGeometry args={[0.232, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
                  <meshStandardMaterial color="#3c2b26" roughness={0.76} />
                </mesh>
                <mesh scale={[1.14, 1.08, 0.94]}>
                  <sphereGeometry args={[0.232, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
                  <meshBasicMaterial color={INK} side={THREE.BackSide} />
                </mesh>
              </group>
              {/* High Ponytail Tail + Scrunchie */}
              <mesh position={[0, 0.14, -0.21]} rotation={[0.55, 0, 0]} castShadow>
                <capsuleGeometry args={[0.068, 0.24, 10, 16]} />
                <meshStandardMaterial color="#3c2b26" roughness={0.76} />
              </mesh>
              <mesh position={[0, 0.14, -0.21]} rotation={[0.55, 0, 0]}>
                <capsuleGeometry args={[0.078, 0.24, 10, 16]} />
                <meshBasicMaterial color={INK} side={THREE.BackSide} />
              </mesh>
              <mesh position={[0, 0.19, -0.16]} rotation={[0.8, 0, 0]}>
                <torusGeometry args={[0.045, 0.015, 8, 16]} />
                <meshStandardMaterial color="#e8b84b" roughness={0.7} />
              </mesh>
            </group>
          )}

          {spec.headgear === "backward_cap" && (
            <group position={[0, 0.055, -0.01]} rotation={[-0.3, 0, 0]}>
              <mesh scale={[1.1, 1.0, 0.9]} castShadow>
                <sphereGeometry args={[0.23, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
                <meshStandardMaterial color="#2a6b63" roughness={0.78} />
              </mesh>
              <mesh scale={[1.16, 1.06, 0.96]}>
                <sphereGeometry args={[0.23, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
                <meshBasicMaterial color={INK} side={THREE.BackSide} />
              </mesh>
              {/* Backward Cap Brim sticking out behind */}
              <mesh position={[0, 0.01, -0.22]} rotation={[0.12, 0, 0]} castShadow>
                <boxGeometry args={[0.24, 0.025, 0.18]} />
                <meshStandardMaterial color="#1f4f49" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.01, -0.22]} rotation={[0.12, 0, 0]} scale={[1.08, 1.6, 1.1]}>
                <boxGeometry args={[0.24, 0.025, 0.18]} />
                <meshBasicMaterial color={INK} side={THREE.BackSide} />
              </mesh>
            </group>
          )}

          {spec.headgear === "beanie" && (
            <group position={[0, 0.065, -0.01]} rotation={[-0.36, 0, 0]}>
              <mesh scale={[1.09, 1.12, 0.9]} castShadow>
                <sphereGeometry args={[0.23, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
                <meshStandardMaterial color="#c96548" roughness={0.88} />
              </mesh>
              <mesh scale={[1.15, 1.18, 0.96]}>
                <sphereGeometry args={[0.23, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
                <meshBasicMaterial color={INK} side={THREE.BackSide} />
              </mesh>
              {/* Folded Knit Beanie Cuff */}
              <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.228, 0.032, 10, 28]} />
                <meshStandardMaterial color="#b35339" roughness={0.9} />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  );
}

const CITY_NPCS: NPCSpec[] = [
  {
    name: "NPC_PakBudi_Office",
    gender: "male",
    headgear: "slick_brown",
    topColor: "#25334a",
    accentColor: "#c44747",
    shoeColor: "#1d1f26",
    accessory: "briefcase",
    hasGlasses: true,
    startX: -3.8,
    z: -1.45,
    walkSpeed: 0.72,
    walkSpan: 11.5,
    facingY: Math.PI / 2,
    scale: 1.0,
  },
  {
    name: "NPC_MbakSari_CoffeeGirl",
    gender: "female",
    headgear: "ponytail",
    topColor: "#d9a443",
    accentColor: "#f5e6cc",
    shoeColor: "#f0f2f6",
    accessory: "coffee_tote",
    hasSkirt: true,
    startX: 4.4,
    z: -1.15,
    walkSpeed: -0.58,
    walkSpan: 11.5,
    facingY: -Math.PI / 2,
    scale: 0.94,
  },
  {
    name: "NPC_BangDimas_CapCoffee",
    gender: "male",
    headgear: "backward_cap",
    topColor: "#2e5c4e",
    accentColor: "#f5a65b",
    shoeColor: "#272b36",
    accessory: "coffee_backpack",
    startX: -2.15,
    z: -1.05,
    walkSpeed: 0.38,
    walkSpan: 9.5,
    facingY: Math.PI / 2,
    scale: 0.98,
  },
  {
    name: "NPC_Rio_BeanieTeen",
    gender: "male",
    headgear: "beanie",
    topColor: "#2c3448",
    accentColor: "#e8dec8",
    shoeColor: "#c95b48",
    accessory: "headphones",
    startX: 2.35,
    z: -1.2,
    walkSpeed: 0,
    facingY: -0.55,
    scale: 0.96,
  },
];

export function CityNPCs() {
  return (
    <group name="CityRandomNPCs">
      {CITY_NPCS.map((npc) => (
        <ProceduralCityNPC key={npc.name} spec={npc} />
      ))}
    </group>
  );
}
