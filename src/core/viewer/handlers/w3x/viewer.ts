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
import { screenPointToRay, raycastCollision, Ray } from '../../../common/raycast.js';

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
  
  // 选择系统相关
  selectedUnits: Set<any> = new Set();
  selectedDoodads: Set<any> = new Set();
  enableSelection = true;
  collisionBoxToObjectMap = new Map<string, { type: 'unit' | 'doodad', object: any }>();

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
      
      // 同步碰撞体位置
      this.syncCollisionBoxesWithObjects();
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
  addCollisionBox(collisionBox: any, type: 'unit' | 'doodad' | null = null, object: any = null): void {
    this.physicsSystem.getWorld().addCollisionBox(collisionBox);
    
    // 如果提供了类型和对象，建立映射关系
    if (type && object) {
      this.collisionBoxToObjectMap.set(collisionBox.id, { type, object });
    }
  }
  
  /**
   * 移除碰撞体
   */
  removeCollisionBox(id: string): void {
    this.physicsSystem.getWorld().removeCollisionBox(id);
  }
  
  /**
   * 通过屏幕坐标选择单位或装饰物
   */
  selectAtScreenPoint(screenX: number, screenY: number): void {
    if (!this.enableSelection || !this.map) return;
    
    // 清除当前选择
    this.clearSelection();
    
    // 从屏幕坐标生成射线
    const camera = this.scenes[0]?.camera;
    if (!camera) return;
    
    const ray = screenPointToRay(screenX, screenY, this.canvas, camera);
    
    // 检查与所有碰撞体的交集
    const collisionBoxes = this.physicsSystem.getWorld().getAllCollisionBoxes();
    const hitResults: Array<{collisionBox: any, distance: number}> = [];
    
    for (const collisionBox of collisionBoxes) {
      if (raycastCollision(ray, collisionBox)) {
        // 计算射线原点到碰撞盒中心的距离
        const distance = vec3.distance(ray.origin, collisionBox.center);
        hitResults.push({ collisionBox, distance });
      }
    }
    
    // 按距离排序，选择最近的
    hitResults.sort((a, b) => a.distance - b.distance);
    
    if (hitResults.length > 0) {
      const closestHit = hitResults[0];
      
      // 根据碰撞盒ID找到对应的单位或装饰物
      this.selectByCollisionBoxId(closestHit.collisionBox.id);
    }
  }
  
  /**
   * 根据碰撞盒ID选择单位或装饰物
   */
  private selectByCollisionBoxId(collisionBoxId: string): void {
    if (!this.map) return;
    
    const mappedObject = this.collisionBoxToObjectMap.get(collisionBoxId);
    if (mappedObject) {
      if (mappedObject.type === 'unit') {
        this.selectedUnits.add(mappedObject.object);
        this.highlightSelectedUnit(mappedObject.object);
      } else if (mappedObject.type === 'doodad') {
        this.selectedDoodads.add(mappedObject.object);
        this.highlightSelectedDoodad(mappedObject.object);
      }
    }
  }
  
  /**
   * 高亮选中的单位
   */
  private highlightSelectedUnit(unit: any): void {
    // 这里可以改变单位的颜色或应用其他高亮效果
    if (unit.instance) {
      // 临时改变顶点颜色作为高亮效果
      unit.instance.setVertexColor([1, 0.8, 0, 1]); // 金色高亮
    }
  }
  
  /**
   * 高亮选中的装饰物
   */
  private highlightSelectedDoodad(doodad: any): void {
    // 这里可以改变装饰物的颜色或应用其他高亮效果
    if (doodad.instance) {
      // 临时改变顶点颜色作为高亮效果
      doodad.instance.setVertexColor([1, 0.8, 0, 1]); // 金色高亮
    }
  }
  
  /**
   * 清除选择
   */
  clearSelection(): void {
    // 恢复之前选中的单位的颜色
    for (const unit of this.selectedUnits) {
      if (unit.instance) {
        // 恢复原始颜色
        unit.instance.setVertexColor([1, 1, 1, 1]); // 恢复为白色
      }
    }
    
    // 恢复之前选中的装饰物的颜色
    for (const doodad of this.selectedDoodads) {
      if (doodad.instance) {
        // 恢复原始颜色
        doodad.instance.setVertexColor([1, 1, 1, 1]); // 恢复为白色
      }
    }
    
    this.selectedUnits.clear();
    this.selectedDoodads.clear();
  }
  
  /**
   * 获取当前选中的单位
   */
  getSelectedUnits(): any[] {
    return Array.from(this.selectedUnits);
  }
  
  /**
   * 获取当前选中的装饰物
   */
  getSelectedDoodads(): any[] {
    return Array.from(this.selectedDoodads);
  }
  
  /**
   * 更新碰撞盒位置
   */
  updateCollisionBoxPosition(collisionBoxId: string, newPosition: vec3): void {
    const collisionBox = this.physicsSystem.getWorld().getCollisionBox(collisionBoxId);
    if (collisionBox) {
      vec3.copy(collisionBox.center, newPosition);
    }
  }
  
  /**
   * 同步碰撞体位置
   */
  syncCollisionBoxesWithObjects(): void {
    // 更新所有单位的碰撞体位置
    for (const unit of this.map?.units || []) {
      if (unit.instance && unit.instance.worldLocation) {
        // 遍历所有碰撞体，查找与该单位关联的碰撞体
        for (const [collisionBoxId, mappedObject] of this.collisionBoxToObjectMap.entries()) {
          if (mappedObject.type === 'unit' && mappedObject.object === unit) {
            this.updateCollisionBoxPosition(collisionBoxId, unit.instance.worldLocation as vec3);
          }
        }
      }
    }
    
    // 更新所有装饰物的碰撞体位置
    for (const doodad of this.map?.doodads || []) {
      if (doodad.instance && doodad.instance.worldLocation) {
        // 遍历所有碰撞体，查找与该装饰物关联的碰撞体
        for (const [collisionBoxId, mappedObject] of this.collisionBoxToObjectMap.entries()) {
          if (mappedObject.type === 'doodad' && mappedObject.object === doodad) {
            this.updateCollisionBoxPosition(collisionBoxId, doodad.instance.worldLocation as vec3);
          }
        }
      }
    }
  }
}
