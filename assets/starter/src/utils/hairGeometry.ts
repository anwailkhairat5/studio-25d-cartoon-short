import * as THREE from "three";

export interface HairLockSpec {
  points: [number, number, number][];
  /** Half-width (tangential to head surface) at each control point or start/mid/end */
  radiiX: number[];
  /** Half-thickness (radial off head surface) at each control point */
  radiiY: number[];
  tubularSegments?: number;
  radialSegments?: number;
}

/**
 * Generates a smooth, organic 3D tapered hair lock geometry swept along a CatmullRomCurve3,
 * plus an optional uniformly inflated BackSide cartoon outline geometry (zero boxy slabs from any 360° angle!).
 */
export function createTaperedHairLock(
  spec: HairLockSpec,
  outlineInflation = 0.011
): { geometry: THREE.BufferGeometry; outlineGeometry: THREE.BufferGeometry } {
  const {
    points,
    radiiX,
    radiiY,
    tubularSegments = 24,
    radialSegments = 12,
  } = spec;

  const curvePoints = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(curvePoints, false, "centripetal", 0.5);

  const sampleProfile = (arr: number[], t: number) => {
    if (arr.length === 1) return arr[0];
    const scaled = t * (arr.length - 1);
    const idx = Math.min(arr.length - 2, Math.floor(scaled));
    const frac = scaled - idx;
    // Smoothstep interpolation between profile stations
    const s = frac * frac * (3 - 2 * frac);
    return THREE.MathUtils.lerp(arr[idx], arr[idx + 1], s);
  };

  const buildMesh = (inflate: number) => {
    const frames = curve.computeFrenetFrames(tubularSegments, false);
    const ringStride = radialSegments + 1;
    const vertCount = (tubularSegments + 1) * ringStride;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices: number[] = [];

    const p = new THREE.Vector3();
    const radialVec = new THREE.Vector3();
    const outwardHint = new THREE.Vector3();
    const sideVec = new THREE.Vector3();
    const upVec = new THREE.Vector3();

    for (let i = 0; i <= tubularSegments; i++) {
      const t = i / tubularSegments;
      curve.getPointAt(t, p);
      const tangent = frames.tangents[i];

      // Orient the elliptical lock flat against the head surface (using vector from head center as outward normal)
      outwardHint.copy(p).normalize();
      if (outwardHint.lengthSq() < 0.001) outwardHint.set(0, 1, 0);
      sideVec.crossVectors(tangent, outwardHint);
      if (sideVec.lengthSq() < 0.0001) {
        sideVec.copy(frames.normals[i]);
      } else {
        sideVec.normalize();
      }
      upVec.crossVectors(sideVec, tangent).normalize();

      // Smooth organic start cap and graceful silky tip taper over the final 22% of the lock (zero blunt/chopped ends!)
      const startCap = i === 0 ? 0.12 : i === 1 ? 0.65 : 1.0;
      let endCap = 1.0;
      if (t > 0.78) {
        const u = (t - 0.78) / 0.22;
        endCap = Math.max(0.04, Math.cos(u * Math.PI * 0.5));
      }
      const rx = Math.max(0.002, sampleProfile(radiiX, t) * startCap * endCap + inflate * (0.35 + 0.65 * endCap));
      const ry = Math.max(0.002, sampleProfile(radiiY, t) * startCap * endCap + inflate * (0.35 + 0.65 * endCap));

      for (let j = 0; j <= radialSegments; j++) {
        const v = (j / radialSegments) * Math.PI * 2;
        const cosV = Math.cos(v);
        const sinV = Math.sin(v);

        radialVec
          .set(0, 0, 0)
          .addScaledVector(sideVec, cosV * rx)
          .addScaledVector(upVec, sinV * ry);

        const idx = i * ringStride + j;
        positions[idx * 3] = p.x + radialVec.x;
        positions[idx * 3 + 1] = p.y + radialVec.y;
        positions[idx * 3 + 2] = p.z + radialVec.z;

        uvs[idx * 2] = t;
        uvs[idx * 2 + 1] = j / radialSegments;
      }
    }

    for (let i = 0; i < tubularSegments; i++) {
      for (let j = 0; j < radialSegments; j++) {
        const a = i * ringStride + j;
        const b = (i + 1) * ringStride + j;
        const c = (i + 1) * ringStride + (j + 1);
        const d = i * ringStride + (j + 1);
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  return {
    geometry: buildMesh(0),
    outlineGeometry: buildMesh(outlineInflation),
  };
}
