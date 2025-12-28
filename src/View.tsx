import { useEffect, useRef, useState } from "react";
import { Engine } from "./Engine";
import { createRoot } from "react-dom/client";
import React from "react";
import { extname } from "./core/common/path";

export default function App() {
  const cvs = useRef<HTMLCanvasElement>(null);
  const minimapRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    console.log("App mounted");

    const engine = new Engine(cvs.current!);

    document.addEventListener("dragover", (e) => {
      e.preventDefault();
    });

    document.addEventListener("dragend", (e) => {
      e.preventDefault();
    });

    document.addEventListener("drop", (e) => {
      e.preventDefault();

      const file = e.dataTransfer?.files[0];
      const name = file?.name || "";
      const ext = extname(name);

      if (ext !== ".w3m" && ext !== ".w3x") {
        return;
      }
      const reader = new FileReader();

      reader.addEventListener("loadend", (e) => {
        engine.loadMap(e.target?.result as ArrayBuffer);
        engine.setUpCamera();
        
        // 添加键盘事件监听器以控制碰撞盒可视化
        document.addEventListener('keydown', (event) => {
          if (event.code === 'KeyC') {
            engine.toggleCollisionBoxVisualization();
            console.log('碰撞盒可视化:', engine.showCollisionBoxes ? '开启' : '关闭');
          }
        });
        
        // 添加鼠标点击事件监听器以选择单位
        cvs.current.addEventListener('click', (event) => {
          const rect = cvs.current!.getBoundingClientRect();
          const x = event.clientX - rect.left;
          const y = event.clientY - rect.top;
          
          engine.selectAtScreenPoint(x, y);
          
          // 输出选中信息
          const selectedUnits = engine.getSelectedUnits();
          const selectedDoodads = engine.getSelectedDoodads();
          
          if (selectedUnits.length > 0 || selectedDoodads.length > 0) {
            console.log(`选中了 ${selectedUnits.length} 个单位, ${selectedDoodads.length} 个装饰物`);
          } else {
            console.log('没有选中任何对象');
          }
        });
      });

      reader.readAsArrayBuffer(file || new Blob());
    });

    const animate = () => {
      requestAnimationFrame(animate);
      engine.updateAndRender();
    };
    animate();
  }, []);

  return (
    <>
      <canvas
        id="game-canvas"
        ref={cvs}
        style={{ width: "100%", height: "100%" }}
      ></canvas>
      <canvas
        id="mini-map"
        ref={minimapRef}
        style={{
          width: 150,
          height: 150,
          position: "fixed",
          left: 10,
          top: 10,
        }}
      ></canvas>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
