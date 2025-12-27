import { vec3, quat } from 'gl-matrix';
import { VEC3_ZERO, VEC3_ONE, QUAT_DEFAULT } from '../../../common/gl-matrix-addon.js';
import MdlxGenericObject, { Flags } from '../../../parsers/mdlx/genericobject.js';
import AnimatedObject from './animatedobject.js';
import MdxModel from './model.js';

/**
 * An MDX generic object.
 */
export default class GenericObject extends AnimatedObject {
  index: number;
  name: string;
  objectId: number;
  parentId: number;
  pivot: vec3;
  dontInheritTranslation: boolean;
  dontInheritRotation: boolean;
  dontInheritScaling: boolean;
  billboarded: boolean;
  billboardedX: boolean;
  billboardedY: boolean;
  billboardedZ: boolean;
  cameraAnchored: boolean;
  anyBillboarding: boolean;

  constructor(model: MdxModel, object: MdlxGenericObject, index: number) {
    super(model, object);

    this.index = index;
    this.name = object.name;
    this.objectId = object.objectId;
    this.parentId = object.parentId;
    this.pivot = model.pivotPoints[object.objectId] as vec3 || vec3.create();

    const flags = object.flags;
    this.dontInheritTranslation = (flags & Flags.DontInheritTranslation) > 0;
    this.dontInheritRotation = (flags & Flags.DontInheritRotation) > 0;
    this.dontInheritScaling = (flags & Flags.DontInheritScaling) > 0;
    this.billboarded = (flags & Flags.Billboarded) > 0;
    this.billboardedX = (flags & Flags.BillboardedLockX) > 0;
    this.billboardedY = (flags & Flags.BillboardedLockY) > 0;
    this.billboardedZ = (flags & Flags.BillboardedLockZ) > 0;
    this.cameraAnchored = (flags & Flags.CameraAnchored) > 0;
    this.anyBillboarding = this.billboarded || this.billboardedX || this.billboardedY || this.billboardedZ;

    if (object.objectId === object.parentId) {
      this.parentId = -1;
    }

    this.addVariants('KGTR', 'translation');
    this.addVariants('KGRT', 'rotation');
    this.addVariants('KGSC', 'scale');
    this.addVariantIntersection(['translation', 'rotation', 'scale'], 'generic');
  }

  /**
   * Give a consistent visibility getter for all generic objects.
   * 
   * Many of the generic objects have animated visibilities, and will override this.
   */
  getVisibility(out: Float32Array, _sequence: number, _frame: number, _counter: number): number {
    // Intentionally unused parameters
    void _sequence;
    void _frame;
    void _counter;
    out[0] = 1;

    return -1;
  }

  getTranslation(out: vec3, sequence: number, frame: number, counter: number): number {
    return this.getVectorValue(out as Float32Array, 'KGTR', sequence, frame, counter, VEC3_ZERO as Float32Array);
  }

  getRotation(out: quat, sequence: number, frame: number, counter: number): number {
    return this.getQuatValue(out as Float32Array, 'KGRT', sequence, frame, counter, QUAT_DEFAULT as Float32Array);
  }

  getScale(out: vec3, sequence: number, frame: number, counter: number): number {
    return this.getVectorValue(out as Float32Array, 'KGSC', sequence, frame, counter, VEC3_ONE as Float32Array);
  }
}
