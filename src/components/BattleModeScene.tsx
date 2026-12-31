import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { getArena } from '../game/arenas';
import { animateRobotRig, buildRobotRig, disposeObject, preloadRobotParts, subscribeRobotPartsReady, type RobotRig } from '../game/meshFactory';
import type { ArenaId, RobotDesign } from '../game/types';

export type CarouselModeId = 'quick_1v1' | 'ranked_1v1' | 'ffa_4p' | 'private' | 'practice';

interface BattleModeSceneProps {
  mode: CarouselModeId;
  privateMode: 'private_1v1' | 'private_ffa';
  arenaId: ArenaId;
  activeRobot: RobotDesign;
}

function makeRivalDesign(base: RobotDesign, variant: number): RobotDesign {
  const palettes = [
    { primary: '#a6362e', secondary: '#e2d8d0', accent: '#ff7838' },
    { primary: '#2d6e66', secondary: '#d8e8e4', accent: '#3ef0c8' },
    { primary: '#4e3c78', secondary: '#dcd8ea', accent: '#c084fc' }
  ];
  const p = palettes[variant % palettes.length];
  return {
    ...base,
    id: `preview_rival_${variant}`,
    name: `OPPONENT-${variant + 1}`,
    primaryColor: p.primary,
    secondaryColor: p.secondary,
    accentColor: p.accent,
    partSkinIds: {} // keep rival visually distinct from player's active skins
  };
}

/**
 * Single reused WebGLRenderer rendering the player's REAL equipped activeRobot
 * in 5 distinct cinematic mode compositions (lighting, camera, particles, count & poses).
 */
export function BattleModeScene({ mode, privateMode, arenaId, activeRobot }: BattleModeSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ mode, privateMode, arenaId, activeRobot });
  stateRef.current = { mode, privateMode, arenaId, activeRobot };

  const rebuildFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.setSize(container.clientWidth || 1000, container.clientHeight || 560);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c121e');
    const fog = new THREE.FogExp2('#0c121e', 0.022);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(44, (container.clientWidth || 1000) / Math.max(1, container.clientHeight || 560), 0.1, 180);
    camera.position.set(0, 5.2, 16);

    // Rich three-point lighting dynamically recolored per mode
    const hemi = new THREE.HemisphereLight('#a8c8f0', '#232836', 0.9);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#fff2dc', 2.4);
    keyLight.position.set(12, 18, 12);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 55;
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    scene.add(keyLight);

    const rimL = new THREE.PointLight('#38bdf8', 35, 36);
    rimL.position.set(-10, 6, -6);
    scene.add(rimL);
    const rimR = new THREE.PointLight('#ff962e', 35, 36);
    rimR.position.set(10, 6, -6);
    scene.add(rimR);

    // Arena presentation stage floor + subtle rings + distant industrial silhouettes
    const floorMat = new THREE.MeshStandardMaterial({ color: '#1b2434', metalness: 0.42, roughness: 0.46 });
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(24, 26, 0.8, 48), floorMat);
    floor.position.y = -0.4;
    floor.receiveShadow = true;
    scene.add(floor);

    const ringMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.55 });
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(9.8, 0.08, 8, 64), ringMat);
    ringOuter.rotation.x = Math.PI / 2;
    ringOuter.position.y = 0.03;
    scene.add(ringOuter);

    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.05, 8, 64), new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.45 }));
    ringInner.rotation.x = Math.PI / 2;
    ringInner.position.y = 0.03;
    scene.add(ringInner);

    // Distant framing pillars for depth
    const pillars = new THREE.Group();
    const pMat = new THREE.MeshStandardMaterial({ color: '#161f2e', metalness: 0.5, roughness: 0.65 });
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const h = 10 + (i % 3) * 5;
      const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), pMat);
      p.position.set(Math.cos(ang) * 21, h * 0.5 - 0.5, Math.sin(ang) * 21);
      pillars.add(p);
    }
    scene.add(pillars);

    // Subtle rising ambient particles
    const pCount = 72;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 32;
      pPos[i * 3 + 1] = Math.random() * 12;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMatPts = new THREE.PointsMaterial({ color: '#fbbf24', size: 0.22, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, depthWrite: false });
    const particles = new THREE.Points(pGeo, pMatPts);
    scene.add(particles);

    const rigGroup = new THREE.Group();
    scene.add(rigGroup);
    let activeRigs: { rig: RobotRig; pose: 'idle' | 'combat_ready' | 'aggressive' | 'lobby' | 'relaxed' }[] = [];

    const clearRigs = () => {
      for (const item of activeRigs) {
        rigGroup.remove(item.rig.root);
        disposeObject(item.rig.root);
      }
      activeRigs = [];
    };

    const rebuildFormation = () => {
      clearRigs();
      const { mode: m, privateMode: pm, arenaId: aid, activeRobot: bot } = stateRef.current;
      const arena = getArena(aid);

      // Update environment color & lighting mood per mode
      if (m === 'ranked_1v1') {
        scene.background = new THREE.Color('#070a12');
        fog.color.set('#070a12');
        fog.density = 0.028;
        keyLight.color.set('#ffd28c');
        keyLight.intensity = 2.6;
        hemi.intensity = 0.58;
        rimL.color.set('#38bdf8');
        rimL.intensity = 58;
        rimR.color.set('#ff6b2b');
        rimR.intensity = 62;
        ringMat.color.set('#fbbf24');
        pMatPts.color.set('#fbbf24');
        pMatPts.opacity = 0.85;
        floorMat.color.set('#141822');
      } else if (m === 'ffa_4p') {
        scene.background = new THREE.Color('#131320');
        fog.color.set('#131320');
        fog.density = 0.019;
        keyLight.color.set('#ffe4c4');
        keyLight.intensity = 2.5;
        hemi.intensity = 0.95;
        rimL.color.set('#f97316');
        rimL.intensity = 46;
        rimR.color.set('#a855f7');
        rimR.intensity = 46;
        ringMat.color.set('#f97316');
        pMatPts.color.set('#fb923c');
        pMatPts.opacity = 0.7;
        floorMat.color.set('#1c202c');
      } else if (m === 'practice') {
        scene.background = new THREE.Color('#0f1a28');
        fog.color.set('#0f1a28');
        fog.density = 0.02;
        keyLight.color.set('#eef6ff');
        keyLight.intensity = 2.8;
        hemi.intensity = 1.1;
        rimL.color.set('#38e8ff');
        rimL.intensity = 34;
        rimR.color.set('#67e8a8');
        rimR.intensity = 34;
        ringMat.color.set('#38e8ff');
        pMatPts.color.set('#38e8ff');
        pMatPts.opacity = 0.42;
        floorMat.color.set('#1e2b3c');
      } else if (m === 'private') {
        scene.background = new THREE.Color('#0d191e');
        fog.color.set('#0d191e');
        fog.density = 0.021;
        keyLight.color.set('#e8f8f5');
        keyLight.intensity = 2.4;
        hemi.intensity = 0.95;
        rimL.color.set('#48b89f');
        rimL.intensity = 42;
        rimR.color.set('#38bdf8');
        rimR.intensity = 38;
        ringMat.color.set('#48b89f');
        pMatPts.color.set('#5eead4');
        pMatPts.opacity = 0.55;
        floorMat.color.set('#18282f');
      } else {
        // quick_1v1 — tinted softly with selected arena accent
        scene.background = new THREE.Color(arena.skyBottom || '#111a28');
        fog.color.set(arena.fogColor || '#111a28');
        fog.density = 0.021;
        keyLight.color.set('#fff3e0');
        keyLight.intensity = 2.55;
        hemi.intensity = 0.92;
        rimL.color.set(arena.accentColor || '#38bdf8');
        rimL.intensity = 42;
        rimR.color.set('#fbbf24');
        rimR.intensity = 36;
        ringMat.color.set(arena.accentColor || '#e69d1e');
        pMatPts.color.set(arena.accentColor || '#fbbf24');
        pMatPts.opacity = 0.62;
        floorMat.color.set(arena.floorColor || '#222b38');
      }

      // Build REAL player robot + mode-appropriate rival formations!
      const isFour = m === 'ffa_4p' || (m === 'private' && pm === 'private_ffa');
      const isSolo = m === 'practice';

      if (isSolo) {
        const rig = buildRobotRig(bot);
        rig.root.position.set(0, 0, 0);
        rig.root.rotation.y = 0.32;
        rigGroup.add(rig.root);
        activeRigs.push({ rig, pose: 'relaxed' });
      } else if (isFour) {
        const spots: [number, number, number, 'combat_ready' | 'aggressive' | 'lobby'][] = [
          [-4.6, 4.0, Math.PI * 0.78, m === 'private' ? 'lobby' : 'aggressive'],
          [4.6, 4.0, -Math.PI * 0.78, m === 'private' ? 'lobby' : 'combat_ready'],
          [-5.0, -3.4, Math.PI * 0.25, m === 'private' ? 'lobby' : 'combat_ready'],
          [5.0, -3.4, -Math.PI * 0.25, m === 'private' ? 'lobby' : 'aggressive']
        ];
        spots.forEach(([x, z, rot, pose], idx) => {
          const rig = buildRobotRig(idx === 0 ? bot : makeRivalDesign(bot, idx - 1));
          rig.root.position.set(x, 0, z);
          rig.root.rotation.y = rot;
          rigGroup.add(rig.root);
          activeRigs.push({ rig, pose });
        });
      } else {
        // 1v1 Duel face-off (Quick 1v1, Ranked 1v1, Private 1v1)
        const pose = m === 'ranked_1v1' ? 'aggressive' : m === 'private' ? 'lobby' : 'combat_ready';
        const pRig = buildRobotRig(bot);
        pRig.root.position.set(-4.1, 0, 0.2);
        pRig.root.rotation.y = Math.PI * 0.48;
        rigGroup.add(pRig.root);
        activeRigs.push({ rig: pRig, pose });

        const rRig = buildRobotRig(makeRivalDesign(bot, m === 'ranked_1v1' ? 0 : 1));
        rRig.root.position.set(4.1, 0, -0.2);
        rRig.root.rotation.y = -Math.PI * 0.48;
        rigGroup.add(rRig.root);
        activeRigs.push({ rig: rRig, pose });
      }
    };

    rebuildFnRef.current = rebuildFormation;
    rebuildFormation();
    preloadRobotParts().catch(() => {});
    const unsub = subscribeRobotPartsReady(() => rebuildFormation());

    const onResize = () => {
      if (!container) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let raf = 0;
    let lastT = performance.now();
    const targetCamPos = new THREE.Vector3();
    const targetLook = new THREE.Vector3(0, 2.5, 0);
    const curLook = new THREE.Vector3(0, 2.5, 0);

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.004, (now - lastT) / 1000));
      lastT = now;
      const t = now * 0.001;
      const { mode: m, privateMode: pm } = stateRef.current;

      // Distinct cinematic camera framing per mode
      if (m === 'practice') {
        targetCamPos.set(Math.sin(t * 0.25) * 4.5, 3.8, 9.2 + Math.cos(t * 0.25) * 0.8);
        targetLook.set(0, 2.35, 0);
      } else if (m === 'ffa_4p' || (m === 'private' && pm === 'private_ffa')) {
        targetCamPos.set(Math.sin(t * 0.16) * 5.2, 6.8, 16.5);
        targetLook.set(0, 2.0, 0.2);
      } else if (m === 'ranked_1v1') {
        targetCamPos.set(Math.sin(t * 0.22) * 3.8, 3.4, 12.6);
        targetLook.set(0, 2.55, 0);
      } else {
        targetCamPos.set(Math.sin(t * 0.18) * 4.6, 4.1, 13.8);
        targetLook.set(0, 2.45, 0);
      }
      camera.position.lerp(targetCamPos, Math.min(1, dt * 3.2));
      curLook.lerp(targetLook, Math.min(1, dt * 3.5));
      camera.lookAt(curLook);

      ringInner.rotation.z += dt * 0.18;
      ringOuter.rotation.z -= dt * 0.09;

      // Drift particles gently upward
      const arr = pGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < pCount; i++) {
        arr[i * 3 + 1] += dt * (m === 'ranked_1v1' ? 1.05 : 0.48);
        if (arr[i * 3 + 1] > 12) arr[i * 3 + 1] = 0.2;
      }
      pGeo.attributes.position.needsUpdate = true;

      for (const item of activeRigs) {
        animateRobotRig(item.rig, { time: t, dt, speed: 0, airborne: false, poseOverride: item.pose });
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      unsub();
      ro.disconnect();
      clearRigs();
      pGeo.dispose();
      pMatPts.dispose();
      floorMat.dispose();
      ringMat.dispose();
      pMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  // Re-compose robots/lighting smoothly inside the SINGLE reused renderer when inputs change
  useEffect(() => {
    rebuildFnRef.current?.();
  }, [mode, privateMode, arenaId, activeRobot]);

  return (
    <div
      ref={mountRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#0b101b'
      }}
      aria-label="Live 3D battle mode preview"
    />
  );
}
