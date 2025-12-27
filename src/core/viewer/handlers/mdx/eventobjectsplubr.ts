import { vec3 } from 'gl-matrix';
import EmittedObject from '../../emittedobject.js';
import EventObjectEmitterObject from './eventobjectemitterobject.js';
import MdxModelInstance from './modelinstance.js';
import EventObjectSplEmitter from './eventobjectsplemitter.js';
import EventObjectUbrEmitter from './eventobjectubremitter.js';

const vertexHeap = vec3.create();

/**
 * An MDX splat or ubersplat object.
 */
export default class EventObjectSplUbr extends EmittedObject {
  vertices = new Float32Array(12);

  bind(): void {
    const emitter = this.emitter as EventObjectSplEmitter | EventObjectUbrEmitter;
    const instance = emitter.instance as MdxModelInstance;
    const emitterObject = emitter.emitterObject as EventObjectEmitterObject;
    const vertices = this.vertices;
    const scale = emitterObject.scale;
    const { worldLocation, worldRotation } = instance.nodes[emitterObject.index];

    this.health = emitterObject.lifeSpan;

    vec3.set(vertexHeap, scale, scale, 0);
    vec3.transformQuat(vertexHeap, vertexHeap, worldRotation);
    vec3.add(vertices.subarray(0, 2) as vec3, vertexHeap, worldLocation);

    vec3.set(vertexHeap, -scale, scale, 0);
    vec3.transformQuat(vertexHeap, vertexHeap, worldRotation);
    vec3.add(vertices.subarray(3, 5) as vec3, vertexHeap, worldLocation);

    vec3.set(vertexHeap, -scale, -scale, 0);
    vec3.transformQuat(vertexHeap, vertexHeap, worldRotation);
    vec3.add(vertices.subarray(6, 8) as vec3, vertexHeap, worldLocation);

    vec3.set(vertexHeap, scale, -scale, 0);
    vec3.transformQuat(vertexHeap, vertexHeap, worldRotation);
    vec3.add(vertices.subarray(9, 11) as vec3, vertexHeap, worldLocation);
  }

  update(dt: number): void {
    this.health -= dt;
  }
}
