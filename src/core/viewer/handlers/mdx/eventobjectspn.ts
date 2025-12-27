import Scene from '../../scene.js';
import EmittedObject from '../../emittedobject.js';
import MdxModel from './model.js';
import EventObjectEmitterObject from './eventobjectemitterobject.js';
import MdxModelInstance from './modelinstance.js';
import EventObjectSpnEmitter from './eventobjectspnemitter.js';

/**
 * An MDX spawned model object.
 */
export default class EventObjectSpn extends EmittedObject {
  internalInstance: MdxModelInstance;

  constructor(emitter: EventObjectSpnEmitter) {
    super(emitter);

    const emitterObject = emitter.emitterObject as EventObjectEmitterObject;
    const internalModel = emitterObject.internalModel as MdxModel;

    this.internalInstance = internalModel.addInstance();
  }

  bind(): void {
    const emitter = this.emitter as EventObjectSpnEmitter;
    const instance = emitter.instance as MdxModelInstance;
    const scene = instance.scene as Scene;
    const node = instance.nodes[emitter.emitterObject.index];
    const internalInstance = this.internalInstance;

    internalInstance.setScene(scene);
    internalInstance.setSequence(0);
    internalInstance.setTransformation(node.worldLocation, node.worldRotation, node.worldScale);
    internalInstance.show();

    this.health = 1;
  }

  update(_dt: number): void{
    // Intentionally unused parameter
    void _dt;
    const instance = this.internalInstance;
    const model = instance.model as MdxModel;

    // Once the sequence finishes, this event object dies
    if (instance.frame >= model.sequences[0].interval[1]) {
      this.health = 0;

      instance.hide();
    }
  }
}
