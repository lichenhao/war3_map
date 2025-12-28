import { vec3 } from 'gl-matrix';
import { AABB, Sphere, PhysicsSystem } from './physics.js';

/**
 * 物理引擎使用示例
 */
export class PhysicsExample {
  private physicsSystem: PhysicsSystem;

  constructor() {
    this.physicsSystem = PhysicsSystem.getInstance();
  }

  /**
   * 创建示例场景
   */
  createExampleScene(): void {
    // 创建几个AABB碰撞盒
    const box1 = new AABB(vec3.fromValues(0, 0, 0), vec3.fromValues(100, 100, 100), 'box1');
    const box2 = new AABB(vec3.fromValues(150, 0, 0), vec3.fromValues(100, 100, 100), 'box2');
    const box3 = new AABB(vec3.fromValues(0, 150, 0), vec3.fromValues(50, 50, 50), 'box3');
    
    // 创建一个球体碰撞盒
    const sphere = new Sphere(vec3.fromValues(200, 200, 100), 50, 'sphere1');
    
    // 将碰撞体添加到物理世界
    const world = this.physicsSystem.getWorld();
    world.addCollisionBox(box1);
    world.addCollisionBox(box2);
    world.addCollisionBox(box3);
    world.addCollisionBox(sphere);
    
    // 启用调试模式
    world.setDebugMode(true);
    
    console.log('物理示例场景创建完成');
  }

  /**
   * 模拟物理更新
   */
  simulate(): void {
    const world = this.physicsSystem.getWorld();
    world.update();
  }
}