import Geoset from './geoset.js';
import Layer from './layer.js';
import Material from './material.js';

/**
 * The type of skinning a batch uses.
 * 
 * Vertex groups are used for SD batches with a range of 0-4 bones per vertex.
 * 
 * Extended vertex groups are used for SD batches with a range of 0-8 bones per vertex.
 * 
 * Skin is used for HD batches with a range of 0-4 bones per vertex.
 */
export const SkinningType = {
  VertexGroups: 0,
  ExtendedVertexGroups: 1,
  Skin: 2,
} as const;

export type SkinningType = typeof SkinningType[keyof typeof SkinningType];

/**
 * An MDX batch.
 */
export class Batch {
  index: number;
  geoset: Geoset;
  layer: Layer;
  material: Material | null;
  skinningType: SkinningType;
  isHd: boolean;

  constructor(index: number, geoset: Geoset, layerOrMaterial: Layer | Material, skinningType: SkinningType, isHd: boolean) {
    let material;
    let layer;

    if (isHd) {
      material = layerOrMaterial as Material;
      layer = material.layers[0];
    } else {
      material = null;
      layer = layerOrMaterial as Layer;
    }

    this.index = index;
    this.geoset = geoset;
    this.skinningType = skinningType;
    this.isHd = isHd;
    this.layer = layer;
    this.material = material;
  }
}
