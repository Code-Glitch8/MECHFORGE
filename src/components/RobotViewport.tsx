import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { getComponent } from '../game/catalog';
import { buildHangarEnvironment, type HangarHandles } from '../game/hangarScene';
import {
  animateRobotRig,
  buildComponentMesh,
  buildGhostComponentMesh,
  buildRobotRig,
  disposeObject,
  preloadRobotParts,
  subscribeRobotPartsReady,
  type RobotRig
} from '../game/meshFactory';
import { applySkinToComponentObject } from '../game/skinRenderer';
import { getSkin } from '../game/skins';
import { buildRealisticEnvironment } from '../game/textures';
import type { RobotDesign } from '../game/types';

interface RobotViewportProps {
  design?: RobotDesign;
  previewComponentId?: string | null;
  previewSkinId?: string | null;
  ghostComponentId?: string | null;
  ghostMountId?: string | null;
  ghostCompatible?: boolean;
  ghostReplacing?: boolean;
  autoRotate?: boolean;
  showHangar?: boolean;
  interactive?: boolean;
  cameraPreset?: 'menu' | 'builder' | 'inspect';
  equipPulseKey?: number;
  graphicsQuality?: 'high' | 'medium' | 'low';
}

export function RobotViewport({
  design,
  previewComponentId,
  previewSkinId,
  ghostComponentId,
  ghostMountId,
  ghostCompatible = true,
  ghostReplacing = false,
  autoRotate = true,
  showHangar = true,
  interactive = true,
  cameraPreset = 'builder',
  equipPulseKey = 0,
  graphicsQuality = 'high'
}: RobotViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<RobotRig | null>(null);
  const ghostMeshRef = useRef<THREE.Object3D | null>(null);
  const hiddenReplacedObjRef = useRef<THREE.Object3D | null>(null);
  const previewMeshRef = useRef<THREE.Object3D | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const hangarRef = useRef<HangarHandles | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const equipAnimRef = useRef<number>(0);
  const [partsTick, setPartsTick] = useState(0);

  // Trigger rig rebuild automatically once Blender mechforge_parts.glb finishes loading!
  useEffect(() => {
    preloadRobotParts().catch(() => {});
    return subscribeRobotPartsReady(() => setPartsTick((n) => n + 1));
  }, []);

  useEffect(() => {
    equipAnimRef.current = 1.0;
  }, [equipPulseKey]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: graphicsQuality !== 'low',
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(graphicsQuality === 'high' ? Math.min(window.devicePixelRatio, 2) : 1);
    renderer.setSize(el.clientWidth || 800, el.clientHeight || 600);
    renderer.shadowMap.enabled = graphicsQuality !== 'low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#273549');
    scene.fog = new THREE.FogExp2('#2e4057', showHangar ? 0.011 : 0.01);
    const envMap = buildRealisticEnvironment(renderer, {
      topColor: '#4c75a6',
      horizonColor: '#b8d4ed',
      groundColor: '#4e5d70',
      keyColor: '#fff8ec',
      rimColor: '#76d4ff',
      warmth: 1.05
    });
    scene.environment = envMap.texture;
    scene.environmentIntensity = 0.85;
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, (el.clientWidth || 800) / Math.max(1, el.clientHeight || 600), 0.1, 160);
    if (cameraPreset === 'menu') {
      camera.position.set(7.2, 4.4, 11.4);
    } else if (cameraPreset === 'inspect') {
      camera.position.set(5.6, 3.5, 8.2);
    } else {
      camera.position.set(7.4, 4.2, 10.8);
    }
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.enabled = interactive;
    controls.minDistance = 3.4;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 2.75, 0);
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.85;
    controlsRef.current = controls;

    // Bright Balanced Aerospace Hangar 3-Point + Bounce Lighting
    const hemi = new THREE.HemisphereLight('#dceeff', '#685f56', 1.48);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff6e5', 2.45);
    key.position.set(7.5, 12, 8.5);
    key.castShadow = graphicsQuality !== 'low';
    key.shadow.mapSize.width = graphicsQuality === 'high' ? 2048 : 1024;
    key.shadow.mapSize.height = graphicsQuality === 'high' ? 2048 : 1024;
    key.shadow.bias = -0.0004;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 36;
    const sc = 8;
    key.shadow.camera.left = -sc;
    key.shadow.camera.right = sc;
    key.shadow.camera.top = sc;
    key.shadow.camera.bottom = -sc;
    scene.add(key);

    const rim = new THREE.DirectionalLight('#7ad6ff', 1.42);
    rim.position.set(-7.5, 5.5, -7);
    scene.add(rim);

    const warmFill = new THREE.PointLight('#ffbd69', 1.9, 18);
    warmFill.position.set(2.4, 2.2, 5.2);
    scene.add(warmFill);

    const bounceFill = new THREE.DirectionalLight('#b4d0ed', 0.72);
    bounceFill.position.set(0, -4, 6);
    scene.add(bounceFill);

    if (showHangar) {
      const hangar = buildHangarEnvironment();
      scene.add(hangar.group);
      hangarRef.current = hangar;
    } else {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 3.5, 0.25, 48),
        new THREE.MeshPhysicalMaterial({ color: '#4c5f76', metalness: 0.42, roughness: 0.44, clearcoat: 0.18, envMapIntensity: 0.9 })
      );
      pad.position.y = -0.12;
      pad.receiveShadow = true;
      scene.add(pad);
    }

    const onResize = () => {
      if (!el) return;
      const w = Math.max(10, el.clientWidth);
      const h = Math.max(10, el.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (hangarRef.current) {
        hangarRef.current.turntable.rotation.y = showHangar && cameraPreset === 'menu' ? t * 0.14 : 0;
        hangarRef.current.particles.rotation.y = t * 0.018;
        hangarRef.current.crane.position.x = Math.sin(t * 0.16) * 2.5;
        hangarRef.current.beacons.forEach((b, i) => {
          const mat = b.material as THREE.MeshBasicMaterial;
          mat.color.setHex(Math.sin(t * 3 + i * 1.4) > 0.2 ? 0xffb838 : 0x805018);
        });
      }

      if (rigRef.current) {
        // Keep shieldAlpha = 0 at idle in hangar so robot silhouette stays sharp & uncluttered!
        animateRobotRig(rigRef.current, t, 0, false, 0);
        if (equipAnimRef.current > 0.005) {
          equipAnimRef.current *= 0.86;
          const scPulse = 1 + Math.sin(equipAnimRef.current * Math.PI) * 0.055;
          rigRef.current.root.scale.setScalar(scPulse);
        } else {
          rigRef.current.root.scale.setScalar(1);
        }
        if (hangarRef.current && cameraPreset === 'menu') {
          rigRef.current.root.rotation.y = t * 0.14;
        }
      }

      if (ghostMeshRef.current) {
        const gm = ghostMeshRef.current.userData.ghostMat as THREE.MeshBasicMaterial | undefined;
        const em = ghostMeshRef.current.userData.edgeMat as THREE.LineBasicMaterial | undefined;
        const pulse = 0.34 + Math.sin(t * 4.2) * 0.12;
        if (gm) gm.opacity = pulse;
        if (em) em.opacity = Math.min(0.96, pulse + 0.52);
      }

      if (previewMeshRef.current) {
        previewMeshRef.current.rotation.y = t * 0.8;
        previewMeshRef.current.position.y = 1.9 + Math.sin(t * 2.2) * 0.08;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      envMap.dispose();
      if (rigRef.current) {
        disposeObject(rigRef.current.root);
        rigRef.current = null;
      }
      if (hiddenReplacedObjRef.current) {
        hiddenReplacedObjRef.current.visible = true;
        hiddenReplacedObjRef.current = null;
      }
      if (ghostMeshRef.current) {
        ghostMeshRef.current.parent?.remove(ghostMeshRef.current);
        disposeObject(ghostMeshRef.current);
        ghostMeshRef.current = null;
      }
      if (previewMeshRef.current) {
        disposeObject(previewMeshRef.current);
        previewMeshRef.current = null;
      }
      renderer.dispose();
      sceneRef.current = null;
      hangarRef.current = null;
    };
  }, [showHangar, interactive, autoRotate, cameraPreset, graphicsQuality]);

  // Swap robot rig whenever design OR Blender GLB parts finish loading
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (rigRef.current) {
      if (hiddenReplacedObjRef.current) {
        hiddenReplacedObjRef.current.visible = true;
        hiddenReplacedObjRef.current = null;
      }
      scene.remove(rigRef.current.root);
      disposeObject(rigRef.current.root);
      rigRef.current = null;
    }
    if (previewMeshRef.current) {
      scene.remove(previewMeshRef.current);
      disposeObject(previewMeshRef.current);
      previewMeshRef.current = null;
    }

    if (previewComponentId) {
      const m = buildComponentMesh(previewComponentId);
      const sk = previewSkinId ? getSkin(previewSkinId) : undefined;
      if (sk && sk.componentId === previewComponentId) {
        applySkinToComponentObject(m, sk);
      }
      const box = new THREE.Box3().setFromObject(m);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      m.position.sub(center);
      const maxDim = Math.max(size.x, size.y, size.z, 0.5);
      const wrapper = new THREE.Group();
      m.scale.setScalar(2.4 / maxDim);
      wrapper.add(m);
      wrapper.position.set(0, 1.9, 0);
      scene.add(wrapper);
      previewMeshRef.current = wrapper;
      if (controlsRef.current) controlsRef.current.target.set(0, 1.9, 0);
      return;
    }

    if (design) {
      const rig = buildRobotRig(design);
      rig.root.position.y = showHangar ? 0.40 : 0;
      scene.add(rig.root);
      rigRef.current = rig;
      if (controlsRef.current) controlsRef.current.target.set(0, rig.baseGroundOffset + (showHangar ? 0.35 : 0.05), 0);
    }
  }, [design, previewComponentId, previewSkinId, showHangar, partsTick]);

  // Mount / update transparent Ghost Component Preview and HIDE the replaced equipped part!
  useEffect(() => {
    const rig = rigRef.current;
    // Always restore any previously hidden part before applying a new preview or clearing
    if (hiddenReplacedObjRef.current) {
      hiddenReplacedObjRef.current.visible = true;
      hiddenReplacedObjRef.current = null;
    }
    if (ghostMeshRef.current) {
      ghostMeshRef.current.parent?.remove(ghostMeshRef.current);
      disposeObject(ghostMeshRef.current);
      ghostMeshRef.current = null;
    }
    if (!rig || !design || previewComponentId || !ghostComponentId) return;

    const gDef = getComponent(ghostComponentId);
    const chassisDef = getComponent(design.chassisId);
    const ghostColor = !ghostCompatible ? '#ff5252' : ghostReplacing ? '#38e8ff' : '#38e8ff';
    const ghost = buildGhostComponentMesh(ghostComponentId, ghostColor, 0.42);

    // Choose the exact compatible mount location on the current chassis
    let targetMountId = ghostMountId;
    if (!targetMountId) {
      if (gDef.category === 'chassis') targetMountId = 'core';
      else if (gDef.category === 'movement') targetMountId = 'movement';
      else if (gDef.category === 'weapon') targetMountId = 'primary';
      else if (gDef.category === 'defence') targetMountId = 'defence';
      else if (gDef.category === 'sensor') targetMountId = 'sensor';
      else if (gDef.category === 'utility') targetMountId = 'utility';
      else if (gDef.category === 'special') targetMountId = 'special';
      else targetMountId = 'enhancement';
    }

    if (!ghostCompatible) {
      // Float clearly beside the humanoid mech rather than mis-attaching an incompatible part
      ghost.position.set(2.9, 0.8, 0.6);
      rig.bodyGroup.add(ghost);
    } else if (targetMountId === 'core' || gDef.category === 'chassis') {
      const oldCore = rig.mountGroups.get('core');
      if (oldCore) {
        oldCore.visible = false;
        hiddenReplacedObjRef.current = oldCore;
      }
      ghost.position.set(0, 0, 0);
      ghost.scale.setScalar(1.0);
      rig.torsoGroup.add(ghost);
    } else if (targetMountId === 'movement' || gDef.category === 'movement') {
      const oldMov = rig.mountGroups.get('movement');
      if (oldMov) {
        oldMov.visible = false;
        hiddenReplacedObjRef.current = oldMov;
      }
      ghost.position.set(0, 0, 0);
      ghost.scale.setScalar(1.0);
      rig.bodyGroup.add(ghost);
    } else {
      const oldSlot = rig.mountGroups.get(targetMountId);
      if (oldSlot) {
        oldSlot.visible = false;
        hiddenReplacedObjRef.current = oldSlot;
      }
      const mp = chassisDef.mountPoints?.find((m) => m.id === targetMountId);
      const pos = mp?.position ?? [0, 1.1, 0];
      ghost.position.set(pos[0], pos[1] - 0.52, pos[2]);
      if (mp?.rotation) ghost.rotation.set(mp.rotation[0], mp.rotation[1], mp.rotation[2]);
      if (targetMountId === 'secondary') ghost.scale.set(-1.0, 1.0, 1.0);
      else if (gDef.category === 'enhancement') ghost.scale.setScalar(0.88);
      else ghost.scale.setScalar(1.0);
      rig.torsoGroup.add(ghost);
    }

    ghostMeshRef.current = ghost;
    return () => {
      if (hiddenReplacedObjRef.current) {
        hiddenReplacedObjRef.current.visible = true;
        hiddenReplacedObjRef.current = null;
      }
    };
  }, [design, previewComponentId, ghostComponentId, ghostMountId, ghostCompatible, ghostReplacing, partsTick]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden', background: '#1e2b3c' }}
    />
  );
}
