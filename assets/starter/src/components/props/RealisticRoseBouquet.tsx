import { useEffect, useMemo } from "react";
import * as THREE from "three";

/**
 * Builds a single organic cupped rose petal geometry (not a sphere or flat box!).
 */
function createRosePetalGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.024, 0.012, 0.036, 0.044, 0.022, 0.068);
  shape.bezierCurveTo(0.01, 0.08, -0.01, 0.08, -0.022, 0.068);
  shape.bezierCurveTo(-0.036, 0.044, -0.024, 0.012, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.0045,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Curve the petal slightly forward/cupped in Z so roses read lush & 3D from every angle
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const cup = -(x * x) * 14.0 + Math.sin(y * 36.0) * 0.008;
    pos.setZ(i, z + cup);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a pointed botanical rose leaf geometry with natural curvature.
 */
function createRoseLeafGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.024, 0.025, 0.032, 0.068, 0, 0.11);
  shape.bezierCurveTo(-0.032, 0.068, -0.024, 0.025, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.0035,
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 1,
    curveSegments: 10,
  });
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setZ(i, z - y * y * 1.9 + Math.abs(x) * 0.18);
  }
  geo.computeVertexNormals();
  return geo;
}

let sharedDefaultPetalGeo: THREE.BufferGeometry | null = null;
function getDefaultRosePetalGeometry(): THREE.BufferGeometry {
  if (!sharedDefaultPetalGeo) {
    sharedDefaultPetalGeo = createRosePetalGeometry();
  }
  return sharedDefaultPetalGeo;
}

/**
 * Single multi-layered 3D Sculpted Rose Bloom (14 cupped petals in 3 concentric spiral tiers + green calyx)
 */
export function SculptedRoseBloom({
  petalGeo,
  color = "#cc1e3a",
  innerColor = "#961128",
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: {
  petalGeo?: THREE.BufferGeometry;
  color?: string;
  innerColor?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  const geo = petalGeo ?? getDefaultRosePetalGeometry();
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Tight spiral inner bud center */}
      <mesh position={[0, 0.026, 0]} castShadow>
        <coneGeometry args={[0.018, 0.044, 10]} />
        <meshStandardMaterial color={innerColor} roughness={0.62} />
      </mesh>
      {/* Inner Tier: 4 tight cupped petals */}
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + 0.3;
        return (
          <group key={`in-${i}`} rotation={[0, a, 0]}>
            <mesh
              geometry={geo}
              position={[0, 0.006, 0.014]}
              rotation={[0.32, 0, 0]}
              scale={[0.72, 0.76, 0.8]}
              castShadow
            >
              <meshStandardMaterial color={innerColor} roughness={0.56} />
            </mesh>
          </group>
        );
      })}
      {/* Middle Tier: 5 blooming cupped petals */}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 + 0.7;
        return (
          <group key={`mid-${i}`} rotation={[0, a, 0]}>
            <mesh
              geometry={geo}
              position={[0, 0.003, 0.022]}
              rotation={[0.64, 0, 0]}
              scale={[0.92, 0.94, 0.9]}
              castShadow
            >
              <meshStandardMaterial color={color} roughness={0.52} />
            </mesh>
          </group>
        );
      })}
      {/* Outer Tier: 5 wide open petals */}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 + 0.1;
        return (
          <group key={`out-${i}`} rotation={[0, a, 0]}>
            <mesh
              geometry={geo}
              position={[0, 0.0, 0.028]}
              rotation={[0.98, 0, 0]}
              scale={[1.08, 1.02, 1.0]}
              castShadow
            >
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>
          </group>
        );
      })}
      {/* Green Sepal Calyx Cup underneath */}
      <mesh position={[0, -0.012, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.028, 0.032, 6]} />
        <meshStandardMaterial color="#2b6b34" roughness={0.78} />
      </mesh>
    </group>
  );
}

/**
 * Lush Hand-Tied 3D Rose Bouquet (7 sculpted multi-petal roses, green leaves, baby's breath,
 * pleated cream tissue + folded kraft wrapping cone + crimson satin ribbon bow!)
 */
export function RealisticRoseBouquet({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  const petalGeo = useMemo(() => createRosePetalGeometry(), []);
  const leafGeo = useMemo(() => createRoseLeafGeometry(), []);

  useEffect(() => {
    return () => {
      petalGeo.dispose();
      leafGeo.dispose();
    };
  }, [petalGeo, leafGeo]);

  const roses: Array<{ pos: [number, number, number]; rot: [number, number, number]; color: string; inner: string; s: number }> = [
    { pos: [0, 0.215, 0.01], rot: [0.1, 0.2, 0], color: "#d41e3a", inner: "#920e24", s: 1.12 },
    { pos: [-0.082, 0.185, 0.035], rot: [0.32, 0.4, 0.36], color: "#e03552", inner: "#a1142c", s: 1.0 },
    { pos: [0.082, 0.185, 0.035], rot: [0.32, -0.4, -0.36], color: "#cc1936", inner: "#8c0d22", s: 1.02 },
    { pos: [-0.048, 0.195, -0.055], rot: [-0.28, 0.2, 0.28], color: "#f06882", inner: "#c23250", s: 0.96 },
    { pos: [0.052, 0.195, -0.055], rot: [-0.28, -0.2, -0.28], color: "#d82442", inner: "#961028", s: 0.98 },
    { pos: [0, 0.155, 0.088], rot: [0.58, 0, 0], color: "#eb4d68", inner: "#ab1d36", s: 0.94 },
    { pos: [-0.11, 0.15, -0.02], rot: [0.15, 0.8, 0.56], color: "#c91834", inner: "#870c20", s: 0.9 },
    { pos: [0.11, 0.15, -0.02], rot: [0.15, -0.8, -0.56], color: "#f2728b", inner: "#c23452", s: 0.9 },
  ];

  return (
    <group position={position} rotation={rotation} scale={scale} name="RealisticRoseBouquet">
      {/* Folded Kraft Paper Outer Wrap Cone (open top flaring gracefully around blooms) */}
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.175, 0.032, 0.32, 14, 1, true]} />
        <meshStandardMaterial color="#cfa679" roughness={0.86} side={THREE.DoubleSide} />
      </mesh>
      {/* Soft angled folded kraft paper fan collar behind roses (natural conical drape, NO flat rectangle!) */}
      <mesh position={[0, 0.09, -0.015]} rotation={[-0.14, 0, 0]} castShadow>
        <cylinderGeometry args={[0.195, 0.042, 0.24, 14, 1, true, Math.PI * 0.65, Math.PI * 0.7]} />
        <meshStandardMaterial color="#d8b288" roughness={0.86} side={THREE.DoubleSide} />
      </mesh>
      {/* Pleated Cream Inner Tissue Paper Collar */}
      <mesh position={[0, 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.036, 0.28, 18, 1, true]} />
        <meshStandardMaterial color="#fff6eb" roughness={0.82} side={THREE.DoubleSide} />
      </mesh>

      {/* Bundle of Green Stems emerging cleanly out bottom */}
      {[-0.014, 0, 0.014].map((sx, i) => (
        <mesh key={i} position={[sx, -0.15, (i - 1) * 0.008]} rotation={[0, 0, sx * 2.5]} castShadow>
          <cylinderGeometry args={[0.008, 0.007, 0.15, 8]} />
          <meshStandardMaterial color="#2b6432" roughness={0.78} />
        </mesh>
      ))}

      {/* Satin Crimson Ribbon Band + Double Bow Tied Around Bouquet Waist */}
      <group position={[0, -0.06, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.068, 0.056, 0.048, 18]} />
          <meshStandardMaterial color="#b81d38" roughness={0.38} metalness={0.1} />
        </mesh>
        {/* Front Satin Bow Loops */}
        {[-1, 1].map((dir) => (
          <mesh
            key={dir}
            position={[dir * 0.042, 0.004, 0.062]}
            rotation={[0.15, dir * -0.25, dir * -0.22]}
            scale={[1.45, 0.78, 0.5]}
            castShadow
          >
            <torusGeometry args={[0.026, 0.009, 8, 18]} />
            <meshStandardMaterial color="#cf2442" roughness={0.36} />
          </mesh>
        ))}
        {/* Ribbon Tails */}
        {[-1, 1].map((dir) => (
          <mesh key={`t-${dir}`} position={[dir * 0.022, -0.065, 0.062]} rotation={[0.12, 0, dir * 0.24]} castShadow>
            <boxGeometry args={[0.018, 0.11, 0.005]} />
            <meshStandardMaterial color="#cf2442" roughness={0.38} />
          </mesh>
        ))}
      </group>

      {/* Sculpted Pointed Botanical Rose Leaves Framing the Rim */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <group key={`leaf-${i}`} rotation={[0, a, 0]}>
            <mesh
              geometry={leafGeo}
              position={[0, 0.145, 0.11]}
              rotation={[0.92, 0, 0]}
              scale={1.08}
              castShadow
            >
              <meshStandardMaterial color={i % 2 === 0 ? "#246632" : "#2f7a3f"} roughness={0.68} />
            </mesh>
          </group>
        );
      })}

      {/* 8 Multi-Layered Cupped 3D Rose Blooms */}
      {roses.map((r, i) => (
        <SculptedRoseBloom
          key={i}
          petalGeo={petalGeo}
          color={r.color}
          innerColor={r.inner}
          position={r.pos}
          rotation={r.rot}
          scale={r.s}
        />
      ))}

      {/* Delicate Baby's-Breath White Accent Sprigs */}
      {[
        [-0.06, 0.23, 0.06],
        [0.07, 0.225, 0.055],
        [0.01, 0.245, -0.045],
        [-0.095, 0.21, 0.005],
        [0.098, 0.205, -0.005],
      ].map(([bx, by, bz], i) => (
        <group key={`bb-${i}`} position={[bx, by, bz]}>
          <mesh>
            <sphereGeometry args={[0.009, 8, 8]} />
            <meshStandardMaterial color="#fffdf8" roughness={0.5} emissive="#ffffff" emissiveIntensity={0.18} />
          </mesh>
          <mesh position={[0.012, 0.008, 0.006]}>
            <sphereGeometry args={[0.007, 8, 8]} />
            <meshStandardMaterial color="#fffdf8" roughness={0.5} emissive="#ffffff" emissiveIntensity={0.18} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Sculpted White Memorial Lilies (Curved elongated petals + golden stamens + green stems — NO white balls!)
 */
export function SculptedLilyCluster({
  position = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  scale?: number;
}) {
  const petalGeo = useMemo(() => createRosePetalGeometry(), []);
  const leafGeo = useMemo(() => createRoseLeafGeometry(), []);

  useEffect(() => {
    return () => {
      petalGeo.dispose();
      leafGeo.dispose();
    };
  }, [petalGeo, leafGeo]);

  const blooms: Array<{ pos: [number, number, number]; rot: [number, number, number]; s: number; crimson?: boolean }> = [
    { pos: [-0.14, 0.08, 0.02], rot: [0.35, 0.2, 0.3], s: 1.15 },
    { pos: [0.0, 0.13, 0.05], rot: [0.22, -0.1, 0.0], s: 1.25 },
    { pos: [0.15, 0.09, 0.01], rot: [0.32, -0.3, -0.32], s: 1.15 },
    { pos: [-0.06, 0.11, -0.06], rot: [-0.25, 0.4, 0.18], s: 1.05, crimson: true },
    { pos: [0.08, 0.1, -0.05], rot: [-0.2, -0.4, -0.2], s: 1.08 },
  ];

  return (
    <group position={position} scale={scale} name="SculptedLilyCluster">
      {/* Green Leaf Spray Bed */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh geometry={leafGeo} position={[0, 0.02, 0.06]} rotation={[1.25, 0, 0]} scale={[1.2, 1.5, 1.0]} castShadow>
              <meshStandardMaterial color="#214d31" roughness={0.72} />
            </mesh>
          </group>
        );
      })}
      {/* Sculpted Trumpet Lilies & 1 Deep Red Remembrance Rose */}
      {blooms.map((b, idx) =>
        b.crimson ? (
          <SculptedRoseBloom
            key={idx}
            petalGeo={petalGeo}
            color="#c81d38"
            innerColor="#8a0d22"
            position={b.pos}
            rotation={b.rot}
            scale={b.s}
          />
        ) : (
          <group key={idx} position={b.pos} rotation={b.rot} scale={b.s}>
            {[0, 1, 2, 3, 4, 5].map((p) => {
              const a = (p / 6) * Math.PI * 2;
              return (
                <group key={p} rotation={[0, a, 0]}>
                  <mesh
                    geometry={petalGeo}
                    position={[0, 0.0, 0.012]}
                    rotation={[0.82, 0, 0]}
                    scale={[0.82, 1.48, 0.85]}
                    castShadow
                  >
                    <meshStandardMaterial
                      color="#faf8f3"
                      roughness={0.48}
                      emissive="#ffffff"
                      emissiveIntensity={0.14}
                    />
                  </mesh>
                </group>
              );
            })}
            {/* Golden Lily Stamens */}
            {[0, 1, 2].map((st) => (
              <group key={st} rotation={[0.25, (st / 3) * Math.PI * 2, 0]}>
                <mesh position={[0, 0.032, 0]}>
                  <cylinderGeometry args={[0.0022, 0.0022, 0.055, 6]} />
                  <meshStandardMaterial color="#d8e394" roughness={0.6} />
                </mesh>
                <mesh position={[0, 0.06, 0]}>
                  <sphereGeometry args={[0.006, 8, 8]} />
                  <meshStandardMaterial color="#e6a825" roughness={0.45} emissive="#e09c14" emissiveIntensity={0.2} />
                </mesh>
              </group>
            ))}
          </group>
        )
      )}
    </group>
  );
}
