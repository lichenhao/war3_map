import Scene from '../../scene.js';
import EmittedObject from '../../emittedobject.js';
import EventObjectEmitterObject from './eventobjectemitterobject.js';
import MdxModelInstance from './modelinstance.js';
import EventObjectSndEmitter from './eventobjectsndemitter.js';

/**
 * An MDX spawned sound object.
 */
export default class EventObjectSnd extends EmittedObject {
  bind(): void {
    const emitter = this.emitter as EventObjectSndEmitter;
    const instance = emitter.instance as MdxModelInstance;
    const viewer = instance.model.viewer;
    const scene = instance.scene as Scene;

    // Is audio enabled both viewer-wide and in this scene?
    if (viewer.audioEnabled && scene.audioEnabled) {
      const emitterObject = emitter.emitterObject as EventObjectEmitterObject;
      const node = instance.nodes[emitterObject.index];
      const audioContext = scene.audioContext as AudioContext;
      const decodedBuffers = emitterObject.decodedBuffers;
      const panner = audioContext.createPanner();
      const source = audioContext.createBufferSource();
      const location = node.worldLocation;

      // Panner settings.
      panner.positionX.value = location[0];
      panner.positionY.value = location[1];
      panner.positionZ.value = location[2];
      panner.maxDistance = emitterObject.distanceCutoff;
      panner.refDistance = emitterObject.minDistance;
      panner.connect(audioContext.destination);

      // Source.
      source.buffer = decodedBuffers[(Math.random() * decodedBuffers.length) | 0];
      source.connect(panner);

      // Make a sound.
      source.start(0);
    }
  }

  update(_dt: number): void {
    // Intentionally unused parameter
    void _dt;
  }
}
