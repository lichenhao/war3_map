import { vec3, mat4 } from 'gl-matrix';

/**
 * 碰撞盒类型枚举
 */
export enum CollisionBoxType {
  AABB = 'AABB',           // 轴对齐包围盒
  OBB = 'OBB',            // 有向包围盒
  SPHERE = 'SPHERE',      // 球体
  MESH = 'MESH'           // 网格碰撞
}

/**
 * 碰撞盒接口
 */
export interface ICollisionBox {
  type: CollisionBoxType;
  center: vec3;
  size: vec3;
  rotation?: mat4;
  radius?: number;
  id: string;
  enabled: boolean;
}

/**
 * 轴对齐包围盒 (AABB)
 */
export class AABB implements ICollisionBox {
  type: CollisionBoxType = CollisionBoxType.AABB;
  center: vec3;
  size: vec3;
  id: string;
  enabled: boolean = true;

  constructor(center: vec3, size: vec3, id: string = '') {
    this.center = vec3.clone(center);
    this.size = vec3.clone(size);
    this.id = id || `aabb_${Date.now()}`;
  }

  /**
   * 检查与另一个AABB的碰撞
   */
  intersects(other: AABB): boolean {
    return (
      this.center[0] - this.size[0] / 2 < other.center[0] + other.size[0] / 2 &&
      this.center[0] + this.size[0] / 2 > other.center[0] - other.size[0] / 2 &&
      this.center[1] - this.size[1] / 2 < other.center[1] + other.size[1] / 2 &&
      this.center[1] + this.size[1] / 2 > other.center[1] - other.size[1] / 2 &&
      this.center[2] - this.size[2] / 2 < other.center[2] + other.size[2] / 2 &&
      this.center[2] + this.size[2] / 2 > other.center[2] - other.size[2] / 2
    );
  }

  /**
   * 获取AABB的最小点
   */
  getMin(): vec3 {
    const min = vec3.create();
    vec3.subtract(min, this.center, vec3.scale(vec3.create(), this.size, 0.5));
    return min;
  }

  /**
   * 获取AABB的最大点
   */
  getMax(): vec3 {
    const max = vec3.create();
    vec3.add(max, this.center, vec3.scale(vec3.create(), this.size, 0.5));
    return max;
  }

  /**
   * 更新AABB的位置
   */
  updatePosition(x: number, y: number, z: number): void {
    vec3.set(this.center, x, y, z);
  }
}

/**
 * 球体碰撞盒
 */
export class Sphere implements ICollisionBox {
  type: CollisionBoxType = CollisionBoxType.SPHERE;
  center: vec3;
  size: vec3;
  radius: number;
  id: string;
  enabled: boolean = true;

  constructor(center: vec3, radius: number, id: string = '') {
    this.center = vec3.clone(center);
    this.radius = radius;
    this.size = vec3.fromValues(radius * 2, radius * 2, radius * 2);
    this.id = id || `sphere_${Date.now()}`;
  }

  /**
   * 检查与另一个球体的碰撞
   */
  intersectsSphere(other: Sphere): boolean {
    const distance = vec3.distance(this.center, other.center);
    return distance < (this.radius + other.radius);
  }

  /**
   * 检查与AABB的碰撞
   */
  intersectsAABB(aabb: AABB): boolean {
    // 获取AABB的最近点
    const closestPoint = vec3.create();
    const min = aabb.getMin();
    const max = aabb.getMax();
    
    closestPoint[0] = Math.max(min[0], Math.min(this.center[0], max[0]));
    closestPoint[1] = Math.max(min[1], Math.min(this.center[1], max[1]));
    closestPoint[2] = Math.max(min[2], Math.min(this.center[2], max[2]));
    
    // 检查球心到最近点的距离
    const distance = vec3.distance(this.center, closestPoint);
    return distance < this.radius;
  }
}

/**
 * 物理世界类 - 管理所有碰撞体
 */
export class PhysicsWorld {
  private collisionBoxes: Map<string, ICollisionBox> = new Map();
  private debugMode: boolean = false;

  /**
   * 添加碰撞体到物理世界
   */
  addCollisionBox(collisionBox: ICollisionBox): void {
    this.collisionBoxes.set(collisionBox.id, collisionBox);
  }

  /**
   * 移除碰撞体
   */
  removeCollisionBox(id: string): void {
    this.collisionBoxes.delete(id);
  }

  /**
   * 获取碰撞体
   */
  getCollisionBox(id: string): ICollisionBox | undefined {
    return this.collisionBoxes.get(id);
  }

  /**
   * 更新物理世界 - 检测碰撞
   */
  update(): void {
    const collisionBoxes = Array.from(this.collisionBoxes.values()).filter(box => box.enabled);
    
    // 简单的O(n²)碰撞检测
    for (let i = 0; i < collisionBoxes.length; i++) {
      for (let j = i + 1; j < collisionBoxes.length; j++) {
        const box1 = collisionBoxes[i];
        const box2 = collisionBoxes[j];
        
        if (this.checkCollision(box1, box2)) {
          // 触发碰撞事件
          this.onCollision(box1, box2);
        }
      }
    }
  }

  /**
   * 检查两个碰撞体之间的碰撞
   */
  private checkCollision(box1: ICollisionBox, box2: ICollisionBox): boolean {
    if (!box1.enabled || !box2.enabled) return false;

    if (box1.type === CollisionBoxType.AABB && box2.type === CollisionBoxType.AABB) {
      return (box1 as AABB).intersects(box2 as AABB);
    } else if (box1.type === CollisionBoxType.SPHERE && box2.type === CollisionBoxType.SPHERE) {
      return (box1 as Sphere).intersectsSphere(box2 as Sphere);
    } else if (box1.type === CollisionBoxType.SPHERE && box2.type === CollisionBoxType.AABB) {
      return (box1 as Sphere).intersectsAABB(box2 as AABB);
    } else if (box1.type === CollisionBoxType.AABB && box2.type === CollisionBoxType.SPHERE) {
      return (box2 as Sphere).intersectsAABB(box1 as AABB);
    }

    return false;
  }

  /**
   * 碰撞回调函数
   */
  private onCollision(box1: ICollisionBox, box2: ICollisionBox): void {
    if (this.debugMode) {
      console.log(`Collision detected between ${box1.id} and ${box2.id}`);
    }
  }

  /**
   * 启用/禁用调试模式
   */
  setDebugMode(enabled: boolean): void {
    this.debugMode = enabled;
  }

  /**
   * 获取所有碰撞体
   */
  getAllCollisionBoxes(): ICollisionBox[] {
    return Array.from(this.collisionBoxes.values());
  }

  /**
   * 清除所有碰撞体
   */
  clear(): void {
    this.collisionBoxes.clear();
  }
}

/**
 * 物理系统单例
 */
export class PhysicsSystem {
  private static instance: PhysicsSystem;
  private world: PhysicsWorld;

  private constructor() {
    this.world = new PhysicsWorld();
  }

  public static getInstance(): PhysicsSystem {
    if (!PhysicsSystem.instance) {
      PhysicsSystem.instance = new PhysicsSystem();
    }
    return PhysicsSystem.instance;
  }

  public getWorld(): PhysicsWorld {
    return this.world;
  }
}