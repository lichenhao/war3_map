import { VEC3_ZERO, VEC3_ONE, QUAT_DEFAULT } from '../../../common/gl-matrix-addon.js';
import MdlxTextureAnimation from '../../../parsers/mdlx/textureanimation.js';
import AnimatedObject from './animatedobject.js';
import MdxModel from './model.js';

/**
 * An MDX texture animation.
 */
export default class TextureAnimation extends AnimatedObject {
  constructor(model: MdxModel, textureAnimation: MdlxTextureAnimation) {
    super(model, textureAnimation);

    this.addVariants('KTAT', 'translation');
    this.addVariants('KTAR', 'rotation');
    this.addVariants('KTAS', 'scale');
  }

  getTranslation(out: Float32Array, sequence: number, frame: number, counter: number): number {
    return this.getVectorValue(out, 'KTAT', sequence, frame, counter, VEC3_ZERO as Float32Array);
  }

  getRotation(out: Float32Array, sequence: number, frame: number, counter: number): number {
    return this.getQuatValue(out, 'KTAR', sequence, frame, counter, QUAT_DEFAULT as Float32Array);
  }

  getScale(out: Float32Array, sequence: number, frame: number, counter: number): number {
    return this.getVectorValue(out, 'KTAS', sequence, frame, counter, VEC3_ONE as Float32Array);
  }
}
