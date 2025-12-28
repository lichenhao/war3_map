import War3MapViewer from "./core/viewer/handlers/w3x/viewer";
import urlWithParams from './core/common/urlwithparams';
import type { PathSolver } from "./core/viewer/handlerresource";
import { setupCamera } from "./lib/camera";
import { PhysicsSystem } from "./core/common/physics";
// import { MiniMap } from "./MiniMap";

export function hivePathSolver(src: string, params: { [k: string]: string }) {
    src = src.toLowerCase();

    if (window.location.hostname === '127.0.0.1') {
        return urlWithParams(`${window.location.origin}/assets?path=${src}`, params);
    } else {
        // if (params && (params.reforged || params.sc2)) {
        return `https://www.hiveworkshop.com/casc-contents?path=${src}`;
        // } else {
        //return `https://www.hiveworkshop.com/data/static_assets/mpq/tft/${src}`;
        // }
    }
}

export class Engine extends War3MapViewer {

    constructor(canvas: HTMLCanvasElement) {
        super(canvas, hivePathSolver as PathSolver, true);
    }

    /**
     * 启用/禁用碰撞盒可视化
     */
    toggleCollisionBoxVisualization(): void {
        this.showCollisionBoxes = !this.showCollisionBoxes;
    }

    /**
     * 获取物理系统实例
     */
    getPhysicsSystem(): PhysicsSystem {
        return this.physicsSystem;
    }

    /**
     * 通过屏幕坐标选择单位或装饰物
     */
    selectAtScreenPoint(screenX: number, screenY: number): void {
        super.selectAtScreenPoint(screenX, screenY);
    }

    /**
     * 清除当前选择
     */
    clearSelection(): void {
        this.selectedUnits.clear();
        this.selectedDoodads.clear();
    }

    /**
     * 获取当前选中的单位
     */
    getSelectedUnits(): any[] {
        return this.selectedUnits;
    }

    /**
     * 获取当前选中的装饰物
     */
    getSelectedDoodads(): any[] {
        return this.selectedDoodads;
    }

    setUpCamera() {
        setupCamera(this.map.worldScene, { distance: 3000 });
    }
}
