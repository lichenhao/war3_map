/**
 * Camera setup utilities
 */

export interface CameraConfig {
  position?: { x: number; y: number; z: number };
  target?: { x: number; y: number; z: number };
  speed?: number;
  sensitivity?: number;
  distance?: number;
}

export function setupCamera(
  context: HTMLCanvasElement | unknown,
  config?: CameraConfig
): void;

export function updateCamera(deltaTime: number): void;

export function getCameraPosition(): { x: number; y: number; z: number };
