import { vec3, mat4, mat3 } from 'gl-matrix';
import type Camera from '../../core/viewer/camera.js';
import type { ICollisionBox, AABB } from './physics.js';

/**
 * 射线类
 */
export class Ray {
  origin: vec3;
  direction: vec3;

  constructor(origin: vec3 = vec3.create(), direction: vec3 = vec3.create()) {
    this.origin = vec3.clone(origin);
    this.direction = vec3.clone(direction);
    vec3.normalize(this.direction, this.direction);
  }
}

/**
 * 射线与AABB碰撞检测
 */
export function rayAABBCollision(ray: Ray, aabb: AABB): boolean {
  const min = vec3.create();
  const max = vec3.create();
  
  vec3.subtract(min, aabb.center, vec3.scale(vec3.create(), aabb.size, 0.5));
  vec3.add(max, aabb.center, vec3.scale(vec3.create(), aabb.size, 0.5));

  // 计算射线与AABB的交点
  const t1 = vec3.create();
  const t2 = vec3.create();
  
  for (let i = 0; i < 3; i++) {
    if (Math.abs(ray.direction[i]) < 1e-6) {
      // 射线与该轴平行
      if (ray.origin[i] < min[i] || ray.origin[i] > max[i]) {
        return false;
      }
      t1[i] = -Infinity;
      t2[i] = Infinity;
    } else {
      t1[i] = (min[i] - ray.origin[i]) / ray.direction[i];
      t2[i] = (max[i] - ray.origin[i]) / ray.direction[i];
      
      if (t1[i] > t2[i]) {
        [t1[i], t2[i]] = [t2[i], t1[i]]; // 交换
      }
    }
  }

  const tNear = Math.max(Math.max(t1[0], t1[1]), t1[2]);
  const tFar = Math.min(Math.min(t2[0], t2[1]), t2[2]);

  // 如果tNear > tFar，则没有交点
  if (tNear > tFar) {
    return false;
  }

  // 如果tFar < 0，则射线朝相反方向
  if (tFar < 0) {
    return false;
  }

  return true;
}

/**
 * 从屏幕坐标生成射线
 */
export function screenPointToRay(
  screenX: number,
  screenY: number,
  canvas: HTMLCanvasElement,
  camera: Camera
): Ray {
  // 标准化设备坐标 (-1 到 1)
  const ndcX = (screenX / canvas.width) * 2 - 1;
  const ndcY = 1 - (screenY / canvas.height) * 2; // Y轴翻转

  // 创建近平面和远平面上的点
  const nearPoint = vec3.fromValues(ndcX, ndcY, -1);
  const farPoint = vec3.fromValues(ndcX, ndcY, 1);

  // 逆向投影变换
  const viewProjectionInverse = mat4.invert(mat4.create(), camera.viewProjectionMatrix);

  // 将点转换为世界坐标
  vec3.transformMat4(nearPoint, nearPoint, viewProjectionInverse);
  vec3.transformMat4(farPoint, farPoint, viewProjectionInverse);

  // 计算射线方向
  const direction = vec3.create();
  vec3.subtract(direction, farPoint, nearPoint);
  vec3.normalize(direction, direction);

  return new Ray(nearPoint, direction);
}

/**
 * 检测射线与碰撞体的交集
 */
export function raycastCollision(
  ray: Ray,
  collisionBox: ICollisionBox
): boolean {
  if (!collisionBox.enabled) {
    return false;
  }

  if (collisionBox.type === 'AABB') {
    return rayAABBCollision(ray, collisionBox as AABB);
  }
  
  // 可以扩展其他类型的碰撞体检测
  return false;
}