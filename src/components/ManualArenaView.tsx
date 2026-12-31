import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { getArena } from '../game/arenas';
import { soundEngine } from '../game/audio';
import { animateArenaEnvironment, buildArenaEnvironment } from '../game/hangarScene';
import { PracticeSimulation, type PlayerInputState } from '../game/manualSim';
import {
  animateRobotRig,
  buildRobotRig,
  disposeObject,
  extractDetachedDebris,
  preloadRobotParts,
  subscribeRobotPartsReady,
  triggerRigFire,
  triggerRigHit,
  triggerRigLand,
  type RobotRig
} from '../game/meshFactory';
import { getBotPreset } from '../game/bots';
import { computeRobotStats, ensureAbilitySlots, formatKeyCode } from '../game/stats';
import { buildRealisticEnvironment } from '../game/textures';
import { CombatVfxSystem } from '../game/vfxSystem';
import type { ArenaId, BotDifficulty, GameSettings, LimbRuntimeState, MatchMode, MatchStanding, PartDamageState, PartRuntimeState, RobotDesign } from '../game/types';
import { Crosshair, Eye, Home, Pause, Play, RotateCcw, Settings, Shield, Trophy, Wrench, X, Zap } from 'lucide-react';
import { AbilityCircle, getAbilityIcon } from './AbilityCircle';
import { ArenaMinimap } from './ArenaMinimap';
import { RobotViewport } from './RobotViewport';
import { TutorialOverlay, type TutorialStep } from './TutorialOverlay';

const HUD_TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'hud_hp',
    title: 'Health (HP)',
    body: 'Your core hull bar. When HP hits 0, your mech is eliminated.',
    selector: '[data-tutorial="hud-vitals"]'
  },
  {
    id: 'hud_shield',
    title: 'Shield',
    body: 'Your blue shield absorbs hits before hull HP takes damage.',
    selector: '[data-tutorial="hud-vitals"]'
  },
  {
    id: 'hud_energy',
    title: 'Energy (MW)',
    body: 'Powers weapons, boosting, flying & abilities — refills automatically over time.',
    selector: '[data-tutorial="hud-vitals"]'
  },
  {
    id: 'hud_heat',
    title: 'Heat & Overheat',
    body: 'Firing & boosting raise Heat. Reach 100% and you Overheat — weapons lock until cooled!',
    selector: '[data-tutorial="hud-vitals"]'
  },
  {
    id: 'hud_weapons',
    title: 'Weapons (LMB / RMB)',
    body: 'Circular icons sweep back to zero as cooldowns finish. Left = primary, Right = secondary.',
    selector: '[data-tutorial="hud-abilities"]'
  },
  {
    id: 'hud_abil',
    title: 'Abilities (Q / E / R / F)',
    body: 'Hover any circle to see its name. Each ring unwinds with its exact cooldown timer.',
    selector: '[data-tutorial="hud-abilities"]'
  },
  {
    id: 'hud_controls',
    title: 'Minimap & Controls',
    body: 'WASD move • Mouse aim • Space jump/fly • Ctrl/C descend • V first-person • Tab scoreboard • Esc menu. Ready to fight?',
    selector: '[data-tutorial="hud-minimap"]',
    ctaLabel: 'Start Fight!'
  }
];

export interface OnlineMatchSession {
  ws: WebSocket;
  matchId: string;
  yourId: string;
  roster: { id: string; name: string; color: string; design: RobotDesign }[];
}

export type MatchLifecycleState = 'IN_PROGRESS' | 'FINISHED' | 'RESULTS_ACKNOWLEDGED';

interface ManualArenaViewProps {
  matchId?: string;
  mode: MatchMode;
  arenaId: ArenaId;
  botDifficulty?: BotDifficulty;
  tutorialMode?: boolean;
  playerDesign: RobotDesign;
  playerName: string;
  settings: GameSettings;
  online?: OnlineMatchSession | null;
  onTutorialComplete?: () => void;
  onUpdateSettings?: (patch: Partial<GameSettings>) => void;
  onFinished: (matchId: string, standings: MatchStanding[], credits: number, ratingDelta: number, duration: number) => void;
  onExit: () => void;
  onOpenGarage: () => void;
  onOpenMainMenu?: () => void;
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

interface DamagePopup {
  id: number;
  dmg: number;
  comboCount: number;
  comboTotal: number;
  color: string;
  shielded?: boolean;
  createdAt: number;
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
  hazardStates: Record<string, string>;
  actors: HudActorRow[];
  feed: string[];
  spreadPx: number;
  pointerLocked: boolean;
  practiceDmg: number;
  inLava: boolean;
  freezeBuild: number;
  partStates: Record<string, PartRuntimeState>;
  limbStates?: LimbRuntimeState;
  abilityEnabled: boolean[];
  hasAnyWeapon: boolean;
  ramCd: number;
  legsDestroyedCount: number;
  movementDisabled: boolean;
  alertBanner: { text: string; color: string } | null;
  dmgPopups: DamagePopup[];
}

export function ManualArenaView({
  matchId: propMatchId,
  mode,
  arenaId,
  botDifficulty,
  tutorialMode = false,
  playerDesign,
  playerName,
  settings,
  online,
  onTutorialComplete,
  onUpdateSettings,
  onFinished,
  onExit,
  onOpenGarage,
  onOpenMainMenu
}: ManualArenaViewProps) {
  const generatedIdRef = useRef<string>(`prac_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`);
  const effectiveMatchId = online?.matchId ?? propMatchId ?? generatedIdRef.current;

  // Match-start snapshot & permanent lifecycle guard (survives WebGL re-renders & profile updates!)
  const lifecycleMatchIdRef = useRef<string>('');
  const lifecycleRef = useRef<MatchLifecycleState>('IN_PROGRESS');
  const frozenDesignRef = useRef<RobotDesign>(playerDesign);
  const frozenNameRef = useRef<string>(playerName);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  const footstepAccRef = useRef(0);

  if (lifecycleMatchIdRef.current !== effectiveMatchId) {
    lifecycleMatchIdRef.current = effectiveMatchId;
    lifecycleRef.current = 'IN_PROGRESS';
    frozenDesignRef.current = JSON.parse(JSON.stringify(playerDesign));
    frozenNameRef.current = playerName;
  }

  const containerRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const keysRef = useRef<Set<string>>(new Set());
  const mouseBtnRef = useRef({ primary: false, secondary: false });
  const aimRef = useRef({ yaw: Math.PI * 0.25, pitch: 0.06, locked: false, dragging: false, lastX: 0, lastY: 0 });
  const practiceSimRef = useRef<PracticeSimulation | null>(null);
  const latestNetSnapRef = useRef<any>(null);
  const netEventsRef = useRef<any[]>([]);
  const feedRef = useRef<string[]>([]);
  const hitMarkerRef = useRef(0);
  const cameraModeRef = useRef<'third_person' | 'first_person'>('third_person');
  const dmgPopupsRef = useRef<DamagePopup[]>([]);
  const comboRef = useRef<{ total: number; count: number; lastAt: number; seq: number }>({ total: 0, count: 0, lastAt: 0, seq: 0 });
  const prevAirborneRef = useRef(false);

  const [paused, setPaused] = useState(false);
  const [pauseTab, setPauseTab] = useState<'menu' | 'settings'>('menu');
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [cameraMode, setCameraMode] = useState<'third_person' | 'first_person'>('third_person');
  const [hudTutActive, setHudTutActive] = useState(Boolean(tutorialMode));
  const [hudTutStep, setHudTutStep] = useState(0);
  const hudTutActiveRef = useRef(Boolean(tutorialMode));
  useEffect(() => { hudTutActiveRef.current = hudTutActive; }, [hudTutActive]);
  const [hud, setHud] = useState<HudData | null>(null);
  const [displayCredits, setDisplayCredits] = useState(0);
  const [results, setResults] = useState<{
    matchId: string;
    standings: MatchStanding[];
    credits: number;
    breakdown: { base: number; victory: number; performance: number };
    duration: number;
    winnerDesign: RobotDesign;
  } | null>(null);

  const activeDesignSnap = frozenDesignRef.current;
  const activeNameSnap = frozenNameRef.current;
  const arena = getArena(arenaId);
  const stats = computeRobotStats(activeDesignSnap);
  const slots = ensureAbilitySlots(activeDesignSnap);
  const abMap = new Map(stats.availableAbilities.map((a) => [a.id, a]));
  const equippedAbilities = [slots.slot1, slots.slot2, slots.slot3, slots.slot4].map((id) => (id ? abMap.get(id) ?? null : null));
  const primaryPart = activeDesignSnap.parts.find((p) => p.slotRole === 'primary');
  const secondaryPart = activeDesignSnap.parts.find((p) => p.slotRole === 'secondary');
  const kb = settings.keybindings;

  const finalizeMatchOnce = (standings: MatchStanding[], elapsed: number) => {
    if (lifecycleRef.current !== 'IN_PROGRESS') return;
    lifecycleRef.current = 'FINISHED';
    pausedRef.current = true;
    keysRef.current.clear();
    mouseBtnRef.current.primary = false;
    mouseBtnRef.current.secondary = false;
    if (document.pointerLockElement) {
      try { document.exitPointerLock(); } catch { /* ignore */ }
    }
    const myPlayerId = online?.yourId ?? 'local_player';
    const me = standings.find((s) => s.playerId === myPlayerId);
    const placement = me?.placement ?? standings.length;
    const isFFA = mode === 'ffa_4p' || mode === 'private_ffa';
    const isBot = mode === 'bot';
    const baseReward = 75;
    const botTotal = botDifficulty ? getBotPreset(botDifficulty).creditReward : 120;
    const totalCredits = isBot
      ? (placement === 1 ? botTotal : 65)
      : (placement === 1 ? (isFFA ? 340 : 240) : placement === 2 ? 160 : 95);
    const victoryBonus = placement === 1 ? (isBot ? Math.max(0, botTotal - 95) : isFFA ? 185 : 115) : placement === 2 && !isBot ? 55 : 0;
    const performanceBonus = Math.max(0, totalCredits - baseReward - victoryBonus);
    const winnerId = standings[0]?.playerId;
    const winnerRoster = online?.roster.find((r) => r.id === winnerId);
    const winnerDesign = isBot && winnerId !== myPlayerId && botDifficulty
      ? getBotPreset(botDifficulty).design
      : (winnerRoster?.design ?? activeDesignSnap);

    if (placement === 1) soundEngine.victory();
    else soundEngine.defeat();

    setPaused(false);
    setHudTutActive(false);
    setDisplayCredits(0);
    setResults({
      matchId: effectiveMatchId,
      standings: [...standings],
      credits: totalCredits,
      breakdown: { base: baseReward, victory: victoryBonus, performance: performanceBonus },
      duration: elapsed,
      winnerDesign
    });
    // Call progression callback exactly once (outside any React state updater!)
    onFinishedRef.current(effectiveMatchId, standings, totalCredits, 0, elapsed);
    lifecycleRef.current = 'RESULTS_ACKNOWLEDGED';
  };

  // Visual-only animated credit counter (0 -> results.credits, zero re-awards!)
  useEffect(() => {
    if (!results) return;
    let raf = 0;
    const start = performance.now();
    const dur = 1150;
    let lastTick = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - t, 3);
      setDisplayCredits(Math.round(results.credits * ease));
      if (now - lastTick > 110 && t < 0.96) {
        lastTick = now;
        soundEngine.coinTick(0.92 + t * 0.35);
      }
      if (t < 1) raf = requestAnimationFrame(tick);
      else setDisplayCredits(results.credits);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [results]);

  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => { cameraModeRef.current = cameraMode; }, [cameraMode]);

  // Listen to keyboard & mouse controls (disabled immediately once match finishes!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (lifecycleRef.current !== 'IN_PROGRESS') return;
      if (e.code === 'Tab') {
        e.preventDefault();
        setShowLeaderboard((prev) => !prev);
        return;
      }
      if (e.code === 'KeyV' && !pausedRef.current) {
        setCameraMode((prev) => (prev === 'third_person' ? 'first_person' : 'third_person'));
        return;
      }
      if (e.code === 'Escape') {
        if (document.pointerLockElement) document.exitPointerLock();
        setShowLeaderboard(false);
        setPauseTab('menu');
        setPaused((p) => !p);
        return;
      }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      keysRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);

    const onMouseDown = (e: MouseEvent) => {
      if (lifecycleRef.current !== 'IN_PROGRESS') return;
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
      if (lifecycleRef.current !== 'IN_PROGRESS') return;
      const sens = 0.0032 * (settings.mouseSensitivity || 1);
      const ySign = settings.invertY ? -1 : 1;
      if (document.pointerLockElement) {
        aimRef.current.yaw -= e.movementX * sens;
        aimRef.current.pitch = Math.max(-1.42, Math.min(1.42, aimRef.current.pitch - e.movementY * sens * ySign));
      } else if (aimRef.current.dragging) {
        const dx = e.clientX - aimRef.current.lastX;
        const dy = e.clientY - aimRef.current.lastY;
        aimRef.current.lastX = e.clientX;
        aimRef.current.lastY = e.clientY;
        aimRef.current.yaw -= dx * sens * 1.4;
        aimRef.current.pitch = Math.max(-1.42, Math.min(1.42, aimRef.current.pitch - dy * sens * ySign));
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
          if (lifecycleRef.current !== 'IN_PROGRESS') return; // ignore duplicate finished snapshots!
          latestNetSnapRef.current = msg;
          if (Array.isArray(msg.events)) netEventsRef.current.push(...msg.events);
          if (msg.finished && msg.standings) {
            finalizeMatchOnce(msg.standings as MatchStanding[], msg.elapsed || 0);
          }
        }
      } catch {
        // ignore
      }
    };
    online.ws.addEventListener('message', onMsg);
    return () => online.ws.removeEventListener('message', onMsg);
  }, [online, effectiveMatchId]);

  // Main 3D render + input + simulation loop (decoupled from mutable playerDesign/profile updates!)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    // Clear stale results only when a genuinely new matchId mounts
    setResults((prev) => (prev && prev.matchId === effectiveMatchId ? prev : null));
    if (lifecycleRef.current === 'IN_PROGRESS') {
      feedRef.current = [];
      latestNetSnapRef.current = null;
      netEventsRef.current = [];
    }

    const renderer = new THREE.WebGLRenderer({ antialias: settings.graphicsQuality !== 'low' });
    renderer.setPixelRatio(settings.graphicsQuality === 'high' ? Math.min(window.devicePixelRatio, 2) : 1);
    renderer.setSize(el.clientWidth || 1000, el.clientHeight || 640);
    renderer.shadowMap.enabled = settings.graphicsQuality !== 'low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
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
    scene.environmentIntensity = 0.85;

    const camera = new THREE.PerspectiveCamera(58, (el.clientWidth || 1000) / Math.max(1, el.clientHeight || 640), 0.2, 420);
    const hemi = new THREE.HemisphereLight(arena.ambientColor, '#4c4640', arena.ambientIntensity);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(arena.sunColor, arena.sunIntensity);
    sun.position.set(22, 38, 18);
    sun.castShadow = settings.graphicsQuality !== 'low';
    sun.shadow.mapSize.width = settings.graphicsQuality === 'high' ? 2048 : 1024;
    sun.shadow.mapSize.height = settings.graphicsQuality === 'high' ? 2048 : 1024;
    sun.shadow.bias = -0.0004;
    const sc = arena.radius + 4;
    sun.shadow.camera.left = -sc; sun.shadow.camera.right = sc; sun.shadow.camera.top = sc; sun.shadow.camera.bottom = -sc;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(arena.accentColor, 1.05);
    rim.position.set(-22, 14, -20);
    scene.add(rim);

    const env = buildArenaEnvironment(arena, scene);
    scene.add(env.group);

    const vfx = new CombatVfxSystem(scene, settings.graphicsQuality, settings.reducedEffects);
    preloadRobotParts().catch(() => {});

    // Practice sim (solo dummies or predefined Bot duel) OR online rigs (using frozen match-start snapshot!)
    const sim = online ? null : new PracticeSimulation(activeDesignSnap, activeNameSnap, arenaId, mode === 'bot' ? (botDifficulty ?? 'low') : undefined);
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

    const projMeshes = new Map<number, THREE.Object3D>();
    const fieldMeshes = new Map<number, THREE.Mesh>();
    const debrisList: { mesh: THREE.Object3D; vx: number; vy: number; vz: number; rx: number; ry: number; rz: number; life: number }[] = [];
    let alertBannerRef: { text: string; color: string; ttl: number } | null = null;
    let sparkAcc = 0;
    let shake = 0;

    // Hot-upgrade rigs if Blender parts finish loading while entering arena
    const unsubParts = subscribeRobotPartsReady(() => {
      const rebuildList = sim
        ? sim.getAllActors().map((a) => ({ id: a.id, design: a.design, color: a.color }))
        : online
        ? online.roster
        : [];
      for (const item of rebuildList) {
        const old = rigs.get(item.id);
        const pos = old?.root.position.clone() ?? new THREE.Vector3();
        const rotY = old?.root.rotation.y ?? 0;
        if (old) { scene.remove(old.root); disposeObject(old.root); }
        const fresh = buildRobotRig(item.design, item.color);
        fresh.root.position.copy(pos);
        fresh.root.rotation.y = rotY;
        scene.add(fresh.root);
        rigs.set(item.id, fresh);
      }
    });

    const pushFeed = (line: string) => {
      feedRef.current = [line, ...feedRef.current].slice(0, 5);
    };

    const spawnVfx = (ev: any) => {
      if (ev.kind === 'eliminated' && ev.text) pushFeed(ev.text);
      if (ev.kind === 'fire') {
        const rig = ev.actorId ? rigs.get(ev.actorId) : undefined;
        if (rig) triggerRigFire(rig, ev.slotRole || 'primary', ev.weaponKind || 'pulse', Boolean(ev.isMelee), ev.recoilStrength ?? 0.22);
      } else if (ev.kind === 'knockback') {
        const rig = ev.actorId ? rigs.get(ev.actorId) : undefined;
        if (rig) triggerRigHit(rig, ev.dirX ?? 0, ev.dirZ ?? 0, rig.root.rotation.y, ev.strength ?? 6, Boolean(ev.heavy), Boolean(ev.shielded));
        if (ev.actorId === myId && ev.heavy) shake = Math.max(shake, 0.24);
      } else if (ev.kind === 'land') {
        const rig = ev.actorId ? rigs.get(ev.actorId) : undefined;
        if (rig) triggerRigLand(rig, ev.impactVy ?? 10);
        if (!settings.reducedEffects) vfx.spawnLandingBurst(ev.x, ev.y, ev.z, arena.surfaceType, ev.impactVy ?? 10);
      } else if (ev.kind === 'ram') {
        soundEngine.hammer();
        shake = Math.max(shake, 0.26);
        if (ev.text) pushFeed(ev.text);
        if (ev.actorId === myId) alertBannerRef = { text: 'EMERGENCY RAM!', color: '#ff8e38', ttl: 1.6 };
        vfx.spawnAbilityFx(ev.x, ev.y, ev.z, '#ff8e38', 'overdrive');
      } else if (ev.kind === 'alert' && ev.text) {
        if (ev.actorId === myId) alertBannerRef = { text: ev.text, color: ev.color || '#ffb038', ttl: 2.8 };
        pushFeed(ev.text);
      } else if (ev.kind === 'part_destroyed') {
        soundEngine.hammer();
        shake = Math.max(shake, ev.actorId === myId ? 0.32 : 0.16);
        vfx.spawnExplosion(ev.x, ev.y, ev.z, ev.color || '#ff7033', 3.4, settings.reducedEffects ? 5 : 10);
        const rig = ev.actorId ? rigs.get(ev.actorId) : undefined;
        if (rig && debrisList.length < 12) {
          const deb = extractDetachedDebris(rig, ev.partUid, ev.zone);
          if (deb) {
            scene.add(deb);
            const ang = Math.random() * Math.PI * 2;
            debrisList.push({
              mesh: deb,
              vx: Math.cos(ang) * (4 + Math.random() * 5),
              vy: 5.5 + Math.random() * 4.5,
              vz: Math.sin(ang) * (4 + Math.random() * 5),
              rx: (Math.random() - 0.5) * 7,
              ry: (Math.random() - 0.5) * 7,
              rz: (Math.random() - 0.5) * 7,
              life: 3.4
            });
          }
        }
        if (ev.text) {
          pushFeed(ev.text);
          if (ev.actorId === myId) alertBannerRef = { text: ev.text, color: '#ff6b2b', ttl: 2.8 };
        }
      } else if (ev.kind === 'hit') {
        hitMarkerRef.current = 0.16;
        soundEngine.hit();
        vfx.spawnImpact(ev.x, ev.y, ev.z, ev.shielded ? '#68e8ff' : (ev.color || '#ffb83d'), arena.surfaceType, settings.reducedEffects ? 4 : 10);
        const dmgVal = Number(ev.text);
        const dealtByMe = ev.attackerId === myId || (!ev.attackerId && ev.actorId !== myId && mode === 'practice');
        if (dealtByMe && Number.isFinite(dmgVal) && dmgVal > 0) {
          const tNow = performance.now();
          if (tNow - comboRef.current.lastAt < 2400) {
            comboRef.current.count += 1;
            comboRef.current.total += Math.round(dmgVal);
          } else {
            comboRef.current.count = 1;
            comboRef.current.total = Math.round(dmgVal);
          }
          comboRef.current.lastAt = tNow;
          comboRef.current.seq += 1;
          dmgPopupsRef.current = [
            {
              id: comboRef.current.seq,
              dmg: Math.round(dmgVal),
              comboCount: comboRef.current.count,
              comboTotal: comboRef.current.total,
              color: ev.shielded ? '#68e8ff' : '#ffb83d',
              shielded: Boolean(ev.shielded),
              createdAt: tNow
            },
            ...dmgPopupsRef.current
          ].slice(0, 6);
        }
      } else if (ev.kind === 'muzzle') {
        soundEngine.pulse();
        vfx.spawnMuzzleFlash(ev.x, ev.y, ev.z, ev.color || '#ffb83d', 1.0, Math.sin(aimRef.current.yaw), Math.sin(aimRef.current.pitch), Math.cos(aimRef.current.yaw));
      } else if (ev.kind === 'special') {
        const low = String(ev.text || '').toLowerCase();
        if (low.includes('repair') || low.includes('nanite') || low.includes('mend')) soundEngine.repairTick();
        else if (low.includes('shield') || low.includes('barrier') || low.includes('aegis') || low.includes('bulwark')) soundEngine.shieldDeploy();
        else if (low.includes('overdrive') || low.includes('surge')) soundEngine.overdriveOn();
        else soundEngine.special();
        if (ev.text) pushFeed(`ABILITY: ${ev.text}`);
        vfx.spawnAbilityFx(ev.x, ev.y, ev.z, ev.color || '#38d8ff', ev.text || '');
      } else if (ev.kind === 'beam' && ev.tx !== undefined) {
        soundEngine.beam();
        vfx.spawnBeam(ev.x, ev.y, ev.z, ev.tx, ev.ty, ev.tz, ev.color || '#ff9c3d', 0.15, 0.26);
      } else if (ev.kind === 'shockwave' || ev.kind === 'blink') {
        soundEngine.hammer();
        shake = Math.max(shake, 0.22);
        vfx.spawnRing(ev.x, Math.max(0.2, ev.y), ev.z, ev.color || '#ff7b29', 0.5, ev.radius || 5.5, 0.45, false);
        vfx.spawnImpact(ev.x, Math.max(0.3, ev.y), ev.z, ev.color || '#ff7b29', arena.surfaceType, 6);
      } else if (ev.kind === 'explosion') {
        soundEngine.explosion();
        shake = Math.max(shake, 0.4);
        vfx.spawnExplosion(ev.x, ev.y, ev.z, ev.color || '#ff7033', ev.radius || 5.2, settings.reducedEffects ? 6 : 16);
      }
    };

    const readInput = (dt: number): PlayerInputState => {
      const k = keysRef.current;
      // Arrow keys also rotate camera smoothly for accessibility / non-mouse play
      if (k.has('ArrowLeft')) aimRef.current.yaw += 2.2 * dt;
      if (k.has('ArrowRight')) aimRef.current.yaw -= 2.2 * dt;
      if (k.has('ArrowUp')) aimRef.current.pitch = Math.min(1.42, aimRef.current.pitch + 1.45 * dt);
      if (k.has('ArrowDown')) aimRef.current.pitch = Math.max(-1.42, aimRef.current.pitch - 1.45 * dt);

      let fwd = (k.has(kb.forward) ? 1 : 0) - (k.has(kb.backward) ? 1 : 0);
      let str = (k.has(kb.left) ? 1 : 0) - (k.has(kb.right) ? 1 : 0);
      let fireP = mouseBtnRef.current.primary || k.has('KeyJ');
      let fireS = mouseBtnRef.current.secondary || k.has('KeyK');
      let jump = k.has(kb.jump);
      let descend = k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyC');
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
        descend,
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

      const inp = pausedRef.current || hudTutActiveRef.current
        ? { forward: 0, strafe: 0, yaw: aimRef.current.yaw, pitch: aimRef.current.pitch, firePrimary: false, fireSecondary: false, jump: false, descend: false, boost: false, ability1: false, ability2: false, ability3: false, ability4: false }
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
        if (!pausedRef.current && !hudTutActiveRef.current && lifecycleRef.current === 'IN_PROGRESS') sim.step(dt, inp);
        for (const ev of sim.consumeEvents()) spawnVfx(ev);
        if (sim.finished && sim.standings && lifecycleRef.current === 'IN_PROGRESS') {
          finalizeMatchOnce(sim.standings, sim.elapsed);
        }
        myActor = sim.player;
        allActors = sim.getAllActors();
        projList = sim.projectiles;
        fieldList = sim.fields;
        for (const [k, v] of Object.entries(sim.hazardStates)) hazardStates[k] = v.phase;
        elapsed = sim.elapsed;
        maxDuration = 999;
      } else if (online) {
        if (lifecycleRef.current === 'IN_PROGRESS') {
          netSendTimer += dt;
          if (netSendTimer >= 0.033 && online.ws.readyState === 1) {
            netSendTimer = 0;
            online.ws.send(JSON.stringify({ type: 'input', matchId: online.matchId, playerId: online.yourId, input: inp }));
          }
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
          if (snap.finished && snap.standings && lifecycleRef.current === 'IN_PROGRESS') {
            finalizeMatchOnce(snap.standings as MatchStanding[], elapsed);
          }
        }
      }

      // Sync robot rigs with physics-based layered animation controller!
      if (alertBannerRef) {
        alertBannerRef.ttl -= dt;
        if (alertBannerRef.ttl <= 0) alertBannerRef = null;
      }
      sparkAcc += dt;
      const emitDamageSparks = !settings.reducedEffects && sparkAcc > 0.22;
      if (emitDamageSparks) sparkAcc = 0;

      for (const a of allActors) {
        const rig = rigs.get(a.id);
        if (!rig) continue;
        rig.root.position.set(a.x, a.y, a.z);
        rig.root.rotation.y = a.facing;
        rig.root.visible = a.alive !== false;
        const spd = Math.hypot(a.vx || 0, a.vz || 0);
        const activeShield = a.shield > 0 && (a.id === myId ? (a.shield < a.maxShield * 0.99 && a.shield > 1) || a.phaseTimer > 0 : false);
        animateRobotRig(rig, {
          time: elapsed,
          dt,
          vx: a.vx || 0,
          vy: a.vy || 0,
          vz: a.vz || 0,
          speed: spd,
          facing: a.facing,
          aimPitch: a.aimPitch || 0,
          airborne: typeof a.wasAirborne === 'boolean' ? a.wasAirborne : (a.y || 0) > 0.45,
          boosting: Boolean(a.boostActive),
          ramActive: Boolean(a.ramTimer > 0 || a.ramActive),
          aimStanceBlend: a.aimStanceBlend ?? 0,
          activeAbilityAnim: a.activeAbilityAnim ?? null,
          shieldAlpha: activeShield ? Math.min(1, a.shield / Math.max(1, a.maxShield)) : 0,
          partStates: a.partStates,
          limbStates: a.limbStates,
          hitFlash: Boolean(a.hitFlash || (a.hitFlashTimer ?? 0) > 0)
        });
        if (a.id === myId && spd > 2.2 && !a.wasAirborne && lifecycleRef.current === 'IN_PROGRESS') {
          footstepAccRef.current += dt * (spd / 13.5);
          if (footstepAccRef.current >= 0.46) {
            footstepAccRef.current = 0;
            soundEngine.footstep(stats.totalMass >= 195);
          }
        }
        if (a.id === myId && !settings.reducedEffects) {
          vfx.emitMovementTrail(a.x, a.y || 0, a.z, a.vx || 0, a.vz || 0, arena.surfaceType, Boolean(a.boostActive || a.ramTimer > 0 || a.ramActive), (a.y || 0) > 0.45, dt);
        }
        // Subtle live sparks/smoke from heavily damaged or missing parts/limbs
        if (emitDamageSparks && a.alive !== false) {
          const heavyPart = a.partStates ? Object.values(a.partStates as Record<string, PartRuntimeState>).some((p) => p.state === 'heavy_damaged' || p.destroyed) : false;
          if (heavyPart || (a.legsDestroyedCount ?? 0) > 0) {
            vfx.spawnParticle({
              x: a.x + (Math.random() - 0.5) * 1.4,
              y: (a.y || 0) + ((a.legsDestroyedCount ?? 0) > 0 ? 1.5 : 3.2),
              z: a.z + (Math.random() - 0.5) * 1.4,
              vx: (Math.random() - 0.5) * 3.5,
              vy: 2 + Math.random() * 3,
              vz: (Math.random() - 0.5) * 3.5,
              color: Math.random() > 0.4 ? '#ffae38' : '#586475',
              life: 0.35,
              startScale: 0.55,
              endScale: 0.08,
              gravity: 10,
              additive: true
            });
          }
        }
        rig.chassisMaterials.forEach((m) => {
          m.transparent = Boolean(a.stealth || a.stealthTimer > 0);
          m.opacity = m.transparent ? 0.3 : 1;
        });
      }

      // Update tumbling detached physical part debris (gravity + floor bounce + cleanup!)
      for (let i = debrisList.length - 1; i >= 0; i--) {
        const d = debrisList[i];
        d.life -= dt;
        if (d.life <= 0) {
          scene.remove(d.mesh);
          disposeObject(d.mesh);
          debrisList.splice(i, 1);
          continue;
        }
        d.vy -= 22 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.rotation.x += d.rx * dt;
        d.mesh.rotation.y += d.ry * dt;
        d.mesh.rotation.z += d.rz * dt;
        const floorY = (arena.pitFloorY ?? 0) + 0.35;
        if (d.mesh.position.y < floorY) {
          d.mesh.position.y = floorY;
          d.vy = Math.abs(d.vy) * 0.38;
          d.vx *= 0.72;
          d.vz *= 0.72;
          d.rx *= 0.65;
          d.ry *= 0.65;
          d.rz *= 0.65;
        }
      }

      // Sync physical rectangular / lane arena hazards & rotating barriers
      for (const hm of env.hazardMeshes) {
        const phase = hazardStates[hm.id] ?? 'idle';
        const mat = hm.mesh.material as THREE.Material & { opacity: number };
        const bmat = hm.border.material as THREE.LineBasicMaterial;
        if (phase === 'active') {
          mat.opacity = hm.kind === 'water' || hm.kind === 'current' ? 0.52 : hm.kind === 'conveyor' ? 0.96 : 0.62;
          bmat.opacity = 1.0;
          if (hm.crusher) hm.crusher.position.y = THREE.MathUtils.lerp(hm.crusher.position.y, 1.5, 0.28);
          if (hm.scrapBlock) {
            hm.scrapBlock.visible = true;
            hm.scrapBlock.position.y = THREE.MathUtils.lerp(hm.scrapBlock.position.y, 1.15, 0.28);
          }
          if (hm.plume) {
            const pm = hm.plume.material as THREE.MeshBasicMaterial;
            pm.opacity = THREE.MathUtils.lerp(pm.opacity, hm.kind === 'steam' ? 0.48 : 0.34, 0.18);
          }
        } else if (phase === 'telegraph') {
          mat.opacity = 0.24 + Math.sin(now * 0.025) * 0.18;
          bmat.color.setHex(0xffc933);
          bmat.opacity = 0.95;
          if (hm.crusher) hm.crusher.position.y = THREE.MathUtils.lerp(hm.crusher.position.y, 6.8, 0.14);
          if (hm.scrapBlock) {
            hm.scrapBlock.visible = true;
            hm.scrapBlock.position.y = 14.0 + Math.sin(now * 0.02) * 0.6;
          }
          if (hm.plume) {
            const pm = hm.plume.material as THREE.MeshBasicMaterial;
            pm.opacity = THREE.MathUtils.lerp(pm.opacity, 0.14, 0.15);
          }
        } else {
          mat.opacity = hm.kind === 'lava' ? 0.48 : hm.kind === 'water' || hm.kind === 'current' ? 0.36 : hm.kind === 'conveyor' ? 0.92 : hm.kind === 'thin_ice' || hm.kind === 'collapsing' ? 0.44 : 0.14;
          bmat.opacity = 0.42;
          if (hm.crusher) hm.crusher.position.y = THREE.MathUtils.lerp(hm.crusher.position.y, 10.6, 0.1);
          if (hm.scrapBlock) {
            hm.scrapBlock.visible = false;
            hm.scrapBlock.position.y = 18.0;
          }
          if (hm.plume) {
            const pm = hm.plume.material as THREE.MeshBasicMaterial;
            pm.opacity = THREE.MathUtils.lerp(pm.opacity, 0.0, 0.18);
          }
        }
      }
      for (const rt of env.rotors) {
        rt.mesh.rotation.y += rt.rotSpeed * dt;
      }
      animateArenaEnvironment(env, elapsed, dt);

      // Sync distinctive sci-fi projectiles (tracers, energy bolts, missiles, cryo shards, discs, melee arcs!)
      const liveP = new Set<number>();
      for (const p of projList) {
        liveP.add(p.id);
        let mesh = projMeshes.get(p.id);
        if (!mesh) {
          mesh = vfx.createProjectileVisual(p.kind || 'pulse', p.color || '#ffb83d');
          scene.add(mesh);
          projMeshes.set(p.id, mesh);
        }
        mesh.position.set(p.x, p.y, p.z);
        if (p.kind === 'disc') {
          mesh.rotation.y += 0.35;
        } else if (p.vx || p.vz) {
          mesh.lookAt(p.x + (p.vx || 0), p.y + (p.vy || 0), p.z + (p.vz || 0));
        }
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
          const col = f.kind === 'gravity' ? '#4b9cf0' : f.kind === 'cryo' ? '#68ecff' : '#ffb838';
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

      // Emit realistic continuous rocket/cryo/energy projectile trails!
      if (!settings.reducedEffects && projList.length > 0) {
        vfx.emitProjectileTrails(projList, dt);
      }

      // Emit realistic jump dust/flame burst when local mech lifts off the ground!
      if (myActor) {
        const nowAir = Boolean(myActor.wasAirborne || (myActor.vy ?? 0) > 2.2);
        if (!prevAirborneRef.current && nowAir && (myActor.vy ?? 0) > 2.5 && !settings.reducedEffects) {
          vfx.spawnJumpBurst(myActor.x, myActor.y, myActor.z, arena.surfaceType);
        }
        prevAirborneRef.current = nowAir;
      }

      // Update pooled Combat VFX
      vfx.update(dt);

      // Wide-Pitch Third-Person Orbit OR True First-Person Cockpit Camera (see torso/arms/legs when looking down!)
      if (myActor) {
        const yaw = aimRef.current.yaw;
        const pitch = aimRef.current.pitch;
        const myRig = rigs.get(myId);
        const isFP = cameraModeRef.current === 'first_person';
        if (myRig?.headGroup) myRig.headGroup.visible = !isFP;
        const fpDef = myRig?.mountGroups.get('defence');
        const fpSpc = myRig?.mountGroups.get('special');
        if (fpDef && lifecycleRef.current === 'IN_PROGRESS') fpDef.visible = !isFP && !(myActor.partStates && Object.values(myActor.partStates as Record<string, PartRuntimeState>).some((p) => p.slotRole === 'defence' && p.destroyed));
        if (fpSpc && lifecycleRef.current === 'IN_PROGRESS') fpSpc.visible = !isFP && !(myActor.partStates && Object.values(myActor.partStates as Record<string, PartRuntimeState>).some((p) => p.slotRole === 'special' && p.destroyed));

        const lookDirX = Math.sin(yaw) * Math.cos(pitch);
        const lookDirY = Math.sin(pitch);
        const lookDirZ = Math.cos(yaw) * Math.cos(pitch);

        if (isFP) {
          const spdFp = Math.hypot(myActor.vx || 0, myActor.vz || 0);
          const bob = spdFp > 1.2 && !myActor.wasAirborne ? Math.sin(elapsed * 8.5) * 0.09 : 0;
          // Push eye cleanly ahead of torso chest plane so pitching down shows arms, chest & legs unobstructed!
          const fwdOff = pitch < -0.35 ? 1.12 : 0.72;
          const eye = new THREE.Vector3(
            myActor.x + Math.sin(yaw) * fwdOff,
            myActor.y + 4.46 + bob,
            myActor.z + Math.cos(yaw) * fwdOff
          );
          if (shake > 0.01) {
            eye.x += (Math.random() - 0.5) * shake * 0.5;
            eye.y += (Math.random() - 0.5) * shake * 0.5;
            shake *= 0.84;
          }
          camera.position.copy(eye);
          camera.lookAt(eye.x + lookDirX * 26, eye.y + lookDirY * 26, eye.z + lookDirZ * 26);
        } else {
          const backDist = 14.5;
          const horiz = Math.cos(pitch) * backDist;
          const pivotY = myActor.y + 3.2;
          const desired = new THREE.Vector3(
            myActor.x - Math.sin(yaw) * horiz,
            Math.max((arena.pitFloorY ?? 0) + 0.85, pivotY + 2.4 - Math.sin(pitch) * 12.2),
            myActor.z - Math.cos(yaw) * horiz
          );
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
          camera.position.lerp(desired, 0.28);
          camera.lookAt(
            myActor.x + lookDirX * 18,
            pivotY + lookDirY * 18,
            myActor.z + lookDirZ * 18
          );
        }
      }

      renderer.render(scene, camera);

      hudTimer += dt;
      if (hudTimer >= 0.06 && myActor) {
        hudTimer = 0;
        const spd = Math.hypot(myActor.vx || 0, myActor.vz || 0);
        const tNow = performance.now();
        dmgPopupsRef.current = dmgPopupsRef.current.filter((d) => tNow - d.createdAt < 2150);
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
          radarActive: (myActor.hasRadarLive ?? myActor.hasRadar ?? stats.hasRadar) || myActor.radarScanTimer > 0 || myActor.radarScan,
          hitMarker: hitMarkerRef.current > 0,
          hazardStates: { ...hazardStates },
          actors: allActors.map((a) => ({
            id: a.id, name: a.name, color: a.color, hp: a.hp, maxHp: a.maxHp,
            alive: a.alive !== false, kills: a.kills || 0, damageDealt: Math.round(a.damageDealt || 0),
            x: a.x, z: a.z, stealth: Boolean(a.stealth || a.stealthTimer > 0)
          })),
          feed: [...feedRef.current],
          spreadPx: Math.round((8 + spd * 0.7 + (myActor.recoil || 0) * 14) * stats.modifiers.spreadMult),
          pointerLocked: aimRef.current.locked,
          practiceDmg: Math.round(myActor.damageDealt || 0),
          inLava: Boolean(myActor.inLava),
          freezeBuild: Math.round(myActor.freezeBuild || 0),
          partStates: myActor.partStates ?? {},
          limbStates: myActor.limbStates,
          abilityEnabled: myActor.abilityEnabled ?? [true, true, true, true],
          hasAnyWeapon: myActor.hasAnyWeapon ?? true,
          ramCd: myActor.ramCd ?? 0,
          legsDestroyedCount: myActor.legsDestroyedCount ?? 0,
          movementDisabled: Boolean(myActor.movementDisabled),
          alertBanner: alertBannerRef ? { text: alertBannerRef.text, color: alertBannerRef.color } : null,
          dmgPopups: [...dmgPopupsRef.current]
        });
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      unsubParts();
      for (const d of debrisList) { scene.remove(d.mesh); disposeObject(d.mesh); }
      vfx.dispose();
      if (document.pointerLockElement) document.exitPointerLock();
      envMap.dispose();
      for (const r of rigs.values()) disposeObject(r.root);
      renderer.dispose();
    };
  }, [effectiveMatchId, arenaId, online, settings.graphicsQuality, settings.controllerEnabled, settings.reducedEffects]);

  const pct = (v: number, m: number) => `${Math.max(0, Math.min(100, (v / Math.max(1, m)) * 100))}%`;
  const isFFA = mode === 'ffa_4p' || mode === 'private_ffa';
  const myId = online?.yourId ?? 'local_player';

  const requestLock = () => {
    if (!paused && !hudTutActive && !results && lifecycleRef.current === 'IN_PROGRESS' && containerRef.current?.firstElementChild) {
      try {
        const res = (containerRef.current.firstElementChild as HTMLElement).requestPointerLock?.() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch { /* ignore */ }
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

          {/* Right: Actual Top-Down Arena Minimap + Practice Controls + Combo Damage Circles */}
          <div data-tutorial="hud-minimap" style={{ display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'flex-end' }}>
            <ArenaMinimap
              arena={arena}
              actors={hud.actors}
              myId={myId}
              myFacing={hud.facing}
              hazardStates={hud.hazardStates}
              radarActive={hud.radarActive}
              time={hud.elapsed}
              size={148}
            />
            {mode === 'practice' && (
              <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
                <button className="mf-btn mf-btn-sm" style={{ background: 'rgba(18, 26, 38, 0.92)' }} onClick={(e) => { e.stopPropagation(); practiceSimRef.current?.resetPractice(); }}>
                  <RotateCcw size={12} /> Reset
                </button>
              </div>
            )}
            {/* Right-Side Fading Combo Damage Popup Circles */}
            {hud.dmgPopups.length > 0 && !results && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end', marginTop: 4, pointerEvents: 'none' }}>
                {hud.dmgPopups.map((dp, idx) => (
                  <div
                    key={dp.id}
                    className="mf-dmg-circle"
                    style={{
                      width: idx === 0 && dp.comboCount > 1 ? 66 : 48,
                      height: idx === 0 && dp.comboCount > 1 ? 66 : 48,
                      borderRadius: '50%',
                      border: `2px solid ${dp.color}`,
                      background: dp.shielded
                        ? 'radial-gradient(circle, rgba(56,189,248,0.38) 0%, rgba(12,24,42,0.92) 76%)'
                        : 'radial-gradient(circle, rgba(255,184,61,0.38) 0%, rgba(30,18,12,0.92) 76%)',
                      boxShadow: `0 0 18px ${dp.color}66`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      lineHeight: 1
                    }}
                  >
                    <span className="font-mono" style={{ fontSize: idx === 0 && dp.comboCount > 1 ? 15 : 13, fontWeight: 700, color: '#fff' }}>
                      {idx === 0 && dp.comboCount > 1 ? dp.comboTotal : `+${dp.dmg}`}
                    </span>
                    {dp.comboCount > 1 && (
                      <span className="font-display" style={{ fontSize: 8, fontWeight: 700, color: dp.color, marginTop: 1 }}>
                        ×{dp.comboCount}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Brief Component Destruction / Emergency Status Banner */}
      {hud?.alertBanner && !results && (
        <div
          style={{
            position: 'absolute',
            top: 94,
            left: '50%',
            transform: 'translateX(-50%)',
            pointerEvents: 'none',
            background: 'rgba(18, 22, 30, 0.92)',
            border: `1.5px solid ${hud.alertBanner.color}`,
            color: hud.alertBanner.color,
            padding: '6px 16px',
            borderRadius: 4,
            fontWeight: 700,
            fontSize: 12,
            letterSpacing: '0.1em',
            whiteSpace: 'nowrap',
            zIndex: 8
          }}
          className="font-display"
        >
          {hud.alertBanner.text}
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
          <div data-tutorial="hud-vitals" className="mf-panel" style={{ padding: '10px 14px', width: 280 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span className="font-display" style={{ fontSize: 13, fontWeight: 700, color: '#7dd3fc' }}>{playerName}</span>
              <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{hud.speed.toFixed(1)} m/s</span>
            </div>
            {(hud.inLava || hud.freezeBuild > 5) && (
              <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
                {hud.inLava && <span className="mf-badge mf-tag-danger" style={{ fontSize: 9, padding: '2px 6px' }}>IN LAVA — JUMP / RAMP!</span>}
                {hud.freezeBuild > 5 && <span className="mf-badge mf-tag-cyan" style={{ fontSize: 9, padding: '2px 6px' }}>FREEZE {hud.freezeBuild}%</span>}
              </div>
            )}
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
            {/* Compact Humanoid Component Integrity Indicator */}
            <div style={{ display: 'flex', gap: 3, marginTop: 6, flexWrap: 'wrap' }}>
              {(() => {
                const stateCol = (s?: PartDamageState, dead?: boolean) =>
                  dead || s === 'destroyed' || s === 'disabled' ? '#485260'
                  : s === 'heavy_damaged' ? '#e85252'
                  : s === 'damaged' ? '#f0a832'
                  : '#3cc896';
                const partsArr = Object.values(hud.partStates);
                const roleSt = (r: string) => partsArr.find((p) => p.slotRole === r);
                const pills: { lbl: string; col: string; dead?: boolean }[] = [
                  { lbl: 'HD', col: stateCol(roleSt('sensor')?.state), dead: roleSt('sensor')?.destroyed },
                  { lbl: 'RA', col: stateCol(roleSt('primary')?.state), dead: roleSt('primary')?.destroyed },
                  { lbl: 'LA', col: stateCol(roleSt('secondary')?.state), dead: roleSt('secondary')?.destroyed },
                  { lbl: 'SH', col: stateCol(roleSt('defence')?.state), dead: roleSt('defence')?.destroyed },
                  { lbl: 'BK', col: stateCol(roleSt('special')?.state ?? roleSt('utility')?.state), dead: roleSt('special')?.destroyed && roleSt('utility')?.destroyed },
                  { lbl: 'RL', col: hud.limbStates?.legR.destroyed ? '#485260' : (hud.limbStates && hud.limbStates.legR.hp / hud.limbStates.legR.maxHp < 0.4 ? '#e85252' : hud.limbStates && hud.limbStates.legR.hp / hud.limbStates.legR.maxHp < 0.75 ? '#f0a832' : '#3cc896'), dead: hud.limbStates?.legR.destroyed },
                  { lbl: 'LL', col: hud.limbStates?.legL.destroyed ? '#485260' : (hud.limbStates && hud.limbStates.legL.hp / hud.limbStates.legL.maxHp < 0.4 ? '#e85252' : hud.limbStates && hud.limbStates.legL.hp / hud.limbStates.legL.maxHp < 0.75 ? '#f0a832' : '#3cc896'), dead: hud.limbStates?.legL.destroyed }
                ];
                return pills.map((p) => (
                  <span
                    key={p.lbl}
                    className="font-mono"
                    style={{
                      fontSize: 8.5,
                      padding: '1px 5px',
                      borderRadius: 2,
                      border: `1px solid ${p.col}`,
                      color: p.dead ? '#96a0ad' : p.col,
                      textDecoration: p.dead ? 'line-through' : undefined,
                      background: 'rgba(10, 14, 22, 0.75)'
                    }}
                  >
                    {p.lbl}
                  </span>
                ));
              })()}
            </div>
          </div>

          {/* Circular Weapons & Abilities with Radial Cooldown Timers & Hover Names! */}
          <div data-tutorial="hud-abilities" style={{ display: 'flex', gap: 12, flexWrap: 'nowrap', justifyContent: 'center', alignItems: 'flex-end' }}>
            {primaryPart && (() => {
              const pState = hud.partStates[primaryPart.uid];
              const pDead = Boolean(pState?.destroyed || pState?.disabled);
              const ramMode = !hud.hasAnyWeapon;
              return (
                <AbilityCircle
                  name={ramMode ? 'Emergency Ram' : (pState?.label ?? 'Primary Weapon')}
                  subtitle={ramMode ? 'THRUSTER CHARGE' : 'PRIMARY FIRE'}
                  keyLabel={formatKeyCode(kb.primary)}
                  color={ramMode ? '#ff8e38' : '#ffb83d'}
                  icon={getAbilityIcon(undefined, !ramMode, ramMode)}
                  cd={ramMode ? hud.ramCd : hud.primaryCd}
                  maxCd={ramMode ? 2.6 : hud.primaryMaxCd}
                  disabled={pDead && !ramMode}
                  size={60}
                />
              );
            })()}
            {secondaryPart && (() => {
              const sState = hud.partStates[secondaryPart.uid];
              const sDead = Boolean(sState?.destroyed || sState?.disabled);
              return (
                <AbilityCircle
                  name={sState?.label ?? 'Secondary Weapon'}
                  subtitle="SECONDARY FIRE"
                  keyLabel={formatKeyCode(kb.secondary)}
                  color="#38bdf8"
                  icon={getAbilityIcon(undefined, true, false)}
                  cd={hud.secondaryCd}
                  maxCd={hud.secondaryMaxCd}
                  disabled={sDead}
                  size={60}
                />
              );
            })()}
            {equippedAbilities.map((ab, idx) => {
              if (!ab) return null;
              const cd = hud.abilityCds[idx] ?? 0;
              const maxCd = hud.abilityMaxCds[idx] ?? ab.cooldown ?? 8;
              const enabled = hud.abilityEnabled[idx] !== false;
              const keyCode = [kb.ability1, kb.ability2, kb.ability3, kb.ability4][idx];
              const enoughEn = hud.energy >= ab.energyCost * stats.modifiers.abilityEnergyMult;
              return (
                <AbilityCircle
                  key={ab.id}
                  name={ab.name}
                  subtitle={`${Math.round(ab.energyCost)} MW • ${ab.cooldown}s CD`}
                  keyLabel={formatKeyCode(keyCode)}
                  color={ab.color}
                  icon={getAbilityIcon(ab.kind)}
                  cd={cd}
                  maxCd={maxCd}
                  disabled={!enabled}
                  lowEnergy={!enoughEn || hud.overheated}
                  size={54}
                />
              );
            })}
          </div>

          <div className="mf-panel" style={{ padding: '7px 11px', fontSize: 10, color: 'var(--text-muted)', textAlign: 'right' }}>
            <div>WASD Move • Drag/Lock Aim • <b style={{ color: '#8cd8f5' }}>V</b> {cameraMode === 'first_person' ? '3rd-Person' : '1st-Person'}</div>
            <div><b style={{ color: '#ffb83d' }}>TAB</b> Leaderboard • {formatKeyCode(kb.jump)} Jump • <b style={{ color: '#ffb83d' }}>ESC</b> Menu</div>
          </div>
        </div>
      )}

      {/* Toggleable TAB Leaderboard Overlay */}
      {showLeaderboard && hud && !paused && !results && (
        <div
          className="mf-modal-backdrop"
          style={{ background: 'rgba(5, 8, 14, 0.56)', pointerEvents: 'none', zIndex: 60 }}
        >
          <div className="mf-modal" style={{ maxWidth: 640, pointerEvents: 'auto', borderTop: '3px solid #38bdf8' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <div className="mf-section-label" style={{ color: '#8cd8f5' }}>{arena.name} • {mode.replace('_', ' ').toUpperCase()}</div>
                <h2 className="font-display" style={{ fontSize: 22, fontWeight: 700 }}>LIVE LEADERBOARD</h2>
              </div>
              <span className="mf-badge mf-rarity-rare">PRESS TAB TO CLOSE</span>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ textAlign: 'left', fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  <th style={{ padding: '6px 8px' }}>#</th>
                  <th style={{ padding: '6px 8px' }}>Pilot</th>
                  <th style={{ padding: '6px 8px' }}>Status</th>
                  <th style={{ padding: '6px 8px' }}>Kills</th>
                  <th style={{ padding: '6px 8px' }}>Damage</th>
                </tr>
              </thead>
              <tbody>
                {[...hud.actors]
                  .sort((a, b) => (a.alive !== b.alive ? (a.alive ? -1 : 1) : b.kills - a.kills || b.damageDealt - a.damageDealt))
                  .map((a, idx) => (
                    <tr key={a.id} style={{ borderTop: '1px solid var(--border-subtle)', background: a.id === myId ? 'rgba(255,184,61,0.08)' : undefined }}>
                      <td className="font-mono" style={{ padding: '8px', color: idx === 0 ? '#ffb83d' : 'var(--text-muted)' }}>{idx + 1}</td>
                      <td style={{ padding: '8px', fontWeight: 700, color: a.color }}>{a.name}{a.id === myId ? ' (YOU)' : ''}</td>
                      <td className="font-mono" style={{ padding: '8px', fontSize: 11 }}>{a.alive ? `${Math.round(a.hp)} / ${Math.round(a.maxHp)} HP` : 'OUT'}</td>
                      <td className="font-mono" style={{ padding: '8px' }}>{a.kills}</td>
                      <td className="font-mono" style={{ padding: '8px', color: '#ffb83d' }}>{a.damageDealt}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Full Escape Menu (Replaces top navigation bar while inside a match!) */}
      {paused && !results && (
        <div className="mf-modal-backdrop" onClick={(e) => e.stopPropagation()}>
          <div className="mf-modal" style={{ maxWidth: 480, borderTop: '3px solid #ffb83d' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {pauseTab === 'settings' ? <Settings size={22} color="#38bdf8" /> : <Pause size={22} color="#ffb83d" />}
                <h2 className="font-display" style={{ fontSize: 22, fontWeight: 700 }}>
                  {pauseTab === 'settings' ? 'MATCH SETTINGS' : 'MATCH MENU'}
                </h2>
              </div>
              {pauseTab === 'settings' && (
                <button className="mf-btn mf-btn-sm" onClick={() => setPauseTab('menu')}>Back</button>
              )}
            </div>

            {pauseTab === 'menu' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button className="mf-btn mf-btn-primary" onClick={() => setPaused(false)}>
                  <Play size={14} /> Resume Match
                </button>
                <button
                  className="mf-btn mf-btn-cyan"
                  onClick={() => setCameraMode((prev) => (prev === 'third_person' ? 'first_person' : 'third_person'))}
                >
                  <Eye size={14} /> Camera: {cameraMode === 'first_person' ? 'First-Person (V)' : 'Third-Person (V)'}
                </button>
                <button className="mf-btn" onClick={() => setPauseTab('settings')}>
                  <Settings size={14} /> Settings & Sensitivity
                </button>
                <button className="mf-btn" onClick={onOpenGarage}>
                  <Wrench size={14} /> Garage
                </button>
                <button className="mf-btn" onClick={onOpenMainMenu ?? onExit}>
                  <Home size={14} /> Main Menu
                </button>
                <button className="mf-btn mf-btn-danger" onClick={onExit}>
                  <X size={14} /> Leave Game / Battle Hub
                </button>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textAlign: 'center', marginTop: 6 }}>
                  WASD Move • Mouse Aim (Full Vertical Look) • V Camera • TAB Leaderboard • LMB/RMB Weapons • Q/E/R/F Abilities
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Audio & SFX</span>
                  <button className={`mf-btn mf-btn-sm ${settings.audioEnabled ? 'mf-btn-primary' : ''}`} onClick={() => onUpdateSettings?.({ audioEnabled: !settings.audioEnabled })}>
                    {settings.audioEnabled ? 'ON' : 'MUTED'}
                  </button>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span>SFX Volume</span><span className="font-mono">{Math.round(settings.sfxVolume * 100)}%</span>
                  </div>
                  <input type="range" className="mf-range" min={0} max={1} step={0.05} value={settings.sfxVolume} onChange={(e) => onUpdateSettings?.({ sfxVolume: Number(e.target.value) })} />
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span>Mouse Sensitivity</span><span className="font-mono">{settings.mouseSensitivity.toFixed(1)}×</span>
                  </div>
                  <input type="range" className="mf-range" min={0.4} max={2.5} step={0.1} value={settings.mouseSensitivity} onChange={(e) => onUpdateSettings?.({ mouseSensitivity: Number(e.target.value) })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="mf-section-label" style={{ display: 'block', marginBottom: 4 }}>Graphics</label>
                    <select className="mf-select" value={settings.graphicsQuality} onChange={(e) => onUpdateSettings?.({ graphicsQuality: e.target.value as 'high' | 'medium' | 'low' })}>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, justifyContent: 'flex-end' }}>
                    <label style={{ fontSize: 12, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={settings.invertY} onChange={(e) => onUpdateSettings?.({ invertY: e.target.checked })} /> Invert Y</label>
                    <label style={{ fontSize: 12, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={settings.reducedEffects} onChange={(e) => onUpdateSettings?.({ reducedEffects: e.target.checked })} /> Reduced FX</label>
                  </div>
                </div>
                <button className="mf-btn mf-btn-primary" onClick={() => setPauseTab('menu')}>Save & Back</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Persistent AAA Esports Victory / Defeat Results Showcase */}
      {results && (() => {
        const myStanding = results.standings.find((s) => s.playerId === myId);
        const isVictory = myStanding?.placement === 1;
        return (
          <div className="mf-modal-backdrop" onClick={(e) => e.stopPropagation()} style={{ background: isVictory ? 'radial-gradient(circle at 50% 25%, rgba(245,166,35,0.22) 0%, rgba(5,8,14,0.92) 70%)' : 'radial-gradient(circle at 50% 25%, rgba(217,76,76,0.2) 0%, rgba(5,8,14,0.94) 70%)' }}>
            <div className="mf-modal mf-results-card" style={{ maxWidth: 820, borderTop: `3px solid ${isVictory ? '#ffb83d' : '#e05252'}` }}>
              <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 18, alignItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ height: 240, borderRadius: 6, overflow: 'hidden', border: `1px solid ${isVictory ? 'rgba(255,184,61,0.5)' : 'rgba(224,82,82,0.4)'}`, background: '#111a26' }}>
                    <RobotViewport design={results.winnerDesign} showHangar={false} cameraPreset="inspect" autoRotate graphicsQuality={settings.graphicsQuality} />
                  </div>
                  <div className="mf-surface" style={{ padding: '7px 10px', textAlign: 'center', fontSize: 11 }}>
                    <div className="mf-section-label" style={{ fontSize: 9 }}>MATCH CHAMPION</div>
                    <div className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#ffb83d' }}>{results.standings[0]?.name}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{results.standings[0]?.robotName}</div>
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                    <Trophy size={28} color={isVictory ? '#ffb83d' : '#e05252'} />
                    <div>
                      <div className="mf-section-label" style={{ fontSize: 9, color: isVictory ? '#ffb83d' : '#f28585' }}>
                        {isVictory ? 'OPERATION COMPLETE • MATCH LOCKED' : 'DEFEAT • MATCH COMPLETE'}
                      </div>
                      <h2 className="font-display" style={{ fontSize: 30, fontWeight: 700, letterSpacing: '0.08em', lineHeight: 1.05, color: isVictory ? '#ffe29a' : '#f4f7fb' }}>
                        {isVictory ? 'VICTORY — #1' : `FINISHED #${myStanding?.placement ?? '-'}`}
                      </h2>
                    </div>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 12 }}>
                    {mode === 'bot' ? `Bot Duel (${(botDifficulty ?? 'low').toUpperCase()})` : mode.replace('_', ' ').toUpperCase()} • {arena.name} • {results.duration.toFixed(1)}s • ID <span className="font-mono">{results.matchId}</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
                    {results.standings.map((s) => (
                      <div key={s.playerId} className="mf-surface" style={{ padding: '9px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: s.playerId === myId ? `3px solid ${isVictory ? '#ffb83d' : '#38bdf8'}` : '3px solid transparent' }}>
                        <div>
                          <b className="font-mono" style={{ marginRight: 10, color: s.placement === 1 ? '#ffb83d' : 'var(--text-muted)' }}>#{s.placement}</b>
                          <b>{s.name}{s.playerId === myId ? ' (YOU)' : ''}</b>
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

                  <div className="mf-surface" style={{ padding: 12, marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 0.85fr', gap: 12, alignItems: 'center' }}>
                      <div>
                        <div className="mf-section-label" style={{ fontSize: 9, marginBottom: 4 }}>CREDITS AWARDED</div>
                        <div className="font-mono" style={{ fontSize: 28, fontWeight: 800, color: '#fbbf24', textShadow: '0 0 18px rgba(251,191,36,0.45)' }}>
                          +{displayCredits} CR
                        </div>
                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 10.5, color: '#cbd5e1', marginTop: 2 }}>
                          <span>Match: <b>+{results.breakdown.base}</b></span>
                          {results.breakdown.victory > 0 && <span style={{ color: '#34d399' }}>Victory: <b>+{results.breakdown.victory}</b></span>}
                          {results.breakdown.performance > 0 && <span style={{ color: '#38bdf8' }}>Perf: <b>+{results.breakdown.performance}</b></span>}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div className="mf-section-label" style={{ fontSize: 9 }}>DAMAGE / KOs</div>
                        <div className="font-mono" style={{ fontSize: 20, fontWeight: 700, color: '#8cd8f5' }}>{myStanding?.damageDealt ?? 0} / {myStanding?.kills ?? 0}</div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                    <button className="mf-btn mf-btn-cyan" onClick={onOpenGarage}><Wrench size={14} /> Return to Garage</button>
                    <button className="mf-btn mf-btn-primary" onClick={onExit}>Return to Battle Hub</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Paused First-Time Combat HUD Tutorial Overlay */}
      {hudTutActive && !results && (
        <TutorialOverlay
          phaseLabel="Combat Guide (Paused)"
          steps={HUD_TUTORIAL_STEPS}
          stepIndex={hudTutStep}
          onSkip={() => {
            setHudTutActive(false);
            onTutorialComplete?.();
          }}
          onNext={() => {
            if (hudTutStep < HUD_TUTORIAL_STEPS.length - 1) {
              setHudTutStep((s) => s + 1);
            } else {
              setHudTutActive(false);
              onTutorialComplete?.();
            }
          }}
        />
      )}
    </div>
  );
}
