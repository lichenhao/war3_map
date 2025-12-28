import type { FetchDataTypeName } from '../../../common/fetchdatatype.js';
import { MappedData } from '../../../utils/mappeddata.js';
import ModelViewer, { type Handler } from '../../viewer.js';
import Shader from '../../gl/shader.js';
import type { PathSolver } from '../../handlerresource.js';
import mdxHandler from '../mdx/handler.js';
import blpHandler from '../blp/handler.js';
import tgaHandler from '../tga/handler.js';
import ddsHandler from '../dds/handler.js';
import groundVert from './shaders/ground.vert.js';
import groundFrag from './shaders/ground.frag.js';
import waterVert from './shaders/water.vert.js';
import waterFrag from './shaders/water.frag.js';
import cliffsVert from './shaders/cliffs.vert.js';
import cliffsFrag from './shaders/cliffs.frag.js';
import War3MapViewerMap from './map.js';
import GenericResource from '../../genericresource.js';
import { PhysicsSystem, CollisionBoxType } from '../../../common/physics.js';
import DebugRenderer from '../../debugrenderer.js';
import { vec3 } from 'gl-matrix';

export default class War3MapViewer extends ModelViewer {
  wc3PathSolver: PathSolver;
  isReforged: boolean;
  groundShader: Shader;
  waterShader: Shader;
  cliffShader: Shader;
  terrainData = new MappedData();
  cliffTypesData = new MappedData();
  waterData = new MappedData();
  doodadsData = new MappedData();
  doodadMetaData = new MappedData();
  destructableMetaData = new MappedData();
  unitsData = new MappedData();
  unitMetaData = new MappedData();
  loadedBaseFiles = false;
  map: War3MapViewerMap | null = null;
  physicsSystem = PhysicsSystem.getInstance();
  debugRenderer: DebugRenderer;
  showCollisionBoxes = false;

  constructor(canvas: HTMLCanvasElement, wc3PathSolver: PathSolver, isReforged: boolean) {
    super(canvas);

    const webgl = this.webgl;

    // Data textures.
    if (!webgl.ensureExtension('OES_texture_float')) {
      throw new Error('War3MapViewer: No float texture support!');
    }

    // Optionally used for cliff renering.
    if (!webgl.ensureExtension('OES_vertex_array_object')) {
      console.warn('War3MapViewer: No vertex array object support! This might reduce performance.');
    }

    this.on('error', (e) => console.log(e));

    this.addHandler(mdxHandler as Handler, wc3PathSolver, isReforged);
    this.addHandler(blpHandler as Handler);
    this.addHandler(tgaHandler as Handler);
    this.addHandler(ddsHandler as Handler);

    this.wc3PathSolver = wc3PathSolver;
    this.isReforged = isReforged;

    this.groundShader = this.webgl.createShader(groundVert, groundFrag);
    this.waterShader = this.webgl.createShader(waterVert, waterFrag);
    this.cliffShader = this.webgl.createShader(cliffsVert, cliffsFrag);

    this.debugRenderer = new DebugRenderer(this);
    this.loadBaseFiles();
  }

  async loadBaseFiles(): Promise<void> {
    const promises = [
      this.loadBaseFile('TerrainArt\\Terrain.slk', 'text'),
      this.loadBaseFile('TerrainArt\\CliffTypes.slk', 'text'),
      this.loadBaseFile('TerrainArt\\Water.slk', 'text'),
      this.loadBaseFile('Doodads\\Doodads.slk', 'text'),
      this.loadBaseFile('Doodads\\DoodadMetaData.slk', 'text'),
      this.loadBaseFile('Units\\DestructableData.slk', 'text'),
      this.loadBaseFile('Units\\DestructableMetaData.slk', 'text'),
      this.loadBaseFile('Units\\UnitData.slk', 'text'),
      this.loadBaseFile('Units\\unitUI.slk', 'text'),
      this.loadBaseFile('Units\\ItemData.slk', 'text'),
      this.loadBaseFile('Units\\UnitMetaData.slk', 'text'),
    ];

    let reforgedPromises;

    if (this.isReforged) {
      reforgedPromises = [
        this.loadBaseFile('Doodads\\doodadSkins.txt', 'text'),
        this.loadBaseFile('Units\\destructableSkin.txt', 'text'),
        this.loadBaseFile('Units\\unitSkin.txt', 'text'),
        this.loadBaseFile('Units\\itemSkin.txt', 'text'),
      ];
    }

    const [terrain, cliffTypes, water, doodads, doodadMetaData, destructableData, destructableMetaData, unitData, unitUi, itemData, unitMetaData] = await Promise.all(promises);

    if (!terrain || !cliffTypes || !water || !doodads || !doodadMetaData || !destructableData || !destructableMetaData || !unitData || !unitUi || !itemData || !unitMetaData) {
      throw new Error('Failed to load the base files');
    }

    this.terrainData.load(terrain.data as string);
    this.cliffTypesData.load(cliffTypes.data as string);
    this.waterData.load(water.data as string);
    this.doodadsData.load(doodads.data as string);
    this.doodadMetaData.load(doodadMetaData.data as string);
    this.doodadsData.load(destructableData.data as string);
    this.destructableMetaData.load(destructableMetaData.data as string);
    this.unitsData.load(unitData.data as string);
    this.unitsData.load(unitUi.data as string);
    this.unitsData.load(itemData.data as string);
    this.unitMetaData.load(unitMetaData.data as string);

    if (reforgedPromises) {
      const [doodadSkins, destructableSkin, unitSkin, itemSkin] = await Promise.all(reforgedPromises);

      if (!doodadSkins || !destructableSkin || !unitSkin || !itemSkin) {
        throw new Error('Failed to load the base Reforged files');
      }

      this.doodadsData.load(doodadSkins.data as string);
      this.doodadsData.load(destructableSkin.data as string);
      this.unitsData.load(unitSkin.data as string);
      this.unitsData.load(itemSkin.data as string);
    }

    this.loadedBaseFiles = true;
    this.emit('loadedbasefiles');
  }

  loadBaseFile(path: string, dataType: FetchDataTypeName): Promise<GenericResource | undefined> {
    return super.loadGeneric(this.wc3PathSolver(path) as string, dataType);
  }

  /**
   * Load a map from a buffer.
   */
  loadMap(buffer: ArrayBuffer | Uint8Array): void {
    if (this.loadedBaseFiles) {
      if (this.map) {
        this.map.die();
      }

      this.map = new War3MapViewerMap(this, buffer);
    }
  }

  /**
   * Update the map.
   */
  override update(): void {
    if (this.map) {
      super.update();

      this.map.update();
      
      // 更新物理系统
      this.physicsSystem.getWorld().update();
    }
  }

  /**
   * Render the map.
   */
  override render(): void {
    if (this.map) {
      this.map.render();
      
      // 渲染碰撞盒（如果启用）
      if (this.showCollisionBoxes) {
        this.renderCollisionBoxes();
      }
    }
  }
  
  /**
   * 渲染碰撞盒
   */
  renderCollisionBoxes(): void {
    const gl = this.gl;
    const collisionBoxes = this.physicsSystem.getWorld().getAllCollisionBoxes();
    
    // 保存当前状态
    const currentDepthTest = gl.getParameter(gl.DEPTH_TEST);
    
    // 启用深度测试
    gl.enable(gl.DEPTH_TEST);
    
    // 使用当前场景的视图投影矩阵
    const camera = this.scenes[0]?.camera;
    if (camera && collisionBoxes.length > 0) {
      const mvpMatrix = camera.viewProjectionMatrix;
      
      for (const collisionBox of collisionBoxes) {
        if (collisionBox.enabled) {
          if (collisionBox.type === CollisionBoxType.AABB) {
            this.debugRenderer.renderAABB(
              collisionBox.center,
              collisionBox.size,
              vec3.fromValues(1, 1, 1), // 白色
              mvpMatrix
            );
          } else if (collisionBox.type === CollisionBoxType.SPHERE) {
            this.debugRenderer.renderSphere(
              collisionBox.center,
              collisionBox.radius || 1,
              vec3.fromValues(1, 1, 1), // 白色
              mvpMatrix
            );
          }
        }
      }
    }
    
    // 恢复原来的状态
    if (!currentDepthTest) {
      gl.disable(gl.DEPTH_TEST);
    }
  }
  
  /**
   * 启用/禁用碰撞盒可视化
   */
  toggleCollisionBoxVisualization(): void {
    this.showCollisionBoxes = !this.showCollisionBoxes;
  }
  
  /**
   * 添加碰撞体到物理世界
   */
  addCollisionBox(collisionBox: any): void {
    this.physicsSystem.getWorld().addCollisionBox(collisionBox);
  }
  
  /**
   * 移除碰撞体
   */
  removeCollisionBox(id: string): void {
    this.physicsSystem.getWorld().removeCollisionBox(id);
  }
}
