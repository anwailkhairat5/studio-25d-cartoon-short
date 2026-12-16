import { ContactShadows, Environment, Lightformer } from "@react-three/drei";

interface StudioLightingProps {
  rimLightIntensity: number;
}

export function StudioLighting({ rimLightIntensity }: StudioLightingProps) {
  return (
    <group name="StudioLighting">
      {/* Balanced cool-warm studio ambient base so shadows remain rich and readable */}
      <hemisphereLight args={["#c8daf5", "#4a3629", 0.72]} />

      {/* PRIMARY KEY LIGHT: Golden-hour sun streaming from the left studio window */}
      <directionalLight
        position={[-4.2, 2.95, 1.85]}
        intensity={2.85}
        color="#ffdcb0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={14}
        shadow-camera-left={-3.6}
        shadow-camera-right={3.6}
        shadow-camera-top={3.6}
        shadow-camera-bottom={-1.5}
        shadow-bias={-0.0003}
        shadow-normalBias={0.025}
      />

      {/* WARM PRACTICAL DESK LAMP LIGHT: Illuminating the walnut workstation */}
      <pointLight
        position={[-1.58, 1.24, -1.52]}
        intensity={2.6}
        distance={4.5}
        decay={2}
        color="#ffbd6e"
      />

      {/* COOL MONITOR BOUNCE FILL: Cinematic warm-key vs cool-fill contrast */}
      <pointLight
        position={[-1.08, 1.18, -1.25]}
        intensity={1.5}
        distance={3.8}
        decay={2}
        color="#6ecbff"
      />

      {/* BOOKSHELF WARM AMBIENT ACCENT */}
      <pointLight
        position={[1.38, 1.45, -1.65]}
        intensity={2.1}
        distance={4.2}
        decay={2}
        color="#ffad57"
      />

      {/* WARM BACKDROP WALL WASH behind character so dark hair & black hoodie pop cleanly! */}
      <pointLight
        position={[-0.08, 1.92, -1.65]}
        intensity={2.2}
        distance={3.4}
        decay={2}
        color="#ffd299"
      />

      {/* DEDICATED RIM LIGHT ON CHARACTER (crisp cinema halo along hair, shoulders & hoodie!) */}
      <spotLight
        position={[1.15, 2.45, -1.15]}
        angle={0.62}
        penumbra={0.8}
        intensity={rimLightIntensity}
        distance={6.5}
        decay={1.45}
        color="#ffe6c4"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-normalBias={0.03}
      />

      {/* SOFT FRONT-RIGHT CHARACTER FILL so hoodie pocket, drawstrings & outline details stay crisp */}
      <directionalLight
        position={[2.2, 1.75, 3.4]}
        intensity={0.82}
        color="#d2e2fa"
      />

      {/* SOFT CONTACT SHADOWS grounding boots seamlessly onto the 3D rug/floor */}
      <ContactShadows
        position={[0, 0.012, 0]}
        opacity={0.66}
        scale={3.6}
        blur={2.0}
        far={2.2}
        color="#0c0806"
      />

      {/* PBR Studio Reflection Environment */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#ffd199"
          position={[-4, 2, 0.4]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[3, 2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#76ccff"
          position={[-1.2, 1.2, -2]}
          scale={[1.4, 0.7, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.0}
          color="#ffe3b8"
          position={[0, 4, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[4, 4, 1]}
        />
      </Environment>
    </group>
  );
}
