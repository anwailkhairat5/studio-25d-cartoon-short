import { forwardRef, useEffect, useImperativeHandle, useMemo } from "react";
import * as THREE from "three";

export interface CartoonEyeHandle {
  setState: (params: {
    pupilX: number;
    pupilY: number;
    pupilRadius: number;
    upperLid: number; // 0 (open) .. 1 (closed to center)
    lowerLid: number; // 0 (open) .. 1 (closed to center)
    lidTilt: number; // -0.35 .. 0.35
    lidCurve: number; // subtle arc curvature for blinking/smiling
    happyClosed?: boolean; // clean cute closed-eye happy smile arc (zero pupil slit!)
    peacefulClosed?: boolean; // gentle downward resting closed-eye arc (sleeping / peaceful rest)
  }) => void;
}

interface CartoonEye2DProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: number;
  curvature?: number;
  eyelashes?: boolean;
  side?: "left" | "right";
  lidColor?: string;
}

const eyeVertexShader = /* glsl */ `
  uniform float uCurvature;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position;
    // Gently curve the eye surface backward around its rim so it hugs the 3D round head flush in side profile!
    vec2 p = (uv - 0.5) * 2.0;
    pos.z -= uCurvature * dot(p, p);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const eyeFragmentShader = /* glsl */ `
  uniform vec2 uPupilPos;
  uniform float uPupilRadius;
  uniform float uUpperLid;
  uniform float uLowerLid;
  uniform float uLidTilt;
  uniform float uLidCurve;
  uniform float uHappyClosed;
  uniform float uPeacefulClosed;
  uniform float uHasLashes;
  uniform float uLashSide; // -1.0 for left eye (lashes flare left), +1.0 for right eye (lashes flare right)
  uniform vec3 uInkColor;
  uniform vec3 uScleraColor;
  uniform vec3 uLidColor;

  varying vec2 vUv;

  // Signed distance to a tapered capsule/lash segment
  float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
  }

  void main() {
    // Expand UV slightly to [-1.18, 1.18] when lashes are enabled so curved outer lashes never clip!
    float span = mix(1.0, 1.18, uHasLashes);
    vec2 p = (vUv - 0.5) * 2.0 * span;
    float dist = length(p);
    float aa = max(fwidth(dist) * 1.25, 0.007);

    float R = 0.94;
    float ringThickness = 0.14;
    float rInner = R - ringThickness;

    // 0. Clean adorable happy-closed smile eye arc (zero sleepy slit or outer ring!)
    if (uHappyClosed > 0.5 || uPeacefulClosed > 0.5) {
      float arcX = clamp(p.x, -0.58, 0.58);
      float arcY = uPeacefulClosed > 0.5
        ? (-0.08 + 0.52 * (arcX * arcX))
        : (0.08 - 0.58 * (arcX * arcX));
      float arcDist = length(p - vec2(arcX, arcY));
      float stroke = 1.0 - smoothstep(0.085 - aa, 0.085 + aa, arcDist);
      float closedLash = 0.0;
      if (uHasLashes > 0.5 && uHappyClosed > 0.5) {
        vec2 q = vec2(p.x * uLashSide, p.y);
        float ld = sdSegment(q, vec2(0.54, -0.09), vec2(0.82, 0.05));
        closedLash = 1.0 - smoothstep(0.055 - aa, 0.055 + aa, ld);
      }
      float a = max(stroke, closedLash);
      if (a < 0.01) discard;
      gl_FragColor = vec4(uInkColor, a);
      return;
    }

    // 1. Optional cute feminine outer eyelashes sitting cleanly on upper-outer rim
    float lashMask = 0.0;
    if (uHasLashes > 0.5) {
      vec2 q = vec2(p.x * uLashSide, p.y); // mirror so outer corner is always +X
      // Upper main curved lash flick
      float d1 = sdSegment(q, vec2(0.74, 0.54), vec2(1.08, 0.72));
      float t1 = clamp((q.x - 0.74) / 0.34, 0.0, 1.0);
      float w1 = mix(0.062, 0.014, t1);
      float m1 = 1.0 - smoothstep(w1 - aa, w1 + aa, d1);

      // Secondary lower outer lash flick
      float d2 = sdSegment(q, vec2(0.84, 0.28), vec2(1.10, 0.36));
      float t2 = clamp((q.x - 0.84) / 0.26, 0.0, 1.0);
      float w2 = mix(0.052, 0.012, t2);
      float m2 = 1.0 - smoothstep(w2 - aa, w2 + aa, d2);

      // Hide lashes softly only when fully blinked closed
      float lashVis = 1.0 - smoothstep(0.65, 0.95, uUpperLid);
      lashMask = max(m1, m2) * lashVis;
    }

    // 2. Strict circular eye alpha + outer lashes alpha
    float circleAlpha = 1.0 - smoothstep(R - aa, R + aa, dist);
    float totalAlpha = max(circleAlpha, lashMask);
    if (totalAlpha < 0.01) discard;

    // 3. Pure white sclera + crisp black pupil + subtle alive studio catchlight glint
    vec3 col = uScleraColor;
    float pupilDist = length(p - uPupilPos);
    float pupilMask = 1.0 - smoothstep(uPupilRadius - aa, uPupilRadius + aa, pupilDist);
    col = mix(col, uInkColor, pupilMask);
    vec2 glintCenter = uPupilPos + vec2(-0.095, 0.105);
    float glintDist = length(p - glintCenter);
    float glintMask = (1.0 - smoothstep(0.068 - aa, 0.068 + aa, glintDist)) * pupilMask;
    col = mix(col, vec3(1.0), glintMask * 0.92);

    // 4. Upper eyelid strictly inside circle
    if (uUpperLid > 0.005) {
      float baseEdge = mix(rInner + 0.06, -0.12, clamp(uUpperLid, 0.0, 1.0));
      float edgeY = baseEdge + p.x * uLidTilt + uLidCurve * (p.x * p.x);

      float lidFill = smoothstep(edgeY - aa, edgeY + aa, p.y);
      col = mix(col, uLidColor, lidFill);

      float lineHalf = 0.056;
      float lineDist = abs(p.y - edgeY);
      float lineMask = 1.0 - smoothstep(lineHalf - aa, lineHalf + aa, lineDist);
      col = mix(col, uInkColor, lineMask);
    }

    // 5. Lower eyelid strictly inside circle
    if (uLowerLid > 0.005) {
      float baseLow = mix(-rInner - 0.06, -0.12, clamp(uLowerLid, 0.0, 1.0));
      float lowY = baseLow - uLidCurve * 0.45 * (p.x * p.x);

      float lowFill = 1.0 - smoothstep(lowY - aa, lowY + aa, p.y);
      col = mix(col, uLidColor, lowFill);

      float lowLineHalf = 0.044;
      float lowLineDist = abs(p.y - lowY);
      float lowLineMask = 1.0 - smoothstep(lowLineHalf - aa, lowLineHalf + aa, lowLineDist);
      col = mix(col, uInkColor, lowLineMask);
    }

    // 6. Crisp outer circular black outline ring + lashes
    float ringMask = smoothstep(rInner - aa, rInner + aa, dist);
    col = mix(col, uInkColor, max(ringMask, lashMask));

    gl_FragColor = vec4(col, totalAlpha);
  }
`;

export const CartoonEye2D = forwardRef<CartoonEyeHandle, CartoonEye2DProps>(
  function CartoonEye2D(
    {
      position,
      rotation = [0, 0, 0],
      size = 0.146,
      curvature = 0.011,
      eyelashes = false,
      side = "left",
      lidColor = "#f0eeeb",
    },
    ref
  ) {
    const material = useMemo(() => {
      return new THREE.ShaderMaterial({
        vertexShader: eyeVertexShader,
        fragmentShader: eyeFragmentShader,
        transparent: true,
        depthWrite: true,
        uniforms: {
          uCurvature: { value: curvature },
          uPupilPos: { value: new THREE.Vector2(0, 0) },
          uPupilRadius: { value: 0.28 },
          uUpperLid: { value: 0.0 },
          uLowerLid: { value: 0.0 },
          uLidTilt: { value: 0.0 },
          uLidCurve: { value: 0.0 },
          uHappyClosed: { value: 0.0 },
          uPeacefulClosed: { value: 0.0 },
          uHasLashes: { value: eyelashes ? 1.0 : 0.0 },
          uLashSide: { value: side === "left" ? -1.0 : 1.0 },
          uInkColor: { value: new THREE.Color("#090a0d") },
          uScleraColor: { value: new THREE.Color("#fbfcfd") },
          uLidColor: { value: new THREE.Color(lidColor) },
        },
      });
    }, [curvature, eyelashes, side, lidColor]);

    useEffect(() => {
      return () => {
        material.dispose();
      };
    }, [material]);

    useImperativeHandle(
      ref,
      () => ({
        setState: ({
          pupilX,
          pupilY,
          pupilRadius,
          upperLid,
          lowerLid,
          lidTilt,
          lidCurve,
          happyClosed = false,
          peacefulClosed = false,
        }) => {
          (material.uniforms.uPupilPos.value as THREE.Vector2).set(pupilX, pupilY);
          material.uniforms.uPupilRadius.value = pupilRadius;
          material.uniforms.uUpperLid.value = upperLid;
          material.uniforms.uLowerLid.value = lowerLid;
          material.uniforms.uLidTilt.value = lidTilt;
          material.uniforms.uLidCurve.value = lidCurve;
          material.uniforms.uHappyClosed.value = happyClosed ? 1.0 : 0.0;
          material.uniforms.uPeacefulClosed.value = peacefulClosed ? 1.0 : 0.0;
        },
      }),
      [material]
    );

    const meshSize = eyelashes ? size * 1.18 : size;

    return (
      <mesh position={position} rotation={rotation} material={material}>
        <planeGeometry args={[meshSize, meshSize, 12, 12]} />
      </mesh>
    );
  }
);
