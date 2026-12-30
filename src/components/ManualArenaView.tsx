import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { getArena } from '../game/arenas';
import { soundEngine } from '../game/audio';
import { buildArenaEnvironment } from '../game/hangarScene';
import { PracticeSimulation, type PlayerInputState } from '../game/manualSim';
import { animateRobotRig, buildRobotRig, disposeObject, type RobotRig } from '../game/meshFactory';
import { computeRobotStats, ensureAbilitySlots, formatKeyCode } from '../game/stats';
import { buildRealisticEnvironment } from '../game/textures';
import type { ArenaId, GameSettings, MatchMode, MatchStanding, RobotDesign } from '../game/types';
import { Crosshair, Pause, Play, RotateCcw, Shield, Trophy, Wrench, X, Zap } from 'lucide-react';

export interface OnlineMatchSession {
  ws: WebSocket;
  matchId: string;
  yourId: string;
  roster: { id: string; name: string; color: string; design: RobotDesign }[];
}

interface ManualArenaViewProps {
  mode: MatchMode;
  arenaId: ArenaId;
  playerDesign: RobotDesign;
  playerName: string;
  settings: GameSettings;
  online?: OnlineMatchSession | null;
  onFinished: (standings: MatchStanding[], credits: number, ratingDelta: number, duration: number) => void;
  onExit: () => void;
  onOpenGarage: () => void;
}

interface HudActorRow {
  id: string;
  name: string;
  color: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  kills: number;
  damageDealt: number;
  x: number;
  z: number;
  stealth?: boolean;
}

interface HudData {
  elapsed: number;
  maxDuration: number;
  countdown: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  energy: number;
  maxEnergy: number;
  heat: number;
  overheated: boolean;
  primaryCd: number;
  primaryMaxCd: number;
  secondaryCd: number;
  secondaryMaxCd: number;
  abilityCds: number[];
  abilityMaxCds: number[];
  speed: number;
  x: number;
  z: number;
  facing: number;
  radarActive: boolean;
  hitMarker: boolean;
  actors: HudActorRow[];
  feed: string[];
  spreadPx: number;
  pointerLocked: boolean;
  practiceDmg: number;
}

interface VfxItem {
  mesh: THREE.Object3D;
  life: number;
  maxLife: number;
  kind: 'beam' | 'ring' | 'spark';
  vx?: number;
  vy?: number;
  vz?: number;
}

export function ManualArenaView({
  mode,
  arenaId,
  playerDesign,
  playerName,
  settings,
  online,
  onFinished,
  onExit,
  onOpenGarage
}: ManualArenaViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const keysRef = useRef<Set<string>>(new Set());
  const mouseBtnRef = useRef({ primary: false, secondary: false });
  const aimRef = useRef({ yaw: Math.PI * 0.25, pitch: 0.06, locked: false, dragging: false, lastX: 0, lastY: 0 });
  const practiceSimRef = useRef<PracticeSimulation | null>(null);
  const reportedRef = useRef(false);
  const latestNetSnapRef = useRef<any>(null);
  const netEventsRef = useRef<any[]>([]);
  const feedRef = useRef<string[]>([]);
  const hitMarkerRef = useRef(0);

  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState<HudData | null>(null);
  const [results, setResults] = useState<{ standings: MatchStanding[]; credits: number; ratingDelta: number } | null>(null);

  const arena = getArena(arenaId);
  const stats = computeRobotStats(playerDesign);
  const slots = ensureAbilitySlots(playerDesign);
  const abMap = new Map(stats.availableAbilities.map((a) => [a.id, a]));
  const equippedAbilities = [slots.slot1, slots.slot2, slots.slot3, slots.slot4].map((id) => (id ? abMap.get(id) ?? null : null));
  const primaryPart = playerDesign.parts.find((p) => p.slotRole === 'primary');
  const secondaryPart = playerDesign.parts.find((p) => p.slotRole === 'secondary');
  const kb = settings.keybindings;

  useEffect(() => { pausedRef.current = paused; }, [paused]);

  // Listen to keyboard & mouse controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (document.pointerLockElement) document.exitPointerLock();
        setPaused((p) => !p);
        return;
      }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      keysRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);

    const onMouseDown = (e: MouseEvent) => {
      if ((e.target as HTMLElement)?.closest('button')) return;
      if (e.button === 0) mouseBtnRef.current.primary = true;
      if (e.button === 2) mouseBtnRef.current.secondary = true;
      aimRef.current.dragging = true;
      aimRef.current.lastX = e.clientX;
      aimRef.current.lastY = e.clientY;
    };
    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) mouseBtnRef.current.primary = false;
      if (e.button === 2) mouseBtnRef.current.secondary = false;
      aimRef.current.dragging = false;
    };
    const onMouseMove = (e: MouseEvent) => {
      const sens = 0.0032 * (settings.mouseSensitivity || 1);
      const ySign = settings.invertY ? -1 : 1;
      if (document.pointerLockElement) {
        aimRef.current.yaw -= e.movementX * sens;
        aimRef.current.pitch = Math.max(-0.5, Math.min(0.45, aimRef.current.pitch - e.movementY * sens * ySign));
      } else if (aimRef.current.dragging) {
        const dx = e.clientX - aimRef.current.lastX;
        const dy = e.clientY - aimRef.current.lastY;
        aimRef.current.lastX = e.clientX;
        aimRef.current.lastY = e.clientY;
        aimRef.current.yaw -= dx * sens * 1.4;
        aimRef.current.pitch = Math.max(-0.5, Math.min(0.45, aimRef.current.pitch - dy * sens * ySign));
      }
    };
    const onCtx = (e: MouseEvent) => e.preventDefault();
    const onLockChange = () => { aimRef.current.locked = Boolean(document.pointerLockElement); };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('contextmenu', onCtx);
    document.addEventListener('pointerlockchange', onLockChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('contextmenu', onCtx);
      document.removeEventListener('pointerlockchange', onLockChange);
    };
  }, [settings.mouseSensitivity, settings.invertY]);

  // Listen to authoritative server snapshots if online
  useEffect(() => {
    if (!online) return;
    const onMsg = (ev: MessageEvent) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'match_state' && msg.matchId === online.matchId) {
          latestNetSnapRef.current = msg;
          if (Array.isArray(msg.events)) netEventsRef.current.push(...msg.events);
        }
      } catch {
        // ignore
      }
    };
    online.ws.addEventListener('message', onMsg);
    return () => online.ws.removeEventListener('message', onMsg);
  }, [online]);

  // Main 3D render + input + simulation loop
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    reportedRef.current = false;
    setResults(null);
    feedRef.current = [];

    const renderer = new THREE.WebGLRenderer({ antialias: settings.graphicsQuality !== 'low' });
    renderer.setPixelRatio(settings.graphicsQuality === 'high' ? Math.min(window.devicePixelRatio, 2) : 1);
    renderer.setSize(el.clientWidth || 1000, el.clientHeight || 640);
    renderer.shadowMap.enabled = settings.graphicsQuality !== 'low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envMap = buildRealisticEnvironment(renderer, {
      topColor: arena.skyTop,
      horizonColor: arena.skyBottom,
      groundColor: arena.floorColor,
      keyColor: arena.sunColor,
      rimColor: arena.accentColor
    });
    scene.environment = envMap.texture;
    scene.environmentIntensity = 0.95;

    const camera = new THREE.PerspectiveCamera(58, (el.clientWidth || 1000) / Math.max(1, el.clientHeight || 640), 0.2, 260);
    const hemi = new THREE.HemisphereLight(arena.ambientColor, '#1a1d24', arena.ambientIntensity);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(arena.sunColor, arena.sunIntensity);
    sun.position.set(22, 36, 18);
    sun.castShadow = settings.graphicsQuality !== 'low';
    sun.shadow.mapSize.width = settings.graphicsQuality === 'high' ? 2048 : 1024;
    sun.shadow.mapSize.height = settings.graphicsQuality === 'high' ? 2048 : 1024;
    const sc = arena.radius + 4;
    sun.shadow.camera.left = -sc; sun.shadow.camera.right = sc; sun.shadow.camera.top = sc; sun.shadow.camera.bottom = -sc;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(arena.accentColor, 1.15);
    rim.position.set(-22, 14, -20);
    scene.add(rim);

    const env = buildArenaEnvironment(arena, scene);
    scene.add(env.group);

    // Local practice sim OR online rigs
    const sim = online ? null : new PracticeSimulation(playerDesign, playerName, arenaId);
    practiceSimRef.current = sim;
    if (sim) aimRef.current.yaw = sim.player.facing;

    const rigs = new Map<string, RobotRig>();
    if (sim) {
      for (const a of sim.getAllActors()) {
        const rig = buildRobotRig(a.design, a.color);
        scene.add(rig.root);
        rigs.set(a.id, rig);
      }
    } else if (online) {
      for (const p of online.roster) {
        const rig = buildRobotRig(p.design, p.color);
        scene.add(rig.root);
        rigs.set(p.id, rig);
      }
    }

    const projMeshes = new Map<number, THREE.Mesh>();
    const fieldMeshes = new Map<number, THREE.Mesh>();
    const vfxList: VfxItem[] = [];
    let shake = 0;

    const pushFeed = (line: string) => {
      feedRef.current = [line, ...feedRef.current].slice(0, 5);
    };

    const spawnVfx = (ev: any) => {
      if (ev.kind === 'eliminated' && ev.text) pushFeed(ev.text);
      if (ev.kind === 'hit') {
        hitMarkerRef.current = 0.16;
        soundEngine.hit();
        if (!settings.reducedEffects) {
          for (let i = 0; i < 4; i++) {
            const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), new THREE.MeshBasicMaterial({ color: ev.color || '#ffb83d' }));
            m.position.set(ev.x, ev.y, ev.z);
            scene.add(m);
            vfxList.push({ mesh: m, life: 0.28, maxLife: 0.28, kind: 'spark', vx: (Math.random() - 0.5) * 12, vy: 2 + Math.random() * 8, vz: (Math.random() - 0.5) * 12 });
          }
        }
      } else if (ev.kind === 'muzzle') {
        soundEngine.pulse();
      } else if (ev.kind === 'special') {
        soundEngine.special();
        if (ev.text) pushFeed(`ABILITY: ${ev.text}`);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 1.0, 28), new THREE.MeshBasicMaterial({ color: ev.color || '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(ev.x, 0.25, ev.z);
        ring.userData.targetScale = 5;
        scene.add(ring);
        vfxList.push({ mesh: ring, life: 0.42, maxLife: 0.42, kind: 'ring' });
      } else if (ev.kind === 'beam' && ev.tx !== undefined) {
        soundEngine.beam();
        const s = new THREE.Vector3(ev.x, ev.y, ev.z);
        const e = new THREE.Vector3(ev.tx, ev.ty, ev.tz);
        const geo = new THREE.CylinderGeometry(0.14, 0.14, Math.max(0.2, s.distanceTo(e)), 8);
        geo.rotateX(Math.PI / 2);
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: ev.color || '#ff8a3d', transparent: true, opacity: 0.92 }));
        m.position.copy(s).add(e).multiplyScalar(0.5);
        m.lookAt(e);
        scene.add(m);
        vfxList.push({ mesh: m, life: 0.2, maxLife: 0.2, kind: 'beam' });
      } else if (ev.kind === 'shockwave' || ev.kind === 'blink') {
        soundEngine.hammer();
        shake = Math.max(shake, 0.25);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 1.0, 32), new THREE.MeshBasicMaterial({ color: ev.color || '#ff6b2b', side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(ev.x, Math.max(0.18, ev.y), ev.z);
        ring.userData.targetScale = ev.radius || 5;
        scene.add(ring);
        vfxList.push({ mesh: ring, life: 0.45, maxLife: 0.45, kind: 'ring' });
      } else if (ev.kind === 'explosion') {
        soundEngine.explosion();
        shake = Math.max(shake, 0.45);
        const count = settings.reducedEffects ? 6 : 14;
        for (let i = 0; i < count; i++) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: ev.color || '#ff7033' }));
          m.position.set(ev.x, ev.y, ev.z);
          scene.add(m);
          vfxList.push({ mesh: m, life: 0.45, maxLife: 0.45, kind: 'spark', vx: (Math.random() - 0.5) * 16, vy: 4 + Math.random() * 10, vz: (Math.random() - 0.5) * 16 });
        }
      }
    };

    const readInput = (dt: number): PlayerInputState => {
      const k = keysRef.current;
      // Arrow keys also rotate camera smoothly for accessibility / non-mouse play
      if (k.has('ArrowLeft')) aimRef.current.yaw += 2.2 * dt;
      if (k.has('ArrowRight')) aimRef.current.yaw -= 2.2 * dt;
      if (k.has('ArrowUp')) aimRef.current.pitch = Math.min(0.45, aimRef.current.pitch + 1.0 * dt);
      if (k.has('ArrowDown')) aimRef.current.pitch = Math.max(-0.5, aimRef.current.pitch - 1.0 * dt);

      let fwd = (k.has(kb.forward) ? 1 : 0) - (k.has(kb.backward) ? 1 : 0);
      let str = (k.has(kb.left) ? 1 : 0) - (k.has(kb.right) ? 1 : 0);
      let fireP = mouseBtnRef.current.primary || k.has('KeyJ');
      let fireS = mouseBtnRef.current.secondary || k.has('KeyK');
      let jump = k.has(kb.jump);
      let boost = k.has(kb.boost) || k.has('ShiftRight');

      // Optional Gamepad API support
      if (settings.controllerEnabled && navigator.getGamepads) {
        const gp = navigator.getGamepads()[0];
        if (gp) {
          if (Math.abs(gp.axes[1]) > 0.15) fwd = -gp.axes[1];
          if (Math.abs(gp.axes[0]) > 0.15) str = -gp.axes[0];
          if (Math.abs(gp.axes[2]) > 0.15) aimRef.current.yaw -= gp.axes[2] * 2.6 * dt;
          if (gp.buttons[7]?.pressed) fireP = true;
          if (gp.buttons[6]?.pressed) fireS = true;
          if (gp.buttons[0]?.pressed) jump = true;
          if (gp.buttons[10]?.pressed || gp.buttons[4]?.pressed) boost = true;
        }
      }

      return {
        forward: fwd,
        strafe: str,
        yaw: aimRef.current.yaw,
        pitch: aimRef.current.pitch,
        firePrimary: fireP,
        fireSecondary: fireS,
        jump,
        boost,
        ability1: k.has(kb.ability1) || k.has('Digit1'),
        ability2: k.has(kb.ability2) || k.has('Digit2'),
        ability3: k.has(kb.ability3) || k.has('Digit3'),
        ability4: k.has(kb.ability4) || k.has('Digit4')
      };
    };

    const onResize = () => {
      if (!el) return;
      camera.aspect = (el.clientWidth || 1000) / Math.max(1, el.clientHeight || 640);
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth || 1000, el.clientHeight || 640);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);

    let rafId = 0;
    let lastNow = performance.now();
    let netSendTimer = 0;
    let hudTimer = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      hitMarkerRef.current = Math.max(0, hitMarkerRef.current - dt);

      const inp = pausedRef.current
        ? { forward: 0, strafe: 0, yaw: aimRef.current.yaw, pitch: aimRef.current.pitch, firePrimary: false, fireSecondary: false, jump: false, boost: false, ability1: false, ability2: false, ability3: false, ability4: false }
        : readInput(dt);

      let myActor: any = null;
      let allActors: any[] = [];
      let projList: any[] = [];
      let fieldList: any[] = [];
      let hazardStates: Record<string, string> = {};
      let elapsed = 0;
      let maxDuration = 180;
      let countdown = 0;

      if (sim) {
        if (!pausedRef.current) sim.step(dt, inp);
        for (const ev of sim.consumeEvents()) spawnVfx(ev);
        myActor = sim.player;
        allActors = sim.getAllActors();
        projList = sim.projectiles;
        fieldList = sim.fields;
        for (const [k, v] of Object.entries(sim.hazardStates)) hazardStates[k] = v.phase;
        elapsed = sim.elapsed;
        maxDuration = 999;
      } else if (online) {
        netSendTimer += dt;
        if (netSendTimer >= 0.033 && online.ws.readyState === 1) {
          netSendTimer = 0;
          online.ws.send(JSON.stringify({ type: 'input', matchId: online.matchId, playerId: online.yourId, input: inp }));
        }
        const evs = netEventsRef.current.splice(0);
        for (const ev of evs) spawnVfx(ev);
        const snap = latestNetSnapRef.current;
        if (snap) {
          allActors = snap.actors || [];
          myActor = allActors.find((a) => a.id === online.yourId) ?? allActors[0];
          projList = snap.projectiles || [];
          fieldList = snap.fields || [];
          hazardStates = snap.hazardStates || {};
          elapsed = snap.elapsed || 0;
          maxDuration = snap.maxDuration || 150;
          countdown = snap.countdown || 0;
          if (snap.finished && snap.standings && !reportedRef.current) {
            reportedRef.current = true;
            const me = (snap.standings as MatchStanding[]).find((s) => s.playerId === online.yourId);
            const placement = me?.placement ?? 4;
            const credits = placement === 1 ? (mode === 'ffa_4p' ? 340 : 240) : placement === 2 ? 160 : 95;
            const ratingDelta = mode === 'ranked_1v1' ? (placement === 1 ? 26 : -16) : 0;
            if (placement === 1) soundEngine.victory(); else soundEngine.defeat();
            setResults({ standings: snap.standings, credits, ratingDelta });
            onFinished(snap.standings, credits, ratingDelta, elapsed);
          }
        }
      }

      // Sync robot rigs
      for (const a of allActors) {
        const rig = rigs.get(a.id);
        if (!rig) continue;
        rig.root.position.set(a.x, a.y, a.z);
        rig.root.rotation.y = a.facing;
        rig.root.visible = a.alive !== false;
        const spd = Math.hypot(a.vx || 0, a.vz || 0);
        animateRobotRig(rig, elapsed, spd, (a.y || 0) > 0.4, (a.maxShield || 0) > 0 ? Math.max(0.08, (a.shield || 0) / Math.max(1, a.maxShield)) : 0);
        rig.chassisMaterials.forEach((m) => {
          m.transparent = Boolean(a.stealth || a.stealthTimer > 0);
          m.opacity = m.transparent ? 0.3 : 1;
        });
      }

      // Sync arena hazards & rotating barriers
      for (const hm of env.hazardMeshes) {
        const phase = hazardStates[hm.id] ?? 'idle';
        const mat = hm.mesh.material as THREE.Material & { opacity: number };
        const bmat = hm.border.material as THREE.MeshBasicMaterial;
        if (phase === 'active') {
          mat.opacity = hm.kind === 'water' ? 0.56 : 0.62;
          bmat.opacity = 1.0;
          if (hm.crusher) hm.crusher.position.y = THREE.MathUtils.lerp(hm.crusher.position.y, 1.8, 0.25);
        } else if (phase === 'telegraph') {
          mat.opacity = 0.28 + Math.sin(now * 0.025) * 0.2;
          bmat.color.setHex(0xffc933);
          if (hm.crusher) hm.crusher.position.y = THREE.MathUtils.lerp(hm.crusher.position.y, 6.2, 0.15);
        } else {
          mat.opacity = 0.12;
          bmat.opacity = 0.4;
          if (hm.crusher) hm.crusher.position.y = THREE.MathUtils.lerp(hm.crusher.position.y, 10.5, 0.1);
        }
      }
      for (const rt of env.rotors) {
        rt.mesh.rotation.y += rt.rotSpeed * dt;
      }

      // Sync projectiles
      const liveP = new Set<number>();
      for (const p of projList) {
        liveP.add(p.id);
        let mesh = projMeshes.get(p.id);
        if (!mesh) {
          mesh = new THREE.Mesh(
            p.kind === 'disc' ? new THREE.CylinderGeometry(0.6, 0.6, 0.1, 16) : new THREE.SphereGeometry(p.kind === 'rocket' ? 0.34 : 0.24, 8, 8),
            new THREE.MeshBasicMaterial({ color: p.color || '#ffb83d' })
          );
          scene.add(mesh);
          projMeshes.set(p.id, mesh);
        }
        mesh.position.set(p.x, p.y, p.z);
      }
      for (const [id, mesh] of projMeshes) {
        if (!liveP.has(id)) { scene.remove(mesh); disposeObject(mesh); projMeshes.delete(id); }
      }

      // Sync fields
      const liveF = new Set<number>();
      for (const f of fieldList) {
        liveF.add(f.id);
        let mesh = fieldMeshes.get(f.id);
        if (!mesh) {
          const col = f.kind === 'gravity' ? '#4b86b4' : f.kind === 'cryo' ? '#7be0ff' : '#d49d3a';
          mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(f.radius || 5, f.radius || 5, f.kind === 'decoy' ? 2.5 : 0.4, 24),
            new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.3 })
          );
          mesh.position.set(f.x, f.kind === 'decoy' ? 1.25 : 0.4, f.z);
          scene.add(mesh);
          fieldMeshes.set(f.id, mesh);
        }
        mesh.rotation.y += 0.03;
      }
      for (const [id, mesh] of fieldMeshes) {
        if (!liveF.has(id)) { scene.remove(mesh); disposeObject(mesh); fieldMeshes.delete(id); }
      }

      // Update VFX
      for (let i = vfxList.length - 1; i >= 0; i--) {
        const v = vfxList[i];
        v.life -= dt;
        if (v.life <= 0) { scene.remove(v.mesh); disposeObject(v.mesh); vfxList.splice(i, 1); continue; }
        const pct = v.life / v.maxLife;
        if (v.kind === 'beam') ((v.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = pct;
        else if (v.kind === 'ring') {
          const s = (1 - pct) * (v.mesh.userData.targetScale || 5) + 0.5;
          v.mesh.scale.set(s, s, 1);
          ((v.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = pct * 0.85;
        } else {
          v.mesh.position.x += (v.vx ?? 0) * dt;
          v.mesh.position.y += (v.vy ?? 0) * dt;
          v.mesh.position.z += (v.vz ?? 0) * dt;
          v.vy = (v.vy ?? 0) - 22 * dt;
          v.mesh.scale.setScalar(pct);
        }
      }

      // Collision-aware Third-Person Chase Camera
      if (myActor) {
        const yaw = aimRef.current.yaw;
        const pitch = aimRef.current.pitch;
        const backDist = 11.2;
        const desired = new THREE.Vector3(
          myActor.x - Math.sin(yaw) * backDist * Math.cos(pitch),
          Math.max(2.6, myActor.y + 4.4 - Math.sin(pitch) * 6.5),
          myActor.z - Math.cos(yaw) * backDist * Math.cos(pitch)
        );
        // Clamp inside outer wall radius so camera never clips behind walls
        const dr = Math.hypot(desired.x, desired.z);
        if (!arena.ringOut && dr > arena.radius - 1.5) {
          desired.x = (desired.x / dr) * (arena.radius - 1.5);
          desired.z = (desired.z / dr) * (arena.radius - 1.5);
        }
        if (shake > 0.01) {
          desired.x += (Math.random() - 0.5) * shake;
          desired.y += (Math.random() - 0.5) * shake * 0.6;
          shake *= 0.84;
        }
        camera.position.lerp(desired, 0.24);
        const lookAt = new THREE.Vector3(
          myActor.x + Math.sin(yaw) * 14,
          myActor.y + 2.0 + Math.sin(pitch) * 10,
          myActor.z + Math.cos(yaw) * 14
        );
        camera.lookAt(lookAt);
      }

      renderer.render(scene, camera);

      hudTimer += dt;
      if (hudTimer >= 0.06 && myActor) {
        hudTimer = 0;
        const spd = Math.hypot(myActor.vx || 0, myActor.vz || 0);
        setHud({
          elapsed,
          maxDuration,
          countdown,
          hp: myActor.hp,
          maxHp: myActor.maxHp,
          shield: myActor.shield,
          maxShield: myActor.maxShield,
          energy: myActor.energy,
          maxEnergy: myActor.maxEnergy,
          heat: myActor.heat,
          overheated: myActor.overheated,
          primaryCd: myActor.primaryCd ?? 0,
          primaryMaxCd: myActor.primaryMaxCd ?? 1,
          secondaryCd: myActor.secondaryCd ?? 0,
          secondaryMaxCd: myActor.secondaryMaxCd ?? 1.4,
          abilityCds: myActor.abilityCds ?? [0, 0, 0, 0],
          abilityMaxCds: myActor.abilityMaxCds ?? [8, 8, 8, 8],
          speed: spd,
          x: myActor.x,
          z: myActor.z,
          facing: myActor.facing,
          radarActive: stats.hasRadar || myActor.radarScanTimer > 0 || myActor.radarScan,
          hitMarker: hitMarkerRef.current > 0,
          actors: allActors.map((a) => ({
            id: a.id, name: a.name, color: a.color, hp: a.hp, maxHp: a.maxHp,
            alive: a.alive !== false, kills: a.kills || 0, damageDealt: Math.round(a.damageDealt || 0),
            x: a.x, z: a.z, stealth: Boolean(a.stealth || a.stealthTimer > 0)
          })),
          feed: [...feedRef.current],
          spreadPx: Math.round((8 + spd * 0.7 + (myActor.recoil || 0) * 14) * stats.modifiers.spreadMult),
          pointerLocked: aimRef.current.locked,
          practiceDmg: Math.round(myActor.damageDealt || 0)
        });
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (document.pointerLockElement) document.exitPointerLock();
      envMap.dispose();
      for (const r of rigs.values()) disposeObject(r.root);
      renderer.dispose();
    };
  }, [arenaId, online, playerDesign, playerName, settings.graphicsQuality, settings.controllerEnabled, settings.reducedEffects]);

  const pct = (v: number, m: number) => `${Math.max(0, Math.min(100, (v / Math.max(1, m)) * 100))}%`;
  const isFFA = mode === 'ffa_4p' || mode === 'private_ffa';
  const myId = online?.yourId ?? 'local_player';

  const requestLock = () => {
    if (!paused && containerRef.current?.firstElementChild) {
      try { (containerRef.current.firstElementChild as HTMLElement).requestPointerLock?.(); } catch { /* ignore */ }
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#070a0f', userSelect: 'none' }} onClick={requestLock}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {/* Dynamic Center Crosshair Reticle */}
      {hud && !paused && !results && (
        <div
          style={{
            position: 'absolute',
            top: '44%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            display: 'grid',
            placeItems: 'center'
          }}
        >
          <div
            style={{
              width: Math.max(16, hud.spreadPx * 2),
              height: Math.max(16, hud.spreadPx * 2),
              borderRadius: '50%',
              border: `1.5px solid ${hud.hitMarker ? '#ffb83d' : hud.overheated ? '#d94c4c' : 'rgba(130, 214, 250, 0.72)'}`,
              transition: 'width 60ms linear, height 60ms linear'
            }}
          />
          <Crosshair size={16} color={hud.hitMarker ? '#ff9f2e' : '#edf2f7'} style={{ position: 'absolute', opacity: hud.hitMarker ? 1 : 0.6 }} />
        </div>
      )}

      {/* Countdown Overlay */}
      {hud && hud.countdown > 0 && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
          <div className="font-display" style={{ fontSize: 96, fontWeight: 700, color: '#ffb83d', textShadow: '0 8px 32px rgba(0,0,0,0.8)' }}>
            {hud.countdown}
          </div>
        </div>
      )}

      {/* Top Match Bar */}
      {hud && (
        <div style={{ position: 'absolute', top: 12, left: 14, right: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', pointerEvents: 'none' }}>
          {/* Left: Competitors (1v1 opponent or 4-player FFA panel) */}
          <div className="mf-panel" style={{ padding: '8px 12px', minWidth: 220, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div className="mf-section-label" style={{ fontSize: 9 }}>
              {isFFA ? `FREE FOR ALL • ${hud.actors.filter((a) => a.alive).length}/${hud.actors.length} ALIVE` : mode === 'practice' ? 'PRACTICE TARGETS' : 'COMBATANTS'}
            </div>
            {hud.actors.map((a) => (
              <div key={a.id} style={{ opacity: a.alive ? 1 : 0.4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span style={{ color: a.color, fontWeight: a.id === myId ? 700 : 500 }}>
                    {a.name}{a.id === myId ? ' (YOU)' : ''}
                  </span>
                  <span className="font-mono">{a.alive ? `${Math.round(a.hp)}` : 'OUT'}</span>
                </div>
                <div className="mf-bar-track" style={{ height: 4 }}>
                  <div className="mf-bar-fill" style={{ width: pct(a.hp, a.maxHp), background: a.color }} />
                </div>
              </div>
            ))}
          </div>

          {/* Center Timer */}
          <div className="mf-panel" style={{ padding: '8px 16px', textAlign: 'center' }}>
            <div className="mf-section-label" style={{ fontSize: 9 }}>
              {isFFA ? '1v1v1v1 FFA' : mode === 'practice' ? 'PRACTICE' : mode.replace('_', ' ').toUpperCase()}
            </div>
            <div className="font-mono" style={{ fontSize: 20, fontWeight: 700 }}>
              {mode === 'practice' ? `${hud.elapsed.toFixed(0)}s` : `${Math.max(0, hud.maxDuration - hud.elapsed).toFixed(0)}s`}
            </div>
            <div style={{ fontSize: 10, color: arena.accentColor }}>{arena.name}</div>
          </div>

          {/* Right: Radar Minimap (only when sensor equipped!) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
            {hud.radarActive && (
              <div
                className="mf-panel"
                style={{ width: 116, height: 116, borderRadius: '50%', position: 'relative', overflow: 'hidden', border: '1px solid rgba(56,189,248,0.4)' }}
              >
                <div style={{ position: 'absolute', inset: '25%', borderRadius: '50%', border: '1px dashed rgba(56,189,248,0.22)' }} />
                {hud.actors.map((a) => {
                  if (!a.alive || (a.id !== myId && a.stealth)) return null;
                  const rx = 50 + (a.x / arena.radius) * 44;
                  const rz = 50 + (a.z / arena.radius) * 44;
                  return (
                    <div
                      key={a.id}
                      style={{
                        position: 'absolute',
                        left: `${rx}%`,
                        top: `${rz}%`,
                        width: a.id === myId ? 8 : 6,
                        height: a.id === myId ? 8 : 6,
                        borderRadius: '50%',
                        background: a.id === myId ? '#fff' : a.color,
                        transform: 'translate(-50%,-50%)'
                      }}
                    />
                  );
                })}
              </div>
            )}
            {mode === 'practice' && (
              <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
                <div className="mf-stat-chip" style={{ color: '#ffb83d' }}>DMG {hud.practiceDmg}</div>
                <button className="mf-btn mf-btn-sm" onClick={(e) => { e.stopPropagation(); practiceSimRef.current?.resetPractice(); }}>
                  <RotateCcw size={12} /> Reset
                </button>
                <button className="mf-btn mf-btn-sm mf-btn-danger" onClick={(e) => { e.stopPropagation(); onExit(); }}>
                  <X size={12} /> Exit
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Elimination / Ability Feed */}
      {hud && hud.feed.length > 0 && !results && (
        <div style={{ position: 'absolute', top: 150, left: 14, display: 'flex', flexDirection: 'column', gap: 4, pointerEvents: 'none' }}>
          {hud.feed.slice(0, 4).map((line, i) => (
            <div key={i} className="mf-panel" style={{ padding: '4px 9px', fontSize: 11, opacity: 1 - i * 0.22 }}>{line}</div>
          ))}
        </div>
      )}

      {/* Bottom Pilot Status & Equipped Weapons/Abilities Hotbar */}
      {hud && !results && (
        <div style={{ position: 'absolute', bottom: 14, left: 14, right: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 14, pointerEvents: 'none' }}>
          {/* Pilot Vitals */}
          <div className="mf-panel" style={{ padding: '10px 14px', width: 280 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span className="font-display" style={{ fontSize: 13, fontWeight: 700, color: '#7dd3fc' }}>{playerName}</span>
              <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{hud.speed.toFixed(1)} m/s</span>
            </div>
            <div className="mf-bar-track" style={{ height: 9, marginBottom: 4 }}>
              <div className="mf-bar-fill" style={{ width: pct(hud.hp, hud.maxHp), background: 'linear-gradient(90deg,#1d8ac9,#46c7ff)' }} />
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {hud.maxShield > 0 && (
                <div className="mf-bar-track" style={{ height: 5, flex: 1 }}>
                  <div className="mf-bar-fill" style={{ width: pct(hud.shield, hud.maxShield), background: '#8be0ff' }} />
                </div>
              )}
              <div className="mf-bar-track" style={{ height: 5, flex: 1 }}>
                <div className="mf-bar-fill" style={{ width: pct(hud.energy, hud.maxEnergy), background: '#e6b83e' }} />
              </div>
              <div className="mf-bar-track" style={{ height: 5, flex: 0.75 }}>
                <div className="mf-bar-fill" style={{ width: `${Math.min(100, hud.heat)}%`, background: hud.overheated ? '#e84c3d' : '#d98a2b' }} />
              </div>
            </div>
            <div className="font-mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
              <span>HP {Math.round(hud.hp)}</span>
              {hud.maxShield > 0 && <span style={{ color: '#8be0ff' }}><Shield size={9} /> {Math.round(hud.shield)}</span>}
              <span style={{ color: '#f2c14e' }}><Zap size={9} /> {Math.round(hud.energy)}</span>
              <span style={{ color: hud.overheated ? '#f28585' : undefined }}>{hud.overheated ? 'OVERHEAT' : `HEAT ${Math.round(hud.heat)}%`}</span>
            </div>
          </div>

          {/* ONLY Installed Weapons & Assigned Abilities */}
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', justifyContent: 'center' }}>
            {primaryPart && (
              <div className="mf-panel" style={{ padding: '7px 10px', minWidth: 88, borderBottom: `2px solid ${hud.primaryCd > 0.05 ? '#6f8096' : '#ffb83d'}` }}>
                <div className="font-mono" style={{ fontSize: 9, color: '#ffb83d' }}>{formatKeyCode(kb.primary)} / J</div>
                <div style={{ fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>Primary</div>
                <div className="font-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>{hud.primaryCd > 0.05 ? `${hud.primaryCd.toFixed(1)}s` : 'READY'}</div>
              </div>
            )}
            {secondaryPart && (
              <div className="mf-panel" style={{ padding: '7px 10px', minWidth: 88, borderBottom: `2px solid ${hud.secondaryCd > 0.05 ? '#6f8096' : '#38bdf8'}` }}>
                <div className="font-mono" style={{ fontSize: 9, color: '#8cd8f5' }}>{formatKeyCode(kb.secondary)} / K</div>
                <div style={{ fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>Secondary</div>
                <div className="font-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>{hud.secondaryCd > 0.05 ? `${hud.secondaryCd.toFixed(1)}s` : 'READY'}</div>
              </div>
            )}
            {equippedAbilities.map((ab, idx) => {
              if (!ab) return null;
              const cd = hud.abilityCds[idx] ?? 0;
              const keyCode = [kb.ability1, kb.ability2, kb.ability3, kb.ability4][idx];
              const enoughEn = hud.energy >= ab.energyCost * stats.modifiers.abilityEnergyMult;
              return (
                <div
                  key={ab.id}
                  className="mf-panel"
                  style={{
                    padding: '7px 10px',
                    minWidth: 94,
                    opacity: cd > 0.05 || !enoughEn || hud.overheated ? 0.65 : 1,
                    borderBottom: `2px solid ${cd > 0.05 ? '#6f8096' : ab.color}`
                  }}
                >
                  <div className="font-mono" style={{ fontSize: 9, color: ab.color }}>{formatKeyCode(keyCode)} ({idx + 1})</div>
                  <div style={{ fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>{ab.name}</div>
                  <div className="font-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {cd > 0.05 ? `${cd.toFixed(1)}s` : !enoughEn ? 'LOW EN' : `${Math.round(ab.energyCost)} MW`}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mf-panel" style={{ padding: '7px 10px', fontSize: 10, color: 'var(--text-muted)', textAlign: 'right' }}>
            <div>WASD Move • Drag/Lock Mouse Aim</div>
            <div>{formatKeyCode(kb.jump)} Jump/Lift • {formatKeyCode(kb.boost)} Boost • ESC Pause</div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {paused && !results && (
        <div className="mf-modal-backdrop" onClick={(e) => e.stopPropagation()}>
          <div className="mf-modal" style={{ maxWidth: 420, textAlign: 'center' }}>
            <Pause size={28} color="#ffb83d" style={{ marginBottom: 8 }} />
            <h2 className="font-display" style={{ fontSize: 24, fontWeight: 700, marginBottom: 10 }}>PAUSED</h2>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
              WASD: Move • Mouse (click/drag or arrows): Aim • LMB/J: Primary • RMB/K: Secondary • Space: Jump/Lift • Shift: Boost • Q/E/R/F (1–4): Abilities
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="mf-btn mf-btn-primary" onClick={() => setPaused(false)}>
                <Play size={14} /> Resume Pilot Control
              </button>
              <button className="mf-btn mf-btn-danger" onClick={onExit}>
                <X size={14} /> Leave Match
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results Modal (1v1 & 1v1v1v1 FFA Standings) */}
      {results && (
        <div className="mf-modal-backdrop" onClick={(e) => e.stopPropagation()}>
          <div className="mf-modal" style={{ maxWidth: 640 }}>
            <div style={{ textAlign: 'center', marginBottom: 14 }}>
              <Trophy size={30} color="#e5be4f" style={{ marginBottom: 6 }} />
              <h2 className="font-display" style={{ fontSize: 28, fontWeight: 700 }}>
                {results.standings.find((s) => s.playerId === myId)?.placement === 1 ? 'VICTORY — #1' : `FINISHED #${results.standings.find((s) => s.playerId === myId)?.placement ?? '-'}`}
              </h2>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {mode === 'ranked_1v1' ? 'Ranked 1v1 (local player-reported rating)' : mode.toUpperCase()} • {arena.name}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
              {results.standings.map((s) => (
                <div key={s.playerId} className="mf-surface" style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: s.playerId === myId ? '3px solid #ffb83d' : undefined }}>
                  <div>
                    <b className="font-mono" style={{ marginRight: 10, color: s.placement === 1 ? '#ffb83d' : 'var(--text-muted)' }}>#{s.placement}</b>
                    <b>{s.name}</b>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 8 }}>{s.robotName}</span>
                  </div>
                  <div className="font-mono" style={{ fontSize: 11, display: 'flex', gap: 14 }}>
                    <span>K: {s.kills}</span>
                    <span>DMG: {s.damageDealt}</span>
                    <span>{s.eliminated ? 'OUT' : `${s.remainingHp} HP`}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mf-surface" style={{ padding: 12, textAlign: 'center', marginBottom: 16, display: 'flex', justifyContent: 'center', gap: 28 }}>
              <div>
                <div className="mf-section-label">Credits Earned</div>
                <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, color: '#f2c057' }}>+{results.credits} CR</div>
              </div>
              {results.ratingDelta !== 0 && (
                <div>
                  <div className="mf-section-label">Local Rating</div>
                  <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, color: results.ratingDelta > 0 ? '#67d9a3' : '#f28585' }}>
                    {results.ratingDelta > 0 ? `+${results.ratingDelta}` : results.ratingDelta}
                  </div>
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button className="mf-btn mf-btn-cyan" onClick={onOpenGarage}><Wrench size={14} /> Garage</button>
              <button className="mf-btn mf-btn-primary" onClick={onExit}>Return to Battle Hub</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
