import { useEffect, useRef, useState } from "react";
import War3MapViewer from './core/viewer/handlers/w3x/viewer';
import urlWithParams from './core/common/urlwithparams';
import { extname } from './core/common/path';
import type { PathSolver } from './core/viewer/handlerresource';
import { setupCamera } from "./lib/camera";
import { createRoot } from "react-dom/client";
import React from "react";

function localOrHive(src: string, params: {[k:string]: string}) {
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

export default function App() {
  const cvs = useRef<HTMLCanvasElement>(null);
  const map = useRef<HTMLCanvasElement>(null);
  const [viewer, setViewer] = useState<War3MapViewer | null>(null);
  useEffect(() => {
    console.log('App mounted');

    const viewer = new War3MapViewer(cvs.current!, localOrHive as PathSolver, true);
    // const mapViewer = new War3MapViewer(map.current!, localOrHive as PathSolver, true);
    viewer.on('idle', () => {
      if (!viewer.map?.worldScene) return;
      setupCamera(viewer.map.worldScene, { distance: 3000 });
    });
    setViewer(viewer);

    (function step() {
      requestAnimationFrame(step);

      viewer.updateAndRender();
    }());
  }, [])

document.addEventListener('dragover', e => {
  e.preventDefault();
});

document.addEventListener('dragend', e => {
  e.preventDefault();
});

document.addEventListener('drop', e => {
  e.preventDefault();

  if (viewer?.loadedBaseFiles && e.dataTransfer) {
    const file = e.dataTransfer.files[0];
    const name = file.name;
    const ext = extname(name);

    if (ext === '.w3m' || ext === '.w3x') {
      const reader = new FileReader();

      reader.addEventListener('loadend', e => {
        viewer.loadMap(e.target?.result as ArrayBuffer);
      });

      reader.readAsArrayBuffer(file);
    }
  }
});
  return (<>
    <canvas id="game-canvas" ref={cvs} style={{width: '100%', height: '100%'}}></canvas>
    <canvas id="mini-map" ref={map} style={{width: 150,height:150,position:'fixed',left: 10,top:10}}></canvas>
  </>);
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
