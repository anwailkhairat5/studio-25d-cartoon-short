import { useEffect, useMemo } from "react";
import * as THREE from "three";

/**
 * High-Craft Faceted Brilliant-Cut Diamond Solitaire Ring inside a Beveled Velvet Jewelry Box
 */
export function SculptedDiamondRing({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  // Brilliant-cut diamond lathe profile (culet tip -> pavilion -> girdle -> angled crown -> flat table!)
  const diamondGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.044),
      new THREE.Vector2(0.036, 0.002),
      new THREE.Vector2(0.037, 0.008),
      new THREE.Vector2(0.023, 0.024),
      new THREE.Vector2(0.0, 0.024),
    ];
    const g = new THREE.LatheGeometry(pts, 8); // 8 crisp architectural facets!
    g.computeVertexNormals();
    return g;
  }, []);

  useEffect(() => () => diamondGeo.dispose(), [diamondGeo]);

  return (
    <group position={position} rotation={rotation} scale={scale} name="SculptedDiamondRing">
      {/* Luxury Beveled Crimson Velvet Box Base with Gold Inlay Rim */}
      <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.28, 0.09, 0.28]} />
        <meshStandardMaterial color="#4a0f1f" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.091, 0]}>
        <boxGeometry args={[0.286, 0.008, 0.286]} />
        <meshStandardMaterial color="#e8be56" metalness={0.88} roughness={0.22} />
      </mesh>
      {/* Velvet Interior Cushion Pads framing the ring slit */}
      <mesh position={[0, 0.096, -0.055]} castShadow>
        <boxGeometry args={[0.24, 0.022, 0.11]} />
        <meshStandardMaterial color="#2c0812" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.096, 0.06]} castShadow>
        <boxGeometry args={[0.24, 0.022, 0.11]} />
        <meshStandardMaterial color="#2c0812" roughness={0.95} />
      </mesh>

      {/* Hinged Open Velvet Lid with Cream Satin Lining & Gold Clasp */}
      <group position={[0, 0.095, -0.138]} rotation={[-1.26, 0, 0]}>
        <mesh position={[0, 0.022, 0.138]} castShadow>
          <boxGeometry args={[0.28, 0.044, 0.28]} />
          <meshStandardMaterial color="#4a0f1f" roughness={0.92} />
        </mesh>
        <mesh position={[0, -0.002, 0.138]}>
          <boxGeometry args={[0.24, 0.008, 0.24]} />
          <meshStandardMaterial color="#f6efe6" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.015, 0.28]}>
          <boxGeometry args={[0.045, 0.018, 0.012]} />
          <meshStandardMaterial color="#f0c85c" metalness={0.9} roughness={0.18} />
        </mesh>
      </group>

      {/* Sculpted 18K Platinum/Gold Cathedral Solitaire Ring */}
      <group position={[0, 0.145, 0.004]} rotation={[0.16, 0, 0]}>
        {/* Tapered Band */}
        <mesh castShadow>
          <torusGeometry args={[0.056, 0.0095, 14, 32]} />
          <meshStandardMaterial color="#f2cf72" metalness={0.92} roughness={0.14} />
        </mesh>
        {/* Raised Cathedral Setting Basket */}
        <mesh position={[0, 0.058, 0]} castShadow>
          <cylinderGeometry args={[0.032, 0.018, 0.024, 8]} />
          <meshStandardMaterial color="#f2cf72" metalness={0.92} roughness={0.14} />
        </mesh>
        {/* 6 Delicate Claw Prongs Gripping the Diamond */}
        {[0, 1, 2, 3, 4, 5].map((p) => {
          const a = (p / 6) * Math.PI * 2;
          return (
            <mesh
              key={p}
              position={[Math.cos(a) * 0.033, 0.082, Math.sin(a) * 0.033]}
              rotation={[Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]}
            >
              <capsuleGeometry args={[0.0042, 0.034, 4, 8]} />
              <meshStandardMaterial color="#f6d882" metalness={0.94} roughness={0.12} />
            </mesh>
          );
        })}
        {/* Genuine Multi-Faceted Brilliant-Cut Diamond */}
        <mesh geometry={diamondGeo} position={[0, 0.095, 0]} scale={1.18}>
          <meshPhysicalMaterial
            color="#f2fbff"
            roughness={0.02}
            metalness={0.12}
            clearcoat={1.0}
            flatShading={true}
            emissive="#cceeff"
            emissiveIntensity={1.42}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}
