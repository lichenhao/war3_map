import { vec3, quat } from 'gl-matrix';
import { clamp, lerp } from '../../../common/math.js';
import { AnimationReference } from '../../../parsers/m3/animationreference.js';
import M3ParserSd from '../../../parsers/m3/sd.js';

const vectorHeap = vec3.create();
const quatHeap = quat.create();

/**
 * Sequence data.
 */
class M3Sd {
  keys: Int32Array;
  values: vec3[] | quat[] | number[];
  biggestKey: number;

  constructor(sd: M3ParserSd) {
    this.keys = sd.keys.get() as Int32Array;
    this.values = sd.values.get() as vec3[]; // Fake typecasting to avoid a TS error.
    this.biggestKey = sd.biggestKey;
  }
}

/**
 * A sequence data container.
 */
export default class M3SdContainer {
  sd: M3Sd[] = [];

  addSds(sds: M3ParserSd[]): void {
    for (const sd of sds) {
      this.sd.push(new M3Sd(sd));
    }
  }

  getValueUnsafe(index: number, animationReference: AnimationReference, frame: number, runsConcurrent: number): number | vec3 | quat | Uint8Array | null {
    const sd = this.sd[index];

    if (runsConcurrent) {
      frame = frame % sd.biggestKey;
    }

    const keys = sd.keys;
    const values = sd.values;

    // getInterval
    let a = keys.length;
    let b = 0;

    while (b !== keys.length && frame > keys[b]) {
      a = b;
      b++;
    }

    const length = keys.length;

    if (a === length) {
      if (b === length) {
        return animationReference.initValue;
      } else {
        return values[b];
      }
    }

    if (b === length || a >= b) {
      return values[a];
    }

    const t = clamp((frame - keys[a]) / (keys[b] - keys[a]), 0, 1);
    const va = values[a];
    const vb = values[b];
    const interpolationType = animationReference.interpolationType;
    const fakeVa = va as vec3; /// UGLY!!!

    if (fakeVa.length === 4) {
      if (interpolationType === 0) {
        return quat.copy(quatHeap, va as quat);
      } else {
        return quat.slerp(quatHeap, va as quat, vb as quat, t);
      }
    } else if (fakeVa.length === 3) {
      if (interpolationType === 0) {
        return vec3.copy(vectorHeap, va as vec3);
      } else {
        return vec3.lerp(vectorHeap, va as vec3, vb as vec3, t);
      }
    } else {
      if (interpolationType === 0) {
        return va as number;
      } else {
        return lerp(va as number, vb as number, t);
      }
    }
  }
}
