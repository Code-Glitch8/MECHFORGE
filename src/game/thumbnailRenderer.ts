import * as THREE from 'three';
import { getComponent } from './catalog';
import { buildComponentMesh, disposeObject } from './meshFactory';
import { buildRealisticEnvironment } from './textures';

const thumbCache = new Map<string, string>();
let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedScene: THREE.Scene | null = null;
let sharedCamera: THREE.PerspectiveCamera | null = null;
let sharedPivot: THREE.Group | null = null;

function ensureStudio() {
  if (sharedRenderer) return;
  const w = 192;
  const h = 144;
  sharedRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  sharedRenderer.setSize(w, h);
  sharedRenderer.setPixelRatio(1);
  sharedRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  sharedRenderer.toneMappingExposure = 1.25;

  sharedScene = new THREE.Scene();
  const envMap = buildRealisticEnvironment(sharedRenderer, {
    topColor: '#162840',
    horizonColor: '#5c7ea0',
    groundColor: '#1a1816',
    keyColor: '#fff4e0',
    rimColor: '#58c8ff'
  });
  sharedScene.environment = envMap.texture;
  sharedScene.environmentIntensity = 1.1;

  sharedCamera = new THREE.PerspectiveCamera(36, w / h, 0.1, 40);
  sharedCamera.position.set(2.4, 1.55, 2.8);
  sharedCamera.lookAt(0, 0.08, 0);

  const amb = new THREE.AmbientLight('#a0b4cc', 1.0);
  sharedScene.add(amb);
  const key = new THREE.DirectionalLight('#fff2dc', 2.6);
  key.position.set(4, 6, 4);
  sharedScene.add(key);
  const rim = new THREE.DirectionalLight('#55b8f0', 1.8);
  rim.position.set(-4, 2, -4);
  sharedScene.add(rim);

  sharedPivot = new THREE.Group();
  sharedScene.add(sharedPivot);
}

export function renderComponentThumbnail(componentId: string): string {
  if (thumbCache.has(componentId)) return thumbCache.get(componentId)!;
  if (typeof document === 'undefined') return '';
  try {
    ensureStudio();
    if (!sharedRenderer || !sharedScene || !sharedCamera || !sharedPivot) return '';
    while (sharedPivot.children.length > 0) {
      const child = sharedPivot.children.pop()!;
      disposeObject(child);
    }
    const def = getComponent(componentId);
    const mesh = buildComponentMesh(componentId, undefined, def.colorAccent);
    // Center & auto-fit bounding box
    const box = new THREE.Box3().setFromObject(mesh);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    mesh.position.sub(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.5);
    const scale = 1.62 / maxDim;
    mesh.scale.setScalar(scale);
    mesh.rotation.y = -0.45;
    sharedPivot.add(mesh);

    sharedRenderer.render(sharedScene, sharedCamera);
    const url = sharedRenderer.domElement.toDataURL('image/png');
    thumbCache.set(componentId, url);
    return url;
  } catch {
    return '';
  }
}

export function getCachedThumbnail(componentId: string): string | undefined {
  return thumbCache.get(componentId);
}
