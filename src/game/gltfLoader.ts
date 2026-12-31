import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const gltfCache = new Map<string, Promise<GLTF | null>>();

export function assetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL || '/MECHFORGE/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanRel = relativePath.replace(/^\/+/, '');
  return `${cleanBase}${cleanRel}`;
}

/**
 * Loads a GLB once and caches the parsed promise across the whole session.
 * Gracefully resolves to null if missing or failing so the game never shows a blank screen.
 */
export function loadGLB(relativePath: string): Promise<GLTF | null> {
  const url = assetUrl(relativePath);
  const hit = gltfCache.get(url);
  if (hit) return hit;

  const p = new Promise<GLTF | null>((resolve) => {
    loader.load(
      url,
      (gltf) => {
        // Ensure sane shadow flags & balanced env map intensity on all imported materials
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.frustumCulled = true;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                if (m.envMapIntensity < 1.0) m.envMapIntensity = 1.1;
                if (m.map) m.map.anisotropy = 8;
              }
            }
          }
        });
        resolve(gltf);
      },
      undefined,
      () => {
        resolve(null);
      }
    );
  });

  gltfCache.set(url, p);
  return p;
}

/**
 * Clones a GLTF scene subtree cleanly with fresh material instances where color tinting is needed.
 */
export function cloneModelDeep(src: THREE.Object3D, cloneMaterials = false): THREE.Object3D {
  const cloned = src.clone(true);
  if (cloneMaterials) {
    cloned.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (Array.isArray(obj.material)) obj.material = obj.material.map((m) => m.clone());
        else if (obj.material) obj.material = obj.material.clone();
      }
    });
  }
  return cloned;
}
