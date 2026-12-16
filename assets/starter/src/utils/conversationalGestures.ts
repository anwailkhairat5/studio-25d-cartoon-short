import * as THREE from "three";

export type TalkGestureStyle =
  | "none"
  | "warm"
  | "explaining"
  | "pleading"
  | "questioning"
  | "quiet"
  | "pointing";

export interface ConversationalGestureDeltas {
  lShoulderPitch: number;
  lShoulderAbduct: number;
  lElbowFlex: number;
  lElbowInward: number;
  lWristPitch: number;
  lWristRoll: number;
  rShoulderPitch: number;
  rShoulderAbduct: number;
  rElbowFlex: number;
  rElbowInward: number;
  rWristPitch: number;
  rWristRoll: number;
  torsoTwist: number;
  torsoLeanX: number;
  weightShiftX: number;
  headNod: number;
  headYaw: number;
  headRoll: number;
}

const ZERO_DELTAS: ConversationalGestureDeltas = {
  lShoulderPitch: 0,
  lShoulderAbduct: 0,
  lElbowFlex: 0,
  lElbowInward: 0,
  lWristPitch: 0,
  lWristRoll: 0,
  rShoulderPitch: 0,
  rShoulderAbduct: 0,
  rElbowFlex: 0,
  rElbowInward: 0,
  rWristPitch: 0,
  rWristRoll: 0,
  torsoTwist: 0,
  torsoLeanX: 0,
  weightShiftX: 0,
  headNod: 0,
  headYaw: 0,
  headRoll: 0,
};

/**
 * Shared Layered Conversational Gesture Engine for BOTH CharacterGirl25D and Character25D.
 *
 * Principles:
 * 1. Asymmetric, non-repetitive phrase cadence (multi-harmonic phase-shifted beats — NEVER a metronomic sine wave!).
 * 2. Meaning-matched styles:
 *    - "explaining": calm open-palm alternating gestures + steady confirming head nods (Ayah recounting story)
 *    - "pleading": restrained hands lifting subtly toward chest + gentle trembling emotion (Mila begging Roki / crying to Ibu)
 *    - "questioning": asymmetric curious hand open + subtle head tilt & shoulder lift ("Apa maksud Ayah?")
 *    - "quiet": stillness as acting choice — tiny breath nod & minimal hand shift for whispered/hushed lines!
 *    - "warm": upbeat friendly open gestures for playful/affectionate dialog
 *    - "pointing": dominant arm gestures clearly toward target with secondary off-hand counterbalance
 * 3. Smooth speech-envelope blending (`talkBlend` 0..1) so idle -> talking -> idle NEVER snaps!
 * 4. Independent upper-body layer: composes cleanly over standing, kneeling, or walking legs without overwriting locomotion!
 */
export function computeConversationalGestures(
  t: number,
  style: TalkGestureStyle,
  talkBlend: number,
  liveVol: number,
  seedOffset = 0
): ConversationalGestureDeltas {
  const b = THREE.MathUtils.clamp(talkBlend, 0, 1);
  if (style === "none" || b <= 0.004) return ZERO_DELTAS;

  const smoothB = b * b * (3 - 2 * b);
  // Speech emphasis energy (stays smooth across syllables so arms don't jitter with every vowel!)
  const emphasis = smoothB * (0.48 + 0.52 * THREE.MathUtils.clamp(liveVol, 0, 1));

  // Non-repeating organic phrase rhythms (golden-ratio spaced frequencies avoid robotic loop feel!)
  const p1 = Math.sin(t * 2.15 + seedOffset);
  const p2 = Math.sin(t * 3.47 + seedOffset * 1.7 + 0.9);
  const p3 = Math.cos(t * 1.38 + seedOffset * 0.6);
  // Hand alternation envelope: shifts naturally between right-led, left-led, and balanced pauses
  const handSwap = Math.sin(t * 0.92 + seedOffset * 1.3);
  const rightDom = THREE.MathUtils.clamp(0.62 + handSwap * 0.38, 0.18, 1.0);
  const leftDom = THREE.MathUtils.clamp(0.62 - handSwap * 0.38, 0.18, 1.0);

  const beat = (p1 * 0.62 + p2 * 0.38) * emphasis;
  const softPulse = (0.5 + 0.5 * Math.sin(t * 2.65 + seedOffset + 0.4)) * emphasis;

  if (style === "quiet") {
    // Stillness as intentional acting choice for hushed whispers — tiny micro-nod & faint breath lean only!
    return {
      ...ZERO_DELTAS,
      rShoulderPitch: 0.06 * smoothB + softPulse * 0.04,
      rElbowFlex: 0.12 * smoothB + softPulse * 0.06,
      lShoulderPitch: 0.04 * smoothB,
      lElbowFlex: 0.08 * smoothB,
      torsoLeanX: 0.025 * smoothB,
      headNod: Math.sin(t * 2.2 + seedOffset) * 0.022 * emphasis,
      headRoll: 0.03 * smoothB,
    };
  }

  if (style === "pleading") {
    // Emotional, restrained inward chest-level gesture: shoulders soften, palms open gently upward-inward
    const tremor = Math.sin(t * 5.2 + seedOffset) * 0.015 * emphasis;
    return {
      lShoulderPitch: (0.28 + softPulse * 0.18 * leftDom) * smoothB + tremor,
      lShoulderAbduct: (0.08 + softPulse * 0.08 * leftDom) * smoothB,
      lElbowFlex: (0.64 + softPulse * 0.24 * leftDom) * smoothB,
      lElbowInward: (0.24 + softPulse * 0.1) * smoothB,
      lWristPitch: (-0.18 - beat * 0.14) * smoothB,
      lWristRoll: 0.22 * smoothB,
      rShoulderPitch: (0.34 + softPulse * 0.22 * rightDom) * smoothB - tremor,
      rShoulderAbduct: (0.1 + softPulse * 0.1 * rightDom) * smoothB,
      rElbowFlex: (0.72 + softPulse * 0.28 * rightDom) * smoothB,
      rElbowInward: (0.26 + softPulse * 0.1) * smoothB,
      rWristPitch: (-0.2 - beat * 0.16) * smoothB,
      rWristRoll: -0.24 * smoothB,
      torsoTwist: p3 * 0.045 * smoothB,
      torsoLeanX: (0.04 + softPulse * 0.025) * smoothB,
      weightShiftX: p3 * 0.012 * smoothB,
      headNod: (p1 * 0.036 + 0.025) * emphasis,
      headYaw: p3 * 0.045 * smoothB,
      headRoll: (0.045 + p2 * 0.028) * smoothB,
    };
  }

  if (style === "questioning") {
    // Curious asymmetric palm-open gesture + questioning head tilt & slight shoulder shrug
    return {
      lShoulderPitch: (0.16 + softPulse * 0.16) * smoothB,
      lShoulderAbduct: (0.12 + softPulse * 0.12) * smoothB,
      lElbowFlex: (0.48 + softPulse * 0.22) * smoothB,
      lElbowInward: -0.06 * smoothB,
      lWristPitch: -0.14 * smoothB,
      lWristRoll: 0.28 * smoothB,
      rShoulderPitch: (0.36 + softPulse * 0.26) * smoothB,
      rShoulderAbduct: (0.26 + softPulse * 0.22) * smoothB,
      rElbowFlex: (0.78 + softPulse * 0.26) * smoothB,
      rElbowInward: -0.12 * smoothB,
      rWristPitch: (-0.24 - beat * 0.18) * smoothB,
      rWristRoll: -0.34 * smoothB,
      torsoTwist: -0.06 * smoothB + p3 * 0.04 * smoothB,
      torsoLeanX: 0.03 * smoothB,
      weightShiftX: 0.014 * smoothB,
      headNod: -0.02 * smoothB + p1 * 0.03 * emphasis,
      headYaw: p2 * 0.055 * smoothB,
      headRoll: (0.09 + p1 * 0.035) * smoothB,
    };
  }

  if (style === "pointing") {
    // Purposeful right-arm directional gesture with balanced off-hand rest & lean-in
    return {
      lShoulderPitch: (0.12 + softPulse * 0.08) * smoothB,
      lShoulderAbduct: 0.08 * smoothB,
      lElbowFlex: 0.34 * smoothB,
      lElbowInward: 0.12 * smoothB,
      lWristPitch: -0.06 * smoothB,
      lWristRoll: 0.08 * smoothB,
      rShoulderPitch: (0.88 + beat * 0.14) * smoothB,
      rShoulderAbduct: (0.18 + p3 * 0.06) * smoothB,
      rElbowFlex: (0.28 - beat * 0.1) * smoothB,
      rElbowInward: 0.16 * smoothB,
      rWristPitch: (-0.12 - beat * 0.12) * smoothB,
      rWristRoll: -0.1 * smoothB,
      torsoTwist: -0.11 * smoothB,
      torsoLeanX: 0.045 * smoothB,
      weightShiftX: 0.015 * smoothB,
      headNod: p1 * 0.04 * emphasis,
      headYaw: 0.05 * smoothB,
      headRoll: -0.025 * smoothB,
    };
  }

  if (style === "warm") {
    // Cheerful, lively open conversational beats (calling Roki, friendly chat)
    return {
      lShoulderPitch: (0.24 + Math.max(0, -beat) * 0.32 * leftDom) * smoothB,
      lShoulderAbduct: (0.14 + softPulse * 0.16 * leftDom) * smoothB,
      lElbowFlex: (0.58 + Math.max(0, -beat) * 0.35 * leftDom) * smoothB,
      lElbowInward: 0.08 * smoothB,
      lWristPitch: (-0.14 + beat * 0.18) * smoothB,
      lWristRoll: 0.18 * smoothB,
      rShoulderPitch: (0.3 + Math.max(0, beat) * 0.36 * rightDom) * smoothB,
      rShoulderAbduct: (0.18 + softPulse * 0.2 * rightDom) * smoothB,
      rElbowFlex: (0.64 + Math.max(0, beat) * 0.38 * rightDom) * smoothB,
      rElbowInward: 0.08 * smoothB,
      rWristPitch: (-0.18 - beat * 0.22) * smoothB,
      rWristRoll: -0.22 * smoothB,
      torsoTwist: p1 * 0.075 * smoothB,
      torsoLeanX: 0.03 * smoothB,
      weightShiftX: p3 * 0.016 * smoothB,
      headNod: p1 * 0.052 * emphasis,
      headYaw: p2 * 0.06 * smoothB,
      headRoll: p1 * 0.042 * smoothB,
    };
  }

  // Default: "explaining" — composed, measured storytelling hand shifts (Ayah / calm narrator-speaker)
  return {
    lShoulderPitch: (0.22 + softPulse * 0.18 * leftDom) * smoothB,
    lShoulderAbduct: (0.12 + softPulse * 0.12 * leftDom) * smoothB,
    lElbowFlex: (0.62 + softPulse * 0.24 * leftDom) * smoothB,
    lElbowInward: (0.12 - p3 * 0.08) * smoothB,
    lWristPitch: (-0.14 + beat * 0.14) * smoothB,
    lWristRoll: 0.2 * smoothB,
    rShoulderPitch: (0.28 + softPulse * 0.24 * rightDom) * smoothB,
    rShoulderAbduct: (0.16 + softPulse * 0.16 * rightDom) * smoothB,
    rElbowFlex: (0.68 + softPulse * 0.28 * rightDom) * smoothB,
    rElbowInward: (0.12 + p3 * 0.08) * smoothB,
    rWristPitch: (-0.18 - beat * 0.18) * smoothB,
    rWristRoll: -0.24 * smoothB,
    torsoTwist: (rightDom - leftDom) * -0.09 * smoothB,
    torsoLeanX: 0.025 * smoothB,
    weightShiftX: (rightDom - leftDom) * 0.014 * smoothB,
    headNod: (p1 * 0.042 + p2 * 0.018) * emphasis,
    headYaw: p3 * 0.05 * smoothB,
    headRoll: p3 * 0.032 * smoothB,
  };
}
