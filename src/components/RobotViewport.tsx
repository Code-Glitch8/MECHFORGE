import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildHangarEnvironment, type HangarHandles } from '../game/hangarScene';
import { animateRobotRig, buildComponentMesh, buildRobotRig, disposeObject, type RobotRig } from '../game/meshFactory';
import { buildRealisticEnvironment } from '../game/textures';
import type { RobotDesign } from '../game/types';

interface RobotViewportProps {
  design?: RobotDesign;
  previewComponentId?: string | null;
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
  autoRotate = true,
  showHangar = true,
  interactive = true,
  cameraPreset = 'builder',
  equipPulseKey = 0,
  graphicsQuality = 'high'
}: RobotViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<RobotRig | null>(null);
  const previewMeshRef = useRef<THREE.Object3D | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const hangarRef = useRef<HangarHandles | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const equipAnimRef = useRef<number>(0);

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
    renderer.toneMappingExposure = 1.24;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#101722');
    scene.fog = new THREE.FogExp2('#101722', showHangar ? 0.02 : 0.014);
    const envMap = buildRealisticEnvironment(renderer, {
      topColor: '#122033',
      horizonColor: '#4c6d91',
      groundColor: '#1c1815',
      keyColor: '#fff3de',
      rimColor: '#56c2ff'
    });
    scene.environment = envMap.texture;
    scene.environmentIntensity = 1.05;
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, (el.clientWidth || 800) / Math.max(1, el.clientHeight || 600), 0.1, 140);
    if (cameraPreset === 'menu') {
      camera.position.set(5.2, 3.4, 8.0);
    } else if (cameraPreset === 'inspect') {
      camera.position.set(3.4, 2.2, 4.2);
    } else {
      camera.position.set(4.6, 2.9, 6.2);
    }
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.enabled = interactive;
    controls.minDistance = 2.6;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 1.65, 0);
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.85;
    controlsRef.current = controls;

    // Industrial Hangar 3-Point Studio Lighting + Cool Fill
    const hemi = new THREE.HemisphereLight('#c8ddf2', '#3a3026', 1.15);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff4e0', 2.8);
    key.position.set(7, 11, 8);
    key.castShadow = graphicsQuality !== 'low';
    key.shadow.mapSize.width = graphicsQuality === 'high' ? 2048 : 1024;
    key.shadow.mapSize.height = graphicsQuality === 'high' ? 2048 : 1024;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 36;
    const sc = 8;
    key.shadow.camera.left = -sc;
    key.shadow.camera.right = sc;
    key.shadow.camera.top = sc;
    key.shadow.camera.bottom = -sc;
    scene.add(key);

    const rim = new THREE.DirectionalLight('#64c8fa', 1.9);
    rim.position.set(-7, 5, -7);
    scene.add(rim);

    const warmUnder = new THREE.PointLight('#f0a832', 2.4, 14);
    warmUnder.position.set(1.2, 1.5, 4.2);
    scene.add(warmUnder);

    if (showHangar) {
      const hangar = buildHangarEnvironment();
      scene.add(hangar.group);
      hangarRef.current = hangar;
    } else {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 3.5, 0.25, 48),
        new THREE.MeshPhysicalMaterial({ color: '#222d3c', metalness: 0.88, roughness: 0.26, clearcoat: 0.35, envMapIntensity: 1.75 })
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
        hangarRef.current.particles.rotation.y = t * 0.02;
        hangarRef.current.crane.position.x = Math.sin(t * 0.16) * 2.5;
        hangarRef.current.beacons.forEach((b, i) => {
          const mat = b.material as THREE.MeshBasicMaterial;
          mat.color.setHex(Math.sin(t * 3 + i * 1.4) > 0.2 ? 0xffa838 : 0x5c3610);
        });
      }

      if (rigRef.current) {
        animateRobotRig(rigRef.current, t, 0, false, 0.12);
        if (equipAnimRef.current > 0.005) {
          equipAnimRef.current *= 0.86;
          const scPulse = 1 + Math.sin(equipAnimRef.current * Math.PI) * 0.06;
          rigRef.current.root.scale.setScalar(scPulse);
        } else {
          rigRef.current.root.scale.setScalar(1);
        }
        if (hangarRef.current && cameraPreset === 'menu') {
          rigRef.current.root.rotation.y = t * 0.14;
        }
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
      if (previewMeshRef.current) {
        disposeObject(previewMeshRef.current);
        previewMeshRef.current = null;
      }
      renderer.dispose();
      sceneRef.current = null;
      hangarRef.current = null;
    };
  }, [showHangar, interactive, autoRotate, cameraPreset, graphicsQuality]);

  // Swap robot rig whenever design changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (rigRef.current) {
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
      rig.root.position.y = showHangar ? 0.36 : 0;
      scene.add(rig.root);
      rigRef.current = rig;
      if (controlsRef.current) controlsRef.current.target.set(0, rig.baseGroundOffset + 0.15, 0);
    }
  }, [design, previewComponentId, showHangar]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden', background: '#0c1118' }}
    />
  );
}
