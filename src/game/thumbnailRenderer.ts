import * as THREE from 'three';
import { getComponent } from './catalog';
import { buildComponentMesh, createSharedThumbContext, disposeObject, subscribeRobotPartsReady, type BuildCtx } from './meshFactory';
import { applySkinToComponentObject } from './skinRenderer';
import { getSkin } from './skins';
import { buildRealisticEnvironment } from './textures';

const thumbCache = new Map<string, string>();
const thumbListeners = new Set<() => void>();
let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedScene: THREE.Scene | null = null;
let sharedCamera: THREE.PerspectiveCamera | null = null;
let sharedPivot: THREE.Group | null = null;
let sharedCtx: BuildCtx | null = null;

export function clearThumbnailCache() {
  thumbCache.clear();
  thumbListeners.forEach((cb) => cb());
}

export function subscribeThumbnailsRefresh(cb: () => void): () => void {
  thumbListeners.add(cb);
  return () => { thumbListeners.delete(cb); };
}

subscribeRobotPartsReady(() => {
  clearThumbnailCache();
});

function ensureStudio() {
  if (sharedRenderer) return;
  const w = 224;
  const h = 168;
  sharedRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  sharedRenderer.setSize(w, h);
  sharedRenderer.setPixelRatio(1);
  sharedRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  sharedRenderer.toneMappingExposure = 1.22;

  sharedScene = new THREE.Scene();
  const envMap = buildRealisticEnvironment(sharedRenderer, {
    topColor: '#5680ad',
    horizonColor: '#c4dbf0',
    groundColor: '#586475',
    keyColor: '#fff9eb',
    rimColor: '#76d4ff',
    warmth: 1.0
  });
  sharedScene.environment = envMap.texture;
  sharedScene.environmentIntensity = 0.85;

  sharedCamera = new THREE.PerspectiveCamera(34, w / h, 0.1, 40);
  sharedCamera.position.set(2.65, 1.55, 3.1);
  sharedCamera.lookAt(0, 0, 0);

  const hemi = new THREE.HemisphereLight('#e6f3ff', '#6c6257', 1.48);
  sharedScene.add(hemi);
  const key = new THREE.DirectionalLight('#fff8ec', 2.45);
  key.position.set(4.5, 6.5, 4.5);
  sharedScene.add(key);
  const rim = new THREE.DirectionalLight('#7cd6ff', 1.48);
  rim.position.set(-4.5, 2.5, -4.0);
  sharedScene.add(rim);
  const fill = new THREE.DirectionalLight('#ffd8a8', 0.88);
  fill.position.set(3.0, 1.2, -3.5);
  sharedScene.add(fill);

  sharedPivot = new THREE.Group();
  sharedScene.add(sharedPivot);
  sharedCtx = createSharedThumbContext('#f5a623');
}

export function renderComponentThumbnail(componentId: string): string {
  if (thumbCache.has(componentId)) return thumbCache.get(componentId)!;
  if (typeof document === 'undefined') return '';
  try {
    ensureStudio();
    if (!sharedRenderer || !sharedScene || !sharedCamera || !sharedPivot || !sharedCtx) return '';
    while (sharedPivot.children.length > 0) {
      const child = sharedPivot.children.pop()!;
      disposeObject(child);
    }

    const def = getComponent(componentId);
    // Reuse shared PBR materials to eliminate 1,200 shader allocations across the 120-part catalog!
    sharedCtx.accent.color.set(def.colorAccent);
    sharedCtx.glass.color.set(def.colorAccent);
    sharedCtx.glass.emissive.set(def.colorAccent);
    sharedCtx.glow.color.set(def.colorAccent);
    sharedCtx.glow.emissive.set(def.colorAccent);

    const mesh = buildComponentMesh(componentId, sharedCtx, def.colorAccent);
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(0, 0, 0);
    mesh.scale.set(1, 1, 1);
    mesh.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(mesh);
    if (!box.isEmpty()) {
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      mesh.position.sub(center);
      const maxDim = Math.max(size.x, size.y, size.z, 0.35);
      const holder = new THREE.Group();
      holder.add(mesh);
      holder.scale.setScalar(1.42 / maxDim);
      holder.rotation.y = -0.52;
      sharedPivot.add(holder);
    } else {
      sharedPivot.add(mesh);
    }

    sharedRenderer.clear();
    sharedRenderer.render(sharedScene, sharedCamera);
    const url = sharedRenderer.domElement.toDataURL('image/png');
    if (url && url.length > 1200) {
      thumbCache.set(componentId, url);
    }
    return url;
  } catch {
    return '';
  }
}

export function getCachedThumbnail(componentId: string): string | undefined {
  return thumbCache.get(componentId);
}

const skinThumbCache = new Map<string, string>();

export function getCachedSkinThumbnail(skinId: string): string | undefined {
  return skinThumbCache.get(skinId);
}

export function renderSkinThumbnail(skinId: string): string {
  if (skinThumbCache.has(skinId)) return skinThumbCache.get(skinId)!;
  if (typeof document === 'undefined') return '';
  try {
    const skin = getSkin(skinId);
    if (!skin) return '';
    ensureStudio();
    if (!sharedRenderer || !sharedScene || !sharedCamera || !sharedPivot || !sharedCtx) return '';
    while (sharedPivot.children.length > 0) {
      const child = sharedPivot.children.pop()!;
      disposeObject(child);
    }

    const def = getComponent(skin.componentId);
    sharedCtx.accent.color.set(skin.accentColor || def.colorAccent);
    sharedCtx.glass.color.set(skin.emissiveColor || skin.accentColor);
    sharedCtx.glass.emissive.set(skin.emissiveColor || skin.accentColor);
    sharedCtx.glow.color.set(skin.emissiveColor || skin.accentColor);
    sharedCtx.glow.emissive.set(skin.emissiveColor || skin.accentColor);

    const mesh = buildComponentMesh(skin.componentId, sharedCtx, skin.accentColor);
    applySkinToComponentObject(mesh, skin, sharedCtx);
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(0, 0, 0);
    mesh.scale.set(1, 1, 1);
    mesh.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(mesh);
    if (!box.isEmpty()) {
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      mesh.position.sub(center);
      const maxDim = Math.max(size.x, size.y, size.z, 0.35);
      const holder = new THREE.Group();
      holder.add(mesh);
      holder.scale.setScalar(1.48 / maxDim);
      holder.rotation.y = -0.56;
      sharedPivot.add(holder);
    } else {
      sharedPivot.add(mesh);
    }

    sharedRenderer.clear();
    sharedRenderer.render(sharedScene, sharedCamera);
    const url = sharedRenderer.domElement.toDataURL('image/png');
    if (url && url.length > 1200) {
      skinThumbCache.set(skinId, url);
    }
    return url;
  } catch {
    return '';
  }
}

export function clearAllThumbCaches() {
  thumbCache.clear();
  skinThumbCache.clear();
  thumbListeners.forEach((cb) => cb());
}
